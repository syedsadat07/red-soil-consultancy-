import { Bars, Panel, Stat, Title } from "@/components/admin/ui";
import { leadScope } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { CONVERTED_STATUS, serviceLabel } from "@/lib/options";
import { addDays, todayIST } from "@/lib/slots";
import { WaterButton } from "@/components/ui/water-ripple-button";

type Search = Promise<{ from?: string; to?: string }>;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
const date = (v: string | undefined, fallback: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : fallback);

export default async function Reports({ searchParams }: { searchParams: Search }) {
  const user = await requireUser("reports");
  const q = await searchParams;
  const from = date(q.from, addDays(todayIST(), -89));
  const to = date(q.to, todayIST());
  const scope = leadScope(user, 3);
  const params = [from, to, ...scope.params];
  const where = `to_char(l.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') BETWEEN $1 AND $2 AND ${scope.sql}`;

  const n = (await one<Record<string, number | null>>(
    `SELECT count(*)::int AS total,
       count(l.first_contact_at)::int AS contacted,
       count(l.qualified_at)::int AS qualified,
       count(*) FILTER (WHERE l.status = '${CONVERTED_STATUS}')::int AS won,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM (l.first_contact_at - l.created_at)) / 60)::float AS response,
       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM appointments a WHERE a.lead_id=l.id))::int AS booked,
       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM appointments a WHERE a.lead_id=l.id AND a.status='Completed'))::int AS completed,
       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM partner_matches m WHERE m.lead_id=l.id AND m.shared_at IS NOT NULL))::int AS introduced,
       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM partner_matches m WHERE m.lead_id=l.id AND m.proposal_received))::int AS proposals
     FROM leads l WHERE ${where}`, params))!;
  const num = (k: string) => Number(n[k] ?? 0);

  const group = (expr: string, extra = "") => query<{ label: string; value: number }>(
    `SELECT ${expr} AS label, count(*)::int AS value FROM leads l WHERE ${where} ${extra} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 15`, params);
  const [bySource, byService, byLocation, byMonth, lost, partners] = await Promise.all([
    group("l.source"),
    group("l.service"),
    group("COALESCE(NULLIF(initcap(trim(l.locality)), ''), 'Not given')"),
    query<{ label: string; value: number }>(
      `SELECT to_char(l.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM') AS label, count(*)::int AS value FROM leads l WHERE ${where} GROUP BY 1 ORDER BY 1`, params),
    group("l.lost_reason", "AND l.status = 'Lost'"),
    query<{ brand_name: string; shortlisted: number; approved: number; shared: number; accepted: number; proposals: number; won: number; commission: number; received: number }>(
      `SELECT p.brand_name, count(*)::int AS shortlisted,
         count(*) FILTER (WHERE m.approval_state='approved')::int AS approved,
         count(m.shared_at)::int AS shared,
         count(*) FILTER (WHERE m.partner_response='accepted')::int AS accepted,
         count(*) FILTER (WHERE m.proposal_received)::int AS proposals,
         count(*) FILTER (WHERE l.status = '${CONVERTED_STATUS}' AND m.proposal_received)::int AS won,
         COALESCE(sum(m.commission_amount),0)::int AS commission,
         COALESCE(sum(m.commission_amount) FILTER (WHERE m.commission_status='Received'),0)::int AS received
       FROM partner_matches m JOIN partners p ON p.id=m.partner_id JOIN leads l ON l.id=m.lead_id
       WHERE ${where} GROUP BY p.brand_name ORDER BY 2 DESC`, params),
  ]);

  const response = n.response == null ? "–" : num("response") < 90 ? `${Math.round(num("response"))} min` : `${(num("response") / 60).toFixed(1)} hours`;
  const answered = partners.reduce((s, p) => s + p.shared, 0);
  const accepted = partners.reduce((s, p) => s + p.accepted, 0);
  const inr = (v: number) => `₹${v.toLocaleString("en-IN")}`;
  const headers = ["Partner", "Shortlisted", "Customer approved", "Shared", "Accepted", "Proposals", "Converted with proposal", ...(user.role === "super_admin" ? ["Commission", "Received"] : [])];

  return (
    <>
      <Title action={<a href={`/admin/leads/export?from=${from}&to=${to}`} className="btn btn-secondary btn-sm">Export enquiries (CSV)</a>}>Reports</Title>
      <form className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <label><span className="label text-sm">From</span><input type="date" name="from" defaultValue={from} className="field" /></label>
        <label><span className="label text-sm">To</span><input type="date" name="to" defaultValue={to} className="field" /></label>
        <WaterButton className="btn btn-primary btn-sm">Apply</WaterButton>
      </form>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Enquiries" value={num("total")} />
        <Stat label="Contact rate" value={pct(num("contacted"), num("total"))} hint={`${num("contacted")} contacted`} />
        <Stat label="Median first response" value={response} />
        <Stat label="Qualified rate" value={pct(num("qualified"), num("total"))} hint={`${num("qualified")} qualified`} />
        <Stat label="Consultation booking rate" value={pct(num("booked"), num("total"))} hint={`${num("booked")} booked`} />
        <Stat label="Consultation completion" value={pct(num("completed"), num("booked"))} hint={`${num("completed")} completed`} />
        <Stat label="Partner acceptance" value={pct(accepted, answered)} hint={`${accepted} of ${answered} introductions`} />
        <Stat label="Proposal rate" value={pct(num("proposals"), num("introduced"))} hint="of introduced leads" />
        <Stat label="Conversion rate" value={pct(num("won"), num("total"))} hint={`${num("won")} converted`} />
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Enquiries by source"><Bars rows={bySource} /></Panel>
        <Panel title="Enquiries by service"><Bars rows={byService.map((r) => ({ ...r, label: serviceLabel(r.label) }))} /></Panel>
        <Panel title="Enquiries by location"><Bars rows={byLocation} /></Panel>
        <Panel title="Enquiries by month"><Bars rows={byMonth} /></Panel>
        <Panel title="Lost-lead reasons"><Bars rows={lost.filter((r) => r.label)} empty="No lost leads in this period." /></Panel>
      </div>
      <Panel title="Partner performance" className="mt-4">
        {partners.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-[.95rem]">
              <thead><tr className="border-b border-line">{headers.map((h) => <th key={h} className="py-2 pr-3">{h}</th>)}</tr></thead>
              <tbody>
                {partners.map((p) => (
                  <tr key={p.brand_name} className="border-b border-line tabular-nums last:border-0">
                    <th scope="row" className="py-2 pr-3 font-medium">{p.brand_name}</th>
                    <td>{p.shortlisted}</td><td>{p.approved}</td><td>{p.shared}</td><td>{p.accepted}</td><td>{p.proposals}</td><td>{p.won}</td>
                    {user.role === "super_admin" && <><td>{inr(p.commission)}</td><td>{inr(p.received)}</td></>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-muted">No partner introductions in this period.</p>}
      </Panel>
    </>
  );
}
