import "server-only";
import { randomBytes } from "node:crypto";
import { json, one, query, tx, type Db } from "./db";
import { notify } from "./notify";
import { normaliseAnswers } from "./booking";
import { CONSENT_TEXT, CONSENT_VERSION, normaliseMobile, serviceLabel } from "./options";
import { newAccessToken } from "./private-files";
import { getSettings } from "./settings";
import { syncLeadToSheet } from "./sheets";
import { day } from "./format";
import { availableSlots, isWorkingDate, todayIST } from "./slots";
import type { Enquiry, FieldErrors } from "./validation";

export type Attribution = {
  utm: Record<string, string>;
  landingPage: string;
  referrer: string;
  partner: string;
};

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function newRef() {
  const code = [...randomBytes(5)].map((b) => ALPHABET[b % ALPHABET.length]).join("");
  return `RS-${todayIST().slice(2, 7).replace("-", "")}-${code}`;
}

export function sourceFrom(a: Attribution, booking: boolean) {
  const s = `${a.utm.utm_source ?? ""}`.toLowerCase();
  if (/meta|facebook|instagram|^fb$|^ig$/.test(s) || a.utm.fbclid) return "Meta / Facebook / Instagram";
  if (/google/.test(s) || a.utm.gclid) return "Google";
  if (/whatsapp/.test(s)) return "WhatsApp";
  if (/email|newsletter/.test(s)) return "Email";
  if (/referral/.test(s)) return "Referral";
  return booking ? "Free consultation booking" : "Website enquiry";
}

export type SubmitResult = { ok: true; ref: string; appointment: boolean; token: string; submittedAt: string } | { ok: false; errors: FieldErrors };

export async function createEnquiry(input: Enquiry, a: Attribution, key: string): Promise<SubmitResult> {
  const v = normaliseAnswers(input);
  // A repeat of the same submission gets the saved project, with a fresh private link.
  const replay = async () => {
    const saved = await one<{ id: number; ref: string; appointment: boolean; created_at: Date }>(
      "SELECT id, ref, created_at, EXISTS(SELECT 1 FROM appointments WHERE lead_id = leads.id) AS appointment FROM leads WHERE idempotency_key = $1", [key]);
    if (!saved) return null;
    const fresh = newAccessToken();
    await query("UPDATE leads SET access_hash = $2 WHERE id = $1", [saved.id, fresh.hash]);
    return { ok: true as const, ref: saved.ref, appointment: saved.appointment, token: fresh.token, submittedAt: new Date(saved.created_at).toISOString() };
  };
  const existing = await replay();
  if (existing) return existing;

  const settings = await getSettings();
  const mobile = normaliseMobile(v.mobile);
  if (v.wantsAppointment) {
    if (!isWorkingDate(v.date, settings)) return { ok: false, errors: { date: "We don't take consultations on that date. Please pick another." } };
    if (settings.slotBooking && !(await availableSlots(v.date, settings)).includes(v.time)) {
      return { ok: false, errors: { time: "That time has just been taken. Please pick another." } };
    }
  }

  const source = sourceFrom(a, v.wantsAppointment);
  const ref = newRef();
  const access = newAccessToken();
  const save = () => tx(async (db) => {
    const [lead] = await db.query<{ id: number }>(
      `INSERT INTO leads (ref, name, mobile, email, service, property_type, project_status, scope, locality, city, pin,
         budget, message, source, utm, landing_page, referrer, interested_partner, idempotency_key,
         access_hash, area_sqft, styles, lifestyle, budget_flex, details)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::text::jsonb,$9,$10,$11,$12,$13,$14,$15::text::jsonb,$16,$17,$18,$19,
         $20,$21,$22::text::jsonb,$23::text::jsonb,$24,$25::text::jsonb) RETURNING id`,
      [ref, v.name, mobile, v.email, v.service, v.propertyType, v.projectStatus, json(v.scope), v.locality, v.city, v.pin,
        v.budget, v.message, source, json(a.utm), a.landingPage, a.referrer, a.partner, key,
        access.hash, v.areaSqft ? Number(v.areaSqft) : null, json(v.styles), json(v.lifestyle), v.budgetFlex, json(v.details)],
    );
    await db.query("INSERT INTO consent_records (lead_id, text, version, granted, source) VALUES ($1,$2,$3,true,'website form')", [lead.id, CONSENT_TEXT, CONSENT_VERSION]);
    await addActivity(db, lead.id, null, "System", `Enquiry received via ${source}.`);
    if (v.wantsAppointment) {
      await db.query("INSERT INTO appointments (lead_id, date, time, time_preference, mode) VALUES ($1,$2,$3,$4,$5)",
        [lead.id, v.date, settings.slotBooking ? v.time : "", settings.slotBooking ? "" : v.timePreference, v.consultType]);
      await addActivity(db, lead.id, null, "System", `${v.consultType || "Consultation"} requested for ${day(v.date)} ${v.time || v.timePreference}.`);
    }
    return lead.id;
  });
  const submittedAt = new Date().toISOString();

  let leadId: number;
  try {
    leadId = await save();
  } catch (err) {
    // The same submission arriving twice at once: answer with the one that was saved.
    const saved = await replay();
    if (saved) return saved;
    throw err;
  }

  syncLeadToSheet(leadId);
  const when = v.wantsAppointment ? `\nRequested ${v.consultType || "consultation"}: ${v.date} ${v.time || v.timePreference} (not yet confirmed)` : "";
  await notify(
    v.email,
    `We received your Red Soil enquiry ${ref}`,
    `Hello ${v.name},\n\nThank you. We received your ${serviceLabel(v.service)} enquiry. Your reference is ${ref}.${when}\n\nOur team will contact you on ${mobile}.\n\nFollow your project and compare studio proposals on your private page (keep this link to yourself):\n${siteUrl()}/my/${access.token}\n\nRed Soil`,
    leadId,
  );
  await notify(
    settings.notifyEmail,
    `New lead ${ref}: ${serviceLabel(v.service)} in ${v.locality}`,
    `A new enquiry is waiting in the unassigned queue.\nSource: ${source}${when}`,
    leadId,
  );
  return { ok: true, ref, appointment: v.wantsAppointment, token: access.token, submittedAt };
}

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export async function addActivity(db: Db | null, leadId: number, staffId: number | null, type: string, note: string) {
  const sql = "INSERT INTO lead_activities (lead_id, type, note, staff_id) VALUES ($1,$2,$3,$4)";
  const params = [leadId, type, note, staffId];
  if (db) await db.query(sql, params);
  else await query(sql, params);
}
