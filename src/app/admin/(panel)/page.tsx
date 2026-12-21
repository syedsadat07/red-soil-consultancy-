import Link from "next/link";
import { Bars, Panel, Stat, Title } from "@/components/admin/ui";
import { leadScope } from "@/lib/admin";
import { can, requireUser } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { day } from "@/lib/format";
import { CLOSED_STATUSES, CONVERTED_STATUS, OFFERED_SERVICES, serviceLabel, sqlList } from "@/lib/options";
import { addDays, todayIST } from "@/lib/slots";
import { WaterButton } from "@/components/ui/water-ripple-button";

export default async function Overview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const notice = denied && <p className="card mb-5 p-4">Your role doesn't include that page.</p>;

  if (!can(user, "leads")) {
    const c = await one<{ total: number; published: number }>(
      "SELECT count(*) FILTER (WHERE NOT archived)::int AS total, count(*) FILTER (WHERE published AND NOT archived)::int AS published FROM partners");
    return (
      <>
        {notice}
        <Title>Overview</Title>
        <div className="grid gap-4 sm:grid-cols-2">
          <Stat label="Partner profiles" value={c!.total} href="/admin/partners" />
          <Stat label="Published" value={c!.published} href="/admin/partners" />
        </div>
      </>
    );
  }

  const s = leadScope(user, 1);
  const today = todayIST();
  const n = await one<Record<string, number>>(
    `SELECT count(*)::int AS total,
       count(*) FILTER (WHERE status = 'New Enquiry')::int AS new,
       count(*) FILTER (WHERE status IN ('New Enquiry', 'Contact Pending'))::int AS pending,
       count(*) FILTER (WHERE qualified_at IS NOT NULL)::int AS qualified,
       count(*) FILTER (WHERE status = '${CONVERTED_STATUS}')::int AS won,
       count(*) FILTER (WHERE status = 'Lost')::int AS lost,
       count(*) FILTER (WHERE owner_id IS NULL AND status NOT IN (${sqlList(CLOSED_STATUSES)}))::int AS unassigned
     FROM leads l WHERE ${s.sql}`, s.params);
  const extra = await one<Record<string, number>>(
    `SELECT
       (SELECT count(*) FROM appointments a JOIN leads l ON l.id=a.lead_id WHERE a.status='Requested' AND ${s.sql})::int AS requested,
       (SELECT count(*) FROM appointments a JOIN leads l ON l.id=a.lead_id WHERE a.status IN ('Confirmed','Rescheduled') AND ${s.sql})::int AS confirmed,
       (SELECT count(*) FROM partner_matches m JOIN leads l ON l.id=m.lead_id WHERE m.approval_state='pending' AND ${s.sql})::int AS pending,
       (SELECT count(*) FROM partner_matches m JOIN leads l ON l.id=m.lead_id WHERE m.proposal_received AND ${s.sql})::int AS proposals`, s.params);
  const group = (expr: string) => query<{ label: string; value: number }>(
    `SELECT ${expr} AS label, count(*)::int AS value FROM leads l WHERE ${s.sql} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 8`, s.params);
  const since = addDays(today, -13);
  const s2 = leadScope(user, 2);
  const [byService, byLocation, bySource, byDate, due] = await Promise.all([
    group("l.service"),
    group("COALESCE(NULLIF(initcap(trim(l.locality)), ''), 'Not given')"),
    group("l.source"),
    query<{ label: string; value: number }>(
      `SELECT to_char(l.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS label, count(*)::int AS value
       FROM leads l WHERE to_char(l.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') >= $1 AND ${s2.sql} GROUP BY 1`, [since, ...s2.params]),
    query<{ id: number; ref: string; name: string; status: string; next_follow_up: string }>(
      `SELECT l.id, l.ref, l.name, l.status, l.next_follow_up FROM leads l
       WHERE l.next_follow_up <> '' AND l.next_follow_up <= $1 AND l.status NOT IN (${sqlList(CLOSED_STATUSES)}) AND ${s2.sql}
       ORDER BY l.next_follow_up LIMIT 15`, [today, ...s2.params]),
  ]);
  const days = Array.from({ length: 14 }, (_, i) => addDays(since, i));

  return (
    <>
      {notice}
      <Title action={<WaterButton href="/admin/leads/new" className="btn btn-primary btn-sm">Add a lead</WaterButton>}>Overview</Title>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Total enquiries" value={n!.total} href="/admin/leads" />
        <Stat label="New enquiries" value={n!.new} href="/admin/leads?status=New%20Enquiry" />
        <Stat label="Pending: not yet contacted" value={n!.pending} href="/admin/leads?status=Contact%20Pending" />
        <Stat label="Unassigned" value={n!.unassigned} href="/admin/leads?owner=none" />
        <Stat label="Qualified leads" value={n!.qualified} />
        <Stat label="Consultations requested" value={extra!.requested} href="/admin/appointments?status=Requested" />
        <Stat label="Consultations confirmed" value={extra!.confirmed} href="/admin/appointments" />
        <Stat label="Matches awaiting approval" value={extra!.pending} />
        <Stat label="Proposals received" value={extra!.proposals} />
        <Stat label="Converted" value={n!.won} href={`/admin/leads?status=${CONVERTED_STATUS}`} />
        <Stat label="Lost" value={n!.lost} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {OFFERED_SERVICES.map((s) => (
          <Stat key={s.id} label={s.label} value={byService.find((r) => r.label === s.id)?.value ?? 0} href={`/admin/leads?service=${s.id}`} hint="enquiries" />
        ))}
      </div>
      <Panel title="Follow-ups due" className="mt-4">
        {due.length ? (
          <ul className="divide-y divide-line">
            {due.map((l) => (
              <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2">
                <Link href={`/admin/leads/${l.id}`} className="link">{l.name} ({l.ref})</Link>
                <span>{l.status} · {l.next_follow_up < today ? "Overdue since" : "Due"} {day(l.next_follow_up)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted">No follow-ups are due today.</p>}
      </Panel>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Enquiries, last 14 days">
          <Bars rows={days.map((d) => ({ label: day(d).replace(/,? \d{4}$/, ""), value: byDate.find((r) => r.label === d)?.value ?? 0 }))} />
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="By service"><Bars rows={byService.map((r) => ({ ...r, label: serviceLabel(r.label) }))} /></Panel>
          <Panel title="By location"><Bars rows={byLocation} /></Panel>
          <Panel title="By source"><Bars rows={bySource} /></Panel>
        </div>
      </div>
    </>
  );
}
