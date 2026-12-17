"use server";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { ROLES, type Role } from "@/lib/options";
import { saveSettings } from "@/lib/settings";
import { id, isTime, list, str, type ActionResult } from "./shared";

export async function updateSettings(f: FormData): Promise<ActionResult> {
  const user = await requireUser("settings");
  for (const field of ["instagram", "facebook", "linkedin"]) {
    if (str(f, field) && !str(f, field).startsWith("https://")) return { error: "Social links must start with https://" };
  }
  const ga4Id = str(f, "ga4Id");
  if (ga4Id && !/^G-[A-Z0-9]+$/.test(ga4Id)) return { error: "A Google Analytics ID looks like G-XXXXXXXXXX." };
  const dayStart = str(f, "dayStart");
  const dayEnd = str(f, "dayEnd");
  const slotMinutes = Number(str(f, "slotMinutes"));
  const slotCapacity = Number(str(f, "slotCapacity"));
  if (!isTime(dayStart) || !isTime(dayEnd) || dayStart >= dayEnd) return { error: "Check the working hours." };
  if (!Number.isInteger(slotMinutes) || slotMinutes < 15 || slotMinutes > 240) return { error: "Appointment length must be 15 to 240 minutes." };
  if (!Number.isInteger(slotCapacity) || slotCapacity < 1 || slotCapacity > 20) return { error: "Bookings per time must be 1 to 20." };
  const workingDays = list(f, "workingDays").map(Number).filter((d) => d >= 0 && d <= 6);
  if (!workingDays.length) return { error: "Pick at least one working day." };

  await saveSettings({
    businessName: str(f, "businessName") || "Red Soil",
    phone: str(f, "phone", 30), whatsapp: str(f, "whatsapp", 30), email: str(f, "email", 120), address: str(f, "address", 400),
    instagram: str(f, "instagram"), facebook: str(f, "facebook"), linkedin: str(f, "linkedin"),
    serviceAreas: str(f, "serviceAreas", 500), responseTime: str(f, "responseTime", 80), disclosure: str(f, "disclosure", 800),
    notifyEmail: str(f, "notifyEmail", 120), ga4Id, legalReviewed: f.get("legalReviewed") === "on",
    slotBooking: f.get("slotBooking") === "on", workingDays, dayStart, dayEnd, slotMinutes, slotCapacity,
    blockedDates: str(f, "blockedDates", 2000),
  });
  await audit(user, "settings changed", "settings", null);
  revalidatePath("/", "layout");
  return { ok: "Settings saved." };
}

const isRole = (r: string): r is Role => r in ROLES;

export async function createUser(f: FormData): Promise<ActionResult> {
  const user = await requireUser("users");
  const name = str(f, "name", 80);
  const email = str(f, "email", 120).toLowerCase();
  const role = str(f, "role");
  const password = String(f.get("password") ?? "");
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a name and a valid email." };
  if (!isRole(role)) return { error: "Choose a role." };
  if (password.length < 10) return { error: "The starting password needs at least 10 characters." };
  const partnerId = await studioFor(role, f);
  if (partnerId === false) return { error: "Choose the partner studio this login belongs to." };
  const rows = await query<{ id: number }>(
    "INSERT INTO users (name, email, password_hash, role, partner_id) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (email) DO NOTHING RETURNING id",
    [name, email, await hashPassword(password), role, partnerId]);
  if (!rows.length) return { error: "An account with that email already exists." };
  await audit(user, "user created", "user", rows[0].id, `${email} as ${ROLES[role]}`);
  revalidatePath("/admin", "layout");
  return { ok: "Account created. Ask them to change the password after signing in." };
}

export async function updateUser(f: FormData): Promise<ActionResult> {
  const user = await requireUser("users");
  const target = await one<{ id: number; role: Role; active: boolean; email: string }>("SELECT id, role, active, email FROM users WHERE id=$1", [id(f)]);
  const role = str(f, "role");
  const active = f.get("active") === "on";
  const password = String(f.get("password") ?? "");
  if (!target || !isRole(role)) return { error: "Choose a role." };
  if (target.id === user.id && (!active || role !== "super_admin")) return { error: "You can't remove your own Super Admin access." };
  if (password && password.length < 10) return { error: "A new password needs at least 10 characters." };
  const partnerId = await studioFor(role, f);
  if (partnerId === false) return { error: "Choose the partner studio this login belongs to." };
  await query("UPDATE users SET role=$2, active=$3, partner_id=$4 WHERE id=$1", [target.id, role, active, partnerId]);
  if (password) await query("UPDATE users SET password_hash=$2 WHERE id=$1", [target.id, await hashPassword(password)]);
  if (target.id !== user.id && (password || !active || role !== target.role)) await query("DELETE FROM sessions WHERE user_id=$1", [target.id]);
  // Leads of someone who can no longer work them go back to the queue.
  if (!active || role === "content_manager" || role === "designer") await query("UPDATE leads SET owner_id=NULL WHERE owner_id=$1 AND status NOT IN ('Lost','Closed')", [target.id]);
  await audit(user, "user permissions changed", "user", target.id, `${target.email}: ${ROLES[role]}, ${active ? "active" : "deactivated"}${password ? ", password reset" : ""}`);
  revalidatePath("/admin", "layout");
  return { ok: "Saved." };
}

/** A partner-studio login must belong to a studio; staff logins never do. */
async function studioFor(role: Role, f: FormData): Promise<number | null | false> {
  if (role !== "designer") return null;
  const partnerId = id(f, "partnerId");
  return partnerId && (await one("SELECT 1 FROM partners WHERE id=$1 AND NOT archived", [partnerId])) ? partnerId : false;
}
