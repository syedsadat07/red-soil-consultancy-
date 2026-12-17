"use server";
// What a homeowner can do from their private project page. Every action proves
// access with the page's token, and only touches studios the brief was sent to.
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import type { ActionResult } from "@/app/admin/actions/shared";
import { one, query } from "@/lib/db";
import { day } from "@/lib/format";
import { addActivity } from "@/lib/leads";
import { notify } from "@/lib/notify";
import { CONSULT_MODES, CONSULT_WINDOWS } from "@/lib/options";
import { allow, clientIp } from "@/lib/ratelimit";
import { getSettings } from "@/lib/settings";
import { addDays, todayIST } from "@/lib/slots";
import { leadByToken } from "@/lib/workflow";

type Match = { id: number; partner_id: number; brand_name: string; contact_email: string; contact_shared_at: Date | null; shortlisted: boolean };

async function access(f: FormData) {
  if (!allow(`my:${clientIp(await headers())}`, 60, 10 * 60_000)) return { error: "Too many changes at once. Wait a few minutes." };
  const token = String(f.get("token") ?? "");
  const lead = await leadByToken(token);
  if (!lead) return { error: "This project link isn't valid any more." };
  const match = await one<Match>(
    `SELECT m.id, m.partner_id, p.brand_name, p.contact_email, m.contact_shared_at, m.shortlisted
     FROM partner_matches m JOIN partners p ON p.id = m.partner_id
     WHERE m.id = $1 AND m.lead_id = $2 AND m.shared_at IS NOT NULL`, [Number(f.get("matchId")), lead.id]);
  if (!match) return { error: "That studio isn't part of your project." };
  return { lead, match, token };
}

const done = (token: string, ok: string): ActionResult => {
  revalidatePath(`/my/${token}`);
  return { ok };
};

export async function toggleShortlist(f: FormData): Promise<ActionResult> {
  const a = await access(f);
  if ("error" in a) return { error: a.error };
  await query("UPDATE partner_matches SET shortlisted = NOT shortlisted WHERE id = $1", [a.match.id]);
  await addActivity(null, a.lead.id, null, "System", `Customer ${a.match.shortlisted ? "removed" : "shortlisted"} ${a.match.brand_name}.`);
  return done(a.token, a.match.shortlisted ? "Removed from your shortlist." : "Added to your shortlist.");
}

export async function shareContact(f: FormData): Promise<ActionResult> {
  const a = await access(f);
  if ("error" in a) return { error: a.error };
  if (a.match.contact_shared_at) return { ok: "Already shared." };
  await query("UPDATE partner_matches SET contact_shared_at = now() WHERE id = $1", [a.match.id]);
  await query(
    "INSERT INTO consent_records (lead_id, text, version, granted, source) VALUES ($1,$2,'contact-share',true,'project page')",
    [a.lead.id, `Customer chose to share their name, phone number and email with ${a.match.brand_name}.`]);
  await addActivity(null, a.lead.id, null, "System", `Customer shared contact details with ${a.match.brand_name}.`);
  await notify(a.match.contact_email, `A Red Soil customer shared their contact details (${a.lead.ref})`,
    "The customer has chosen to share their contact details with your studio. Sign in to the Red Soil partner portal to see them.", a.lead.id);
  return done(a.token, `${a.match.brand_name} can now see your name, phone number and email.`);
}

export async function requestStudioConsultation(f: FormData): Promise<ActionResult> {
  const a = await access(f);
  if ("error" in a) return { error: a.error };
  const mode = String(f.get("mode") ?? "");
  const window = String(f.get("window") ?? "");
  const date = String(f.get("date") ?? "");
  if (!(CONSULT_MODES as readonly string[]).includes(mode)) return { error: "Choose how you'd like to meet." };
  if (!(CONSULT_WINDOWS as readonly string[]).includes(window)) return { error: "Choose a time of day." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date <= todayIST() || date > addDays(todayIST(), 60)) return { error: "Pick a date from tomorrow up to 60 days ahead." };
  const open = await one("SELECT 1 FROM appointments WHERE lead_id=$1 AND partner_id=$2 AND status IN ('Requested','Confirmed','Rescheduled','Reschedule Requested')", [a.lead.id, a.match.partner_id]);
  if (open) return { error: `You already have a meeting with ${a.match.brand_name} requested or booked.` };
  await query("INSERT INTO appointments (lead_id, partner_id, date, time_preference, mode) VALUES ($1,$2,$3,$4,$5)", [a.lead.id, a.match.partner_id, date, window, mode]);
  await addActivity(null, a.lead.id, null, "System", `Customer requested a ${mode.toLowerCase()} with ${a.match.brand_name} on ${day(date)}, ${window}.`);
  await notify(a.match.contact_email, `Consultation request for ${a.lead.ref}`, `A customer asked for a ${mode.toLowerCase()} on ${day(date)}, ${window}. Confirm or suggest another time in the Red Soil partner portal.`, a.lead.id);
  return done(a.token, `Request sent to ${a.match.brand_name}. They'll confirm or suggest another time here.`);
}

export async function chooseStudio(f: FormData): Promise<ActionResult> {
  const a = await access(f);
  if ("error" in a) return { error: a.error };
  await query("UPDATE partner_matches SET homeowner_status = CASE WHEN id = $1 THEN 'selected' ELSE '' END WHERE lead_id = $2", [a.match.id, a.lead.id]);
  await addActivity(null, a.lead.id, null, "System", `Customer chose ${a.match.brand_name}.`);
  await notify((await getSettings()).notifyEmail, `${a.lead.ref}: customer chose ${a.match.brand_name}`, "Update the lead's status and follow-ups in the admin.", a.lead.id);
  return done(a.token, `You chose ${a.match.brand_name}. Red Soil will follow up with you both.`);
}
