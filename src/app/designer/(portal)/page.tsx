// The studio's briefs. Only summaries: no customer name or number here.
import Link from "next/link";
import { Stat } from "@/components/admin/ui";
import { requireDesigner } from "@/lib/auth";
import { query } from "@/lib/db";
import { day } from "@/lib/format";
import { serviceLabel } from "@/lib/options";

type Row = {
  id: number; ref: string; service: string; scope: string[]; property_type: string; locality: string; city: string; budget: string;
  shared_at: Date; partner_response: string; proposal_received: boolean; homeowner_status: string; meetings: number;
};

const TABS = [
  ["new", "New", (r: Row) => r.partner_response === "pending"],
  ["active", "Accepted", (r: Row) => r.partner_response === "accepted" && !r.proposal_received],
  ["quoted", "Proposal sent", (r: Row) => r.proposal_received && r.homeowner_status !== "selected"],
  ["meetings", "Consultations", (r: Row) => r.meetings > 0],
  ["won", "Won", (r: Row) => r.homeowner_status === "selected"],
  ["declined", "Declined", (r: Row) => r.partner_response === "declined"],
] as const;

export default async function Briefs({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireDesigner();
  const { tab = "new" } = await searchParams;
  const rows = await query<Row>(
    `SELECT m.id, l.ref, l.service, l.scope, l.property_type, l.locality, l.city, l.budget, m.shared_at, m.partner_response,
            m.proposal_received, m.homeowner_status,
            (SELECT count(*)::int FROM appointments a WHERE a.lead_id = l.id AND a.partner_id = m.partner_id AND a.status IN ('Requested','Reschedule Requested')) AS meetings
     FROM partner_matches m JOIN leads l ON l.id = m.lead_id
     WHERE m.partner_id = $1 AND m.shared_at IS NOT NULL ORDER BY m.shared_at DESC`, [user.partner_id]);
  const active = TABS.find(([key]) => key === tab) ?? TABS[0];
  const shown = rows.filter(active[2]);

  return (
    <>
      <h1 className="text-3xl">Briefs</h1>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-6">
        {TABS.map(([key, label, test]) => <Stat key={key} label={label} value={rows.filter(test).length} href={`?tab=${key}`} />)}
      </div>
      <h2 className="mt-8 text-xl">{active[1]}</h2>
      {shown.length === 0 ? (
        <p className="card mt-3 p-5 text-muted">{rows.length ? "Nothing here right now." : "No briefs yet. When Red Soil sends your studio a brief that fits, it appears here and we email you."}</p>
      ) : (
        <ul className="mt-3 grid gap-3">
          {shown.map((r) => (
            <li key={r.id}>
              <Link href={`/designer/leads/${r.id}`} className="card flex flex-wrap items-center justify-between gap-3 p-5 hover:border-ink">
                <div>
                  <p className="font-semibold">{serviceLabel(r.service)}{r.scope.length ? `: ${r.scope.join(", ")}` : ""}</p>
                  <p className="text-muted">{[r.property_type, [r.locality, r.city].filter(Boolean).join(", "), r.budget].filter(Boolean).join(" · ")}</p>
                </div>
                <p className="text-sm text-muted">{r.ref} · received {day(r.shared_at)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
