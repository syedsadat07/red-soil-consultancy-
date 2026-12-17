import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { one, query } from "./db";
import type { Role } from "./options";

const COOKIE = "rs_session";
const DAYS = 7;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export type User = { id: number; name: string; email: string; role: Role; partner_id: number | null };
export type Permission = "leads" | "appointments" | "partners" | "reports" | "settings" | "users" | "audit";

const ALLOWED: Record<Role, Permission[]> = {
  super_admin: ["leads", "appointments", "partners", "reports", "settings", "users", "audit"],
  lead_executive: ["leads", "appointments", "reports"],
  content_manager: ["partners"],
  designer: [],
};
export const can = (user: User, p: Permission) => ALLOWED[user.role]?.includes(p) ?? false;

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + DAYS * 86_400_000);
  await query("DELETE FROM sessions WHERE expires_at < now()");
  await query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1,$2,$3)", [hash(token), userId, expires.toISOString()]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [hash(token)]);
  jar.delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const user = await one<User>(
    `SELECT u.id, u.name, u.email, u.role, u.partner_id FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND u.active`,
    [hash(token)],
  );
  return user ?? null;
});

/** Use at the top of every admin page and action. */
export async function requireUser(permission?: Permission): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (user.role === "designer") redirect("/designer");
  if (permission && !can(user, permission)) redirect("/admin?denied=1");
  return user;
}

/** Use at the top of every partner-studio portal page and action. */
export async function requireDesigner(): Promise<User & { partner_id: number }> {
  const user = await currentUser();
  if (!user || user.role !== "designer" || !user.partner_id) redirect(user ? "/admin" : "/designer/login");
  return user as User & { partner_id: number };
}

export const homeFor = (user: User) => (user.role === "designer" ? "/designer" : "/admin");
