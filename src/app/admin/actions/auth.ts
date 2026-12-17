"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { audit } from "@/lib/admin";
import { createSession, currentUser, destroySession, homeFor, requireUser, type User } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { allow, clientIp } from "@/lib/ratelimit";
import { str, type ActionResult } from "./shared";

export async function login(f: FormData): Promise<ActionResult> {
  const email = str(f, "email").toLowerCase();
  const password = String(f.get("password") ?? "").slice(0, 200);
  const ip = clientIp(await headers());
  if (!allow(`login:${ip}`, 10, 15 * 60_000) || !allow(`login:${email}`, 8, 15 * 60_000)) {
    return { error: "Too many attempts. Wait 15 minutes and try again." };
  }
  const user = await one<User & { password_hash: string; active: boolean }>("SELECT * FROM users WHERE email = $1", [email]);
  // Hash even when the account is missing so timing doesn't reveal which emails exist.
  const valid = await verifyPassword(password, user?.password_hash ?? "00:00");
  if (!user || !valid || !user.active) return { error: "That email and password don't match an active account." };
  await createSession(user.id);
  redirect(homeFor(user));
}

export async function logout() {
  const user = await currentUser();
  await destroySession();
  redirect(user?.role === "designer" ? "/designer/login" : "/admin/login");
}

export async function changePassword(f: FormData): Promise<ActionResult> {
  const user = await currentUser();
  if (!user) return { error: "Sign in again." };
  const current = String(f.get("current") ?? "");
  const next = String(f.get("next") ?? "");
  if (next.length < 10) return { error: "Use at least 10 characters for the new password." };
  const row = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [user.id]);
  if (!row || !(await verifyPassword(current, row.password_hash))) return { error: "Your current password isn't right." };
  await query("UPDATE users SET password_hash = $2 WHERE id = $1", [user.id, await hashPassword(next)]);
  await query("DELETE FROM sessions WHERE user_id = $1", [user.id]);
  await createSession(user.id);
  await audit(user, "password changed", "user", user.id);
  return { ok: "Password changed." };
}
