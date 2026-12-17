"use server";
// What a partner studio can do. Every action checks the brief was sent to this studio.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/app/admin/actions/shared";
import { audit } from "@/lib/admin";
import { requireDesigner } from "@/lib/auth";
import { one, query, tx } from "@/lib/db";
import { day } from "@/lib/format";
import { addActivity } from "@/lib/leads";
import { notify } from "@/lib/notify";
import { priceLines, toBasisPoints, toHundredths, totals } from "@/lib/quote-math";
import { getSettings } from "@/lib/settings";

type Match = { id: number; lead_id: number; partner_response: string; brand_name: string; ref: string; email: string };

async function myMatch(matchId: number) {
  const user = await requireDesigner();
  const match = await one<Match>(
    `SELECT m.id, m.lead_id, m.partner_response, p.brand_name, l.ref, l.email
     FROM partner_matches m JOIN partners p ON p.id = m.partner_id JOIN leads l ON l.id = m.lead_id
     WHERE m.id = $1 AND m.partner_id = $2 AND m.shared_at IS NOT NULL`, [matchId, user.partner_id]);
  return { user, match };
}
const refresh = () => revalidatePath("/designer", "layout");
const denied = { error: "That brief isn't available to your studio." };

export async function respondToLead(f: FormData): Promise<ActionResult> {
  const { user, match } = await myMatch(Number(f.get("matchId")));
  if (!match) return denied;
  const answer = String(f.get("answer"));
  const note = String(f.get("note") ?? "").trim().slice(0, 500);
  if (answer !== "accepted" && answer !== "declined") return { error: "Choose accept or decline." };
  if (answer === "declined" && !note) return { error: "Tell the customer briefly why you can't take it on." };
  await query("UPDATE partner_matches SET partner_response = $2, studio_note = $3 WHERE id = $1", [match.id, answer, note]);
  await addActivity(null, match.lead_id, user.id, "System", `${match.brand_name} ${answer} the brief${note ? `: ${note}` : ""}.`);
  await audit(user, `studio ${answer} brief`, "lead", match.lead_id, match.brand_name);
  refresh();
  return { ok: answer === "accepted" ? "Accepted. Prepare your proposal below." : "Declined. Thank you for letting the customer know." };
}

const quoteSchema = z.object({
  title: z.string().trim().max(120),
  note: z.string().trim().max(2000),
  timeline: z.string().trim().max(300),
  milestones: z.string().trim().max(1000),
  exclusions: z.string().trim().max(1500),
  validUntil: z.string().trim().max(10),
  discount: z.string().trim().max(14),
  taxPercent: z.string().trim().max(6),
  lines: z.array(z.object({
    section: z.string().max(60), description: z.string().max(200), quantity: z.string().max(14),
    unit: z.string().max(20), material: z.string().max(120), rate: z.string().max(14),
  })).max(200),
});

