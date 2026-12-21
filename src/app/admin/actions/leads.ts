"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit, getLead, type Lead } from "@/lib/admin";
import { requireUser, type User } from "@/lib/auth";
import { json, one, query, tx } from "@/lib/db";
import { ALL_BUDGETS, ALL_PROPERTY_TYPES } from "@/lib/booking";
import { day } from "@/lib/format";
import { addActivity, newRef } from "@/lib/leads";
import { notify } from "@/lib/notify";
import { syncLeadToSheet } from "@/lib/sheets";
import { newAccessToken } from "@/lib/private-files";
import { siteUrl } from "@/lib/leads";
import {
  ACTIVITY_TYPES, APPOINTMENT_STATUSES, CLOSED_STATUSES, CONSENT_VERSION, LEAD_SOURCES, LEAD_STATUSES, LOST_REASONS, NOT_YET_CONTACTED,
  QUALIFIED_STATUSES, REASON_STATUSES, MOBILE_RE, OFFERED_SERVICE_IDS, normaliseMobile, serviceLabel, sqlList, type LeadStatus,
} from "@/lib/options";
import { id, isDate, isTime, oneOf, str, type ActionResult } from "./shared";

const refresh = () => revalidatePath("/admin", "layout");
const denied = { error: "That lead isn't available to you." };

async function access(f: FormData, permission: "leads" | "appointments" = "leads"): Promise<{ user: User; lead?: Lead }> {
  const user = await requireUser(permission);
  return { user, lead: await getLead(user, id(f, "leadId")) };
}

const touch = (leadId: number) => query("UPDATE leads SET updated_at = now() WHERE id = $1", [leadId]);
const isIn = (list: readonly string[], value: string) => list.includes(value);

/** Moves an enquiry forward when something happens to it (a shortlist, an approval, a meeting). Never backwards, never once it has ended. */
async function advance(user: User, lead: { id: number; status: string }, target: LeadStatus) {
  if (isIn(CLOSED_STATUSES, lead.status) || LEAD_STATUSES.indexOf(lead.status as LeadStatus) >= LEAD_STATUSES.indexOf(target)) return;
  await query(
    `UPDATE leads SET status = $2, updated_at = now(), first_contact_at = COALESCE(first_contact_at, now()),
       qualified_at = COALESCE(qualified_at, CASE WHEN $3::boolean THEN now() END) WHERE id = $1`,
    [lead.id, target, isIn(QUALIFIED_STATUSES, target)]);
  await addActivity(null, lead.id, user.id, "System", `Status ${lead.status} → ${target}.`);
}

export async function claimLead(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead) return denied;
  const claimed = await query("UPDATE leads SET owner_id = $2, updated_at = now() WHERE id = $1 AND owner_id IS NULL RETURNING id", [lead.id, user.id]);
  if (!claimed.length) return { error: "Someone else already owns this lead." };
  await addActivity(null, lead.id, user.id, "System", `${user.name} took ownership.`);
  await audit(user, "lead assigned", "lead", lead.id, `to ${user.name}`);
  refresh();
  return { ok: "This lead is now yours." };
}

