// Downloads the filtered enquiry list as a CSV file that opens in Excel.
import { audit } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { detailFacts } from "@/lib/booking";
import { leadWhere } from "@/lib/lead-query";
import { serviceLabel } from "@/lib/options";

type Row = {
  ref: string; created_at: Date; name: string; mobile: string; email: string; service: string; property_type: string; project_status: string;
  locality: string; city: string; pin: string; budget: string; scope: string[]; details: Record<string, string | string[]>; source: string;
  status: string; lost_reason: string; owner_name: string | null; next_follow_up: string; consultation: string | null; message: string;
};

/** Quotes a value, and stops a spreadsheet running anything that starts like a formula. */
const cell = (value: unknown) => {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const user = await requireUser("leads");
  const filters = Object.fromEntries(new URL(req.url).searchParams) as Record<string, string>;
  const { sql, params } = leadWhere(user, filters);
  const rows = await query<Row>(
    `SELECT l.ref, l.created_at, l.name, l.mobile, l.email, l.service, l.property_type, l.project_status, l.locality, l.city, l.pin, l.budget,
            l.scope, l.details, l.source, l.status, l.lost_reason, u.name AS owner_name, l.next_follow_up, l.message,
            (SELECT concat_ws(' ', a.mode, a.date, NULLIF(a.time, ''), NULLIF(a.time_preference, ''), '(' || a.status || ')')
               FROM appointments a WHERE a.lead_id = l.id ORDER BY a.id DESC LIMIT 1) AS consultation
     FROM leads l LEFT JOIN users u ON u.id = l.owner_id WHERE ${sql} ORDER BY l.created_at DESC LIMIT 5000`, params);

  const head = ["Enquiry ID", "Submitted (IST)", "Customer", "Mobile", "Email", "Service", "Property type", "Property status", "Locality", "City", "PIN", "Budget",
    "Requirements", "Other answers", "Source", "Status", "Lost/cancelled reason", "Owner", "Next follow-up", "Latest consultation", "Message"];
  const when = (d: Date) => new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const lines = rows.map((r) => [
    r.ref, when(r.created_at), r.name, r.mobile, r.email, serviceLabel(r.service), r.property_type, r.project_status, r.locality, r.city, r.pin, r.budget,
    r.scope.join("; "),
    // The property address stays out of the file: it is for the enquiry screen only.
    detailFacts(r.service, r.details, "partner").map(([k, v]) => `${k}: ${v}`).join(" | "),
    r.source, r.status, r.lost_reason, r.owner_name ?? "Unassigned", r.next_follow_up, r.consultation ?? "", r.message,
  ].map(cell).join(","));

  await audit(user, "enquiries exported", "lead", null, `${rows.length} rows`);
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response("\uFEFF" + [head.map(cell).join(","), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="red-soil-enquiries-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