export async function saveQuote(f: FormData): Promise<ActionResult> {
  const { user, match } = await myMatch(Number(f.get("matchId")));
  if (!match) return denied;
  if (match.partner_response === "declined") return { error: "You declined this brief, so you can't send a proposal." };
  let raw: unknown;
  try {
    raw = JSON.parse(String(f.get("payload") ?? ""));
  } catch {
    return { error: "We couldn't read the proposal. Reload the page and try again." };
  }
  const parsed = quoteSchema.safeParse(raw);
  if (!parsed.success) return { error: "Some fields are too long. Shorten them and try again." };
  const q = parsed.data;
  const { lines, errors } = priceLines(q.lines);
  const discount = q.discount ? toHundredths(q.discount) : 0n;
  const taxBp = toBasisPoints(q.taxPercent);
  if (errors.length) return { error: errors.slice(0, 3).join(" ") };
  if (discount === null) return { error: "Enter the discount as an amount in rupees." };
  if (taxBp === null) return { error: "Enter tax as a percentage between 0 and 100." };
  if (q.validUntil && !/^\d{4}-\d{2}-\d{2}$/.test(q.validUntil)) return { error: "Check the valid-until date." };
  const submit = f.get("intent") === "submit";
  if (submit && !lines.length) return { error: "Add at least one priced line before sending." };
  const t = totals(lines, discount, taxBp);

  const version = await tx(async (db) => {
    const [draft] = await db.query<{ id: number }>("SELECT id FROM quotes WHERE match_id = $1 AND status = 'draft'", [match.id]);
    const values = [q.title, q.note, q.timeline, q.milestones, q.exclusions, q.validUntil, String(t.discount), taxBp, String(t.subtotal), String(t.tax), String(t.total)];
    let quoteId: number;
    if (draft) {
      quoteId = draft.id;
      await db.query(
        `UPDATE quotes SET title=$2, note=$3, timeline=$4, milestones=$5, exclusions=$6, valid_until=$7, discount_paise=$8::bigint,
           tax_bp=$9, subtotal_paise=$10::bigint, tax_paise=$11::bigint, total_paise=$12::bigint, created_by=$13 WHERE id=$1`, [quoteId, ...values, user.id]);
      await db.query("DELETE FROM quote_items WHERE quote_id = $1", [quoteId]);
    } else {
      [{ id: quoteId }] = await db.query<{ id: number }>(
        `INSERT INTO quotes (match_id, title, note, timeline, milestones, exclusions, valid_until, discount_paise, tax_bp, subtotal_paise, tax_paise, total_paise, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::bigint,$9,$10::bigint,$11::bigint,$12::bigint,$13) RETURNING id`, [match.id, ...values, user.id]);
    }
    for (const [i, l] of lines.entries()) {
      await db.query(
        `INSERT INTO quote_items (quote_id, position, section, description, quantity_centi, unit, material, rate_paise, amount_paise)
         VALUES ($1,$2,$3,$4,$5::bigint,$6,$7,$8::bigint,$9::bigint)`,
        [quoteId, i, l.section, l.description, String(l.quantityCenti), l.unit, l.material, String(l.ratePaise), String(l.amountPaise)]);
    }
    if (!submit) return 0;
    // Sending freezes this version; any later change starts a new draft.
    const [{ next }] = await db.query<{ next: number }>("SELECT COALESCE(max(version), 0) + 1 AS next FROM quotes WHERE match_id = $1 AND status = 'submitted'", [match.id]);
    await db.query("UPDATE quotes SET status = 'submitted', version = $2, submitted_at = now() WHERE id = $1", [quoteId, next]);
    await db.query("UPDATE partner_matches SET proposal_received = true, partner_response = 'accepted' WHERE id = $1", [match.id]);
    return next;
  });

  if (!submit) {
    refresh();
    return { ok: "Draft saved. The customer can't see it until you send it." };
  }
  await addActivity(null, match.lead_id, user.id, "System", `${match.brand_name} sent proposal version ${version}.`);
  await audit(user, "quote submitted", "lead", match.lead_id, `${match.brand_name} v${version}`);
  await notify(match.email, `New proposal for your Red Soil project ${match.ref}`,
    `${match.brand_name} has sent ${version > 1 ? "a revised" : "a"} proposal. Open your project page from the link in your first Red Soil email to compare it.\n\nRed Soil`, match.lead_id);
  await notify((await getSettings()).notifyEmail, `${match.ref}: proposal from ${match.brand_name}`, `Version ${version} was sent to the customer.`, match.lead_id);
  refresh();
  return { ok: `Proposal version ${version} sent to the customer.` };
}

export async function answerConsultation(f: FormData): Promise<ActionResult> {
  const user = await requireDesigner();
  const appt = await one<{ id: number; lead_id: number; date: string; ref: string; email: string; brand_name: string }>(
    `SELECT a.id, a.lead_id, a.date, l.ref, l.email, p.brand_name FROM appointments a JOIN leads l ON l.id = a.lead_id
     JOIN partners p ON p.id = a.partner_id WHERE a.id = $1 AND a.partner_id = $2`, [Number(f.get("appointmentId")), user.partner_id]);
  if (!appt) return { error: "That request isn't for your studio." };
  const decision = String(f.get("decision"));
  const date = String(f.get("date") ?? "") || appt.date;
  const time = String(f.get("time") ?? "");
  const note = String(f.get("note") ?? "").trim().slice(0, 300);
  const status = { confirm: "Confirmed", propose: "Rescheduled", decline: "Cancelled" }[decision];
  if (!status) return { error: "Choose confirm, suggest another time, or decline." };
  if (decision !== "decline" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { error: "Set the meeting time." };
  if (decision === "propose" && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Pick the date you're suggesting." };
  if (decision === "decline" && !note) return { error: "Add a short reason for the customer." };
  await query("UPDATE appointments SET status=$2, date=$3, time=$4, studio_note=$5, updated_at=now() WHERE id=$1",
    [appt.id, status, date, decision === "decline" ? "" : time, note]);
  const said = decision === "confirm" ? `confirmed ${day(date)} at ${time}` : decision === "propose" ? `suggested ${day(date)} at ${time}` : "declined the meeting";
  await addActivity(null, appt.lead_id, user.id, "System", `${appt.brand_name} ${said}${note ? ` (${note})` : ""}.`);
  await notify(appt.email, `${appt.brand_name} ${said} (${appt.ref})`, `${appt.brand_name} ${said}${note ? `: ${note}` : ""}. See your project page for details.\n\nRed Soil`, appt.lead_id);
  refresh();
  return { ok: "The customer has been told." };
}