export async function updatePipeline(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead) return denied;
  const status = str(f, "status");
  const lostReason = str(f, "lostReason");
  const followUp = str(f, "nextFollowUp");
  if (!oneOf(status, LEAD_STATUSES)) return { error: "Choose a status." };
  if (isIn(REASON_STATUSES, status) && !oneOf(lostReason, LOST_REASONS)) return { error: `Choose why the enquiry was ${status === "Lost" ? "lost" : "cancelled"}.` };
  if (followUp && !isDate(followUp)) return { error: "Check the follow-up date." };
  if (status === "Partner Assigned") {
    const approved = await one("SELECT 1 FROM partner_matches WHERE lead_id = $1 AND approval_state = 'approved'", [lead.id]);
    if (!approved) return { error: "Record the customer's approval of a partner first." };
  }

  let owner = lead.owner_id;
  if (user.role === "super_admin" && f.has("ownerId")) {
    owner = id(f, "ownerId") || null;
    if (owner && !(await one("SELECT 1 FROM users WHERE id = $1 AND active AND role NOT IN ('content_manager', 'designer')", [owner]))) {
      return { error: "That staff member can't own leads." };
    }
  }

  const open = !isIn(CLOSED_STATUSES, status);
  const contacted = open && !isIn(NOT_YET_CONTACTED, status);
  const qualified = open && isIn(QUALIFIED_STATUSES, status);
  await query(
    `UPDATE leads SET status = $2, lost_reason = $3, next_follow_up = $4, owner_id = $5, updated_at = now(),
       first_contact_at = COALESCE(first_contact_at, CASE WHEN $6::boolean THEN now() END),
       qualified_at = COALESCE(qualified_at, CASE WHEN $7::boolean THEN now() END)
     WHERE id = $1`,
    [lead.id, status, isIn(REASON_STATUSES, status) ? lostReason : "", followUp, owner, contacted, qualified],
  );

  const changes: string[] = [];
  if (status !== lead.status) changes.push(`Status ${lead.status} → ${status}${isIn(REASON_STATUSES, status) ? ` (${lostReason})` : ""}`);
  if (followUp !== lead.next_follow_up) changes.push(followUp ? `Follow-up set for ${day(followUp)}` : "Follow-up cleared");
  if (owner !== lead.owner_id) {
    const person = owner ? await one<{ name: string; email: string }>("SELECT name, email FROM users WHERE id = $1", [owner]) : undefined;
    changes.push(person ? `Assigned to ${person.name}` : "Moved to the unassigned queue");
    if (person) await notify(person.email, `Lead ${lead.ref} assigned to you`, `${serviceLabel(lead.service)} in ${lead.locality}. Open the admin dashboard for details.`, lead.id);
  }
  if (changes.length) {
    await addActivity(null, lead.id, user.id, "System", changes.join(". ") + ".");
    await audit(user, "lead updated", "lead", lead.id, changes.join("; "));
  }
  refresh();
  return { ok: "Saved." };
}

export async function addNote(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead) return denied;
  const type = str(f, "type");
  const note = str(f, "note", 2000);
  if (!oneOf(type, ACTIVITY_TYPES) || !note) return { error: "Write a note before saving." };
  await addActivity(null, lead.id, user.id, type, note);
  if (type === "Call" || type === "Message") {
    await query("UPDATE leads SET first_contact_at = COALESCE(first_contact_at, now()) WHERE id = $1", [lead.id]);
  }
  await touch(lead.id);
  refresh();
  return { ok: "Added to the timeline." };
}

export async function editCustomer(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead) return denied;
  const next = {
    name: str(f, "name", 80), mobile: normaliseMobile(str(f, "mobile", 20)), email: str(f, "email", 120),
    locality: str(f, "locality", 80), city: str(f, "city", 60), pin: str(f, "pin", 10),
    property_type: str(f, "propertyType"), budget: str(f, "budget"), message: str(f, "message", 1500),
  };
  if (next.name.length < 2) return { error: "Enter the customer's name." };
  if (!MOBILE_RE.test(next.mobile)) return { error: "Enter a 10-digit Indian mobile number." };
  if (next.property_type && next.property_type !== lead.property_type && !oneOf(next.property_type, ALL_PROPERTY_TYPES)) return { error: "Choose a listed property type." };
  if (next.budget && next.budget !== lead.budget && !oneOf(next.budget, ALL_BUDGETS) && !/^Custom: ₹[\d,]+$/.test(next.budget)) return { error: "Choose a listed budget." };
  const changed = (Object.keys(next) as (keyof typeof next)[]).filter((k) => next[k] !== lead[k]);
  if (!changed.length) return { ok: "Nothing changed." };
  await query(
    `UPDATE leads SET name=$2, mobile=$3, email=$4, locality=$5, city=$6, pin=$7, property_type=$8, budget=$9, message=$10, updated_at=now() WHERE id=$1`,
    [lead.id, next.name, next.mobile, next.email, next.locality, next.city, next.pin, next.property_type, next.budget, next.message],
  );
  await addActivity(null, lead.id, user.id, "System", `Customer details edited: ${changed.join(", ")}.`);
  await audit(user, "customer data edited", "lead", lead.id, `fields: ${changed.join(", ")}`);
  refresh();
  return { ok: "Customer details saved." };
}

