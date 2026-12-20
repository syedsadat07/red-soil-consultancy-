// Copies each new lead to a Google Sheet through a small Google Apps Script web app
// (see scripts/google-sheet-webhook.gs). Optional: with no SHEETS_WEBHOOK_URL nothing happens.
// The lead is already saved before this runs, so a failure here never affects the customer.
import "server-only";
import { after } from "next/server";
import { one } from "./db";
import { serviceLabel } from "./options";

type LeadRow = {
  ref: string; created_at: Date | string; name: string; mobile: string; email: string; service: string;
  property_type: string; project_status: string; city: string; locality: string; budget: string;
  status: string; source: string; message: string;
};

const received = (d: Date | string) =>
  new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });

async function push(leadId: number) {
  const url = process.env.SHEETS_WEBHOOK_URL;
  if (!url) return;
  try {
    const lead = await one<LeadRow>(
      `SELECT ref, created_at, name, mobile, email, service, property_type, project_status, city, locality,
              budget, status, source, message FROM leads WHERE id = $1`, [leadId]);
    if (!lead) return;
    const res = await fetch(url, {
      method: "POST",
      redirect: "follow", // Apps Script answers through a redirect
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        secret: process.env.SHEETS_WEBHOOK_SECRET ?? "",
        row: [lead.ref, received(lead.created_at), lead.name, lead.mobile, lead.email, serviceLabel(lead.service),
          lead.property_type, lead.project_status, lead.city, lead.locality, lead.budget, lead.status, lead.source, lead.message],
      }),
    });
    const out = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!res.ok || !out?.ok) console.error("sheet sync failed", res.status, out?.error ?? "");
  } catch (err) {
    console.error("sheet sync failed", err);
  }
}

/** Sends a saved lead to the sheet after the response has gone out. */
export function syncLeadToSheet(leadId: number) {
  if (!process.env.SHEETS_WEBHOOK_URL) return;
  try {
    after(() => push(leadId));
  } catch {
    void push(leadId); // not inside a request
  }
}