export async function proposeMatch(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead) return denied;
  const partner = await one<{ id: number; brand_name: string }>(
    "SELECT id, brand_name FROM partners WHERE id = $1 AND NOT archived AND agreement_status = 'Signed'", [id(f, "partnerId")]);
  const reason = str(f, "reason", 500);
  if (!partner) return { error: "Choose a partner with a signed agreement." };
  if (!(await one("SELECT 1 FROM partners WHERE id = $1 AND status IN ('Verified', 'Active')", [partner.id]))) return { error: "That partner isn't Verified or Active yet." };
  if (!reason) return { error: "Note why this partner fits." };
  const added = await query(
    "INSERT INTO partner_matches (lead_id, partner_id, reason, proposed_by) VALUES ($1,$2,$3,$4) ON CONFLICT (lead_id, partner_id) DO NOTHING RETURNING id",
    [lead.id, partner.id, reason, user.id]);
  if (!added.length) return { error: "That partner is already on the shortlist." };
  await addActivity(null, lead.id, user.id, "System", `Shortlisted ${partner.brand_name}: ${reason}`);
  await touch(lead.id);
  await advance(user, lead, "Partner Shortlisted");
  await audit(user, "partner shortlisted", "lead", lead.id, partner.brand_name);
  refresh();
  return { ok: "Added to the shortlist. Ask the customer before sharing details." };
}

type Match = {
  id: number; lead_id: number; approval_state: string; shared_at: Date | null; brand_name: string; contact_email: string;
};
const getMatch = (leadId: number, matchId: number) =>
  one<Match>(
    `SELECT m.id, m.lead_id, m.approval_state, m.shared_at, p.brand_name, p.contact_email
     FROM partner_matches m JOIN partners p ON p.id = m.partner_id WHERE m.id = $1 AND m.lead_id = $2`, [matchId, leadId]);

export async function recordApproval(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead) return denied;
  const match = await getMatch(lead.id, id(f, "matchId"));
  const state = str(f, "state");
  const note = str(f, "note", 500);
  if (!match || !oneOf(state, ["approved", "declined", "pending"])) return { error: "Choose the customer's answer." };
  if (match.shared_at) return { error: "Details were already shared, so this record can't be changed. Add a note instead." };
  if (state === "approved" && !note) return { error: "Note how the customer gave approval, for example “phone call”." };
  await query(
    "UPDATE partner_matches SET approval_state = $2, approval_note = $3, approval_at = CASE WHEN $2 = 'pending' THEN NULL ELSE now() END WHERE id = $1",
    [match.id, state, note]);
  await addActivity(null, lead.id, user.id, "System", `Customer ${state === "pending" ? "approval reset" : state} for ${match.brand_name}${note ? ` (${note})` : ""}.`);
  await touch(lead.id);
  await audit(user, "consent changed", "lead", lead.id, `${match.brand_name}: ${state}`);
  if (state === "approved") await advance(user, lead, "Partner Assigned");
  else if (state === "pending") await advance(user, lead, "Awaiting Customer Approval");
  if (state === "approved" && lead.owner_id) {
    const owner = await one<{ email: string }>("SELECT email FROM users WHERE id = $1", [lead.owner_id]);
    if (owner) await notify(owner.email, `Customer approved sharing for ${lead.ref}`, `${match.brand_name} can now receive the details.`, lead.id);
  }
  refresh();
  return { ok: "Customer answer recorded." };
}

export async function markShared(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead) return denied;
  const match = await getMatch(lead.id, id(f, "matchId"));
  if (!match || match.approval_state !== "approved") return { error: "The customer hasn't approved this partner yet." };
  if (match.shared_at) return { error: "Already recorded as shared." };
  await query("UPDATE partner_matches SET shared_at = now() WHERE id = $1 AND approval_state = 'approved'", [match.id]);
  await addActivity(null, lead.id, user.id, "System", `Details shared with ${match.brand_name}.`);
  await touch(lead.id);
  await audit(user, "customer data shared", "lead", lead.id, match.brand_name);
  refresh();
  return { ok: `Recorded as shared with ${match.brand_name}.` };
}

export async function updateMatch(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead) return denied;
  const match = await getMatch(lead.id, id(f, "matchId"));
  const response = str(f, "partnerResponse");
  if (!match || !oneOf(response, ["pending", "accepted", "declined"])) return { error: "Choose the partner's response." };
  const proposal = f.get("proposalReceived") === "on";
  if (proposal && !match.shared_at) return { error: "Record that details were shared before logging a proposal." };
  await query("UPDATE partner_matches SET partner_response = $2, proposal_received = $3 WHERE id = $1", [match.id, response, proposal]);
  if (user.role === "super_admin") {
    const amount = str(f, "commissionAmount");
    const status = str(f, "commissionStatus");
    if (amount && !/^\d{1,9}$/.test(amount)) return { error: "Enter commission as whole rupees." };
    await query("UPDATE partner_matches SET commission_amount = $2, commission_status = $3 WHERE id = $1",
      [match.id, amount ? Number(amount) : null, oneOf(status, ["", "Expected", "Invoiced", "Received"]) ? status : ""]);
  }
  await addActivity(null, lead.id, user.id, "System", `${match.brand_name}: response ${response}${proposal ? ", proposal received" : ""}.`);
  await touch(lead.id);
  await audit(user, "partner progress updated", "lead", lead.id, match.brand_name);
  if (proposal && lead.owner_id) {
    const owner = await one<{ email: string }>("SELECT email FROM users WHERE id = $1", [lead.owner_id]);
    if (owner) await notify(owner.email, `Proposal logged for ${lead.ref}`, `${match.brand_name} has sent a proposal.`, lead.id);
  }
  refresh();
  return { ok: "Partner progress saved." };
}

export async function addAppointment(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f, "appointments");
  if (!lead) return denied;
  const date = str(f, "date");
  const time = str(f, "time");
  if (!isDate(date) || !isTime(time)) return { error: "Enter a date and time." };
  await query("INSERT INTO appointments (lead_id, date, time, status, assigned_id) VALUES ($1,$2,$3,'Confirmed',$4)", [lead.id, date, time, lead.owner_id ?? user.id]);
  await addActivity(null, lead.id, user.id, "System", `Appointment booked for ${day(date)} ${time}.`);
  await advance(user, lead, "Consultation Scheduled");
  await audit(user, "appointment created", "lead", lead.id, `${date} ${time}`);
  await notify(lead.email, `Your Red Soil consultation: ${day(date)} ${time}`, `Hello ${lead.name},\n\nYour consultation (reference ${lead.ref}) is confirmed for ${day(date)} at ${time} India time.\n\nRed Soil`, lead.id);
  refresh();
  return { ok: "Appointment added." };
}

export async function updateAppointment(f: FormData): Promise<ActionResult> {
  const user = await requireUser("appointments");
  const appt = await one<{ id: number; lead_id: number; date: string; time: string; status: string }>("SELECT * FROM appointments WHERE id = $1", [id(f, "appointmentId")]);
  const lead = appt && (await getLead(user, appt.lead_id));
  if (!appt || !lead) return denied;
  const date = str(f, "date");
  const time = str(f, "time");
  let status = str(f, "status");
  if (!isDate(date) || (time && !isTime(time))) return { error: "Check the date and time." };
  if (!oneOf(status, APPOINTMENT_STATUSES)) return { error: "Choose a status." };
  const moved = date !== appt.date || time !== appt.time;
  if (moved && status === "Confirmed" && appt.status !== "Requested") status = "Rescheduled";
  if ((status === "Confirmed" || status === "Rescheduled") && !time) return { error: "Set a time before confirming." };
  const assigned = user.role === "super_admin" ? id(f, "assignedId") || null : user.id;
  await query(
    "UPDATE appointments SET date=$2, time=$3, status=$4, assigned_id=$5, notes=$6, outcome=$7, updated_at=now() WHERE id=$1",
    [appt.id, date, time, status, assigned, str(f, "notes", 1000), str(f, "outcome", 1000)]);
  if (status !== appt.status || moved) {
    await addActivity(null, lead.id, user.id, "System", `Appointment ${status.toLowerCase()} for ${day(date)} ${time}.`);
    await audit(user, "appointment updated", "lead", lead.id, `${status} ${date} ${time}`);
    if (status === "Confirmed" || status === "Rescheduled") await advance(user, lead, "Consultation Scheduled");
    if (status === "Completed") await advance(user, lead, "Consultation Completed");
    if (["Confirmed", "Rescheduled", "Cancelled"].includes(status)) {
      await notify(lead.email, `Red Soil consultation ${status.toLowerCase()}`,
        `Hello ${lead.name},\n\nYour consultation (reference ${lead.ref}) on ${day(date)} ${time} India time is ${status.toLowerCase()}.\n\nRed Soil`, lead.id);
    }
  }
  refresh();
  return { ok: "Appointment saved." };
}

/** For enquiries that arrive by phone, WhatsApp, ads, email or events. */
export async function createLead(f: FormData): Promise<ActionResult> {
  const user = await requireUser("leads");
  const name = str(f, "name", 80);
  const mobile = normaliseMobile(str(f, "mobile", 20));
  const service = str(f, "service");
  const source = str(f, "source");
  const consentHow = str(f, "consentHow", 300);
  if (name.length < 2) return { error: "Enter the customer's name." };
  if (!MOBILE_RE.test(mobile)) return { error: "Enter a 10-digit Indian mobile number." };
  if (!oneOf(service, OFFERED_SERVICE_IDS)) return { error: "Choose a service." };
  if (!oneOf(source, LEAD_SOURCES)) return { error: "Choose where the enquiry came from." };
  if (f.get("consent") !== "on" || !consentHow) return { error: "Confirm the customer agreed to be contacted, and note how." };
  const duplicate = await one<{ ref: string }>(`SELECT ref FROM leads WHERE mobile = $1 AND status NOT IN (${sqlList(CLOSED_STATUSES)}) ORDER BY id DESC`, [mobile]);
  if (duplicate && f.get("allowDuplicate") !== "on") return { error: `This number already has an open lead (${duplicate.ref}). Tick “Create anyway” to add another.` };

  const leadId = await tx(async (db) => {
    const [row] = await db.query<{ id: number }>(
      `INSERT INTO leads (ref, name, mobile, email, service, locality, city, pin, budget, property_type, message, source, owner_id, utm)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::text::jsonb) RETURNING id`,
      [newRef(), name, mobile, str(f, "email", 120), service, str(f, "locality", 80), str(f, "city", 60), str(f, "pin", 10),
        str(f, "budget"), str(f, "propertyType"), str(f, "message", 1500), source, user.id, json({ utm_campaign: str(f, "campaign", 100) })]);
    await db.query("INSERT INTO consent_records (lead_id, text, version, granted, source) VALUES ($1,$2,$3,true,$4)",
      [row.id, `Verbal or written consent to be contacted, recorded by staff: ${consentHow}`, CONSENT_VERSION, source]);
    await addActivity(db, row.id, user.id, "System", `Lead added by ${user.name} from ${source}.`);
    return row.id;
  });
  syncLeadToSheet(leadId);
  await audit(user, "lead created", "lead", leadId, source);
  refresh();
  redirect(`/admin/leads/${leadId}`);
}

/** Honours a deletion request while keeping anonymous reporting figures. */
export async function anonymiseLead(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead || user.role !== "super_admin") return denied;
  if (str(f, "confirm") !== lead.ref) return { error: `Type ${lead.ref} to confirm.` };
  await tx(async (db) => {
    await db.query(
      `UPDATE leads SET name='Removed', mobile='', email='', message='', locality='', pin='', referrer='', landing_page='',
         utm='{}', idempotency_key=NULL, updated_at=now() WHERE id=$1`, [lead.id]);
    await db.query("DELETE FROM lead_activities WHERE lead_id=$1", [lead.id]);
    await db.query("DELETE FROM notifications WHERE lead_id=$1", [lead.id]);
    await db.query("UPDATE appointments SET notes='', outcome='' WHERE lead_id=$1", [lead.id]);
    await db.query("UPDATE partner_matches SET reason='', approval_note='' WHERE lead_id=$1", [lead.id]);
  });
  await audit(user, "lead anonymised", "lead", lead.id, lead.ref);
  refresh();
  return { ok: "Personal details removed." };
}

/** Sends the brief, never the contact details, to one shortlisted studio. */
export async function dispatchBrief(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead) return denied;
  if (f.get("agreed") !== "on") return { error: "Confirm the customer agreed to their brief being sent." };
  const match = await one<{ id: number; partner_id: number; brand_name: string; contact_email: string }>(
    `SELECT m.id, m.partner_id, p.brand_name, p.contact_email FROM partner_matches m JOIN partners p ON p.id = m.partner_id
     WHERE m.id = $1 AND m.lead_id = $2 AND m.shared_at IS NULL AND NOT p.archived AND p.agreement_status = 'Signed'`, [id(f, "matchId"), lead.id]);
  if (!match) return { error: "That studio can't receive this brief (already sent, or no signed agreement)." };
  await query(
    `UPDATE partner_matches SET approval_state = 'approved', approval_note = 'Brief sharing consented', approval_at = COALESCE(approval_at, now()),
       shared_at = now() WHERE id = $1`, [match.id]);
  await addActivity(null, lead.id, user.id, "System", `Brief sent to ${match.brand_name}, without contact details.`);
  await audit(user, "lead dispatched", "lead", lead.id, match.brand_name);
  const logins = await query<{ email: string }>("SELECT email FROM users WHERE partner_id = $1 AND active", [match.partner_id]);
  for (const to of new Set([match.contact_email, ...logins.map((l) => l.email)].filter(Boolean))) {
    await notify(to, `New Red Soil brief ${lead.ref}`, `Red Soil sent your studio a new brief: ${serviceLabel(lead.service)} in ${lead.locality}. Sign in to the partner portal to accept it and send a proposal.\n${siteUrl()}/designer`, lead.id);
  }
  refresh();
  return { ok: `Brief sent to ${match.brand_name}.` };
}

/** Replaces the customer's private project link and shows the new one once. */
export async function newProjectLink(f: FormData): Promise<ActionResult> {
  const { user, lead } = await access(f);
  if (!lead) return denied;
  const fresh = newAccessToken();
  await query("UPDATE leads SET access_hash = $2 WHERE id = $1", [lead.id, fresh.hash]);
  await addActivity(null, lead.id, user.id, "System", "A new project page link was made; the old one stopped working.");
  await audit(user, "project link replaced", "lead", lead.id);
  return { ok: `New link (shown once, send it to the customer): ${siteUrl()}/my/${fresh.token}` };
}
