import Link from "next/link";
import { Badge, Title } from "@/components/admin/ui";
import { staff, type Lead } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { BUDGET_GROUPS } from "@/lib/booking";
import { dateTime, day } from "@/lib/format";
import { leadWhere } from "@/lib/lead-query";
import { CONVERTED_STATUS, LEAD_SOURCES, LEAD_STATUSES, OFFERED_SERVICES, serviceLabel } from "@/lib/options";
import { WaterButton } from "@/components/ui/water-ripple-button";

type Search = Promise<Record<string, string | undefined>>;
const PAGE = 50;

export default async function Leads({ searchParams }: { searchParams: Search }) {
  const user = await requireUser("leads");
  const q = await searchParams;
  const { sql, params } = leadWhere(user, q);

  const page = Math.max(1, Math.min(10_000, Math.floor(Number(q.page)) || 1));
  const rows = await query<Lead>(
    `SELECT l.*, u.name AS owner_name FROM leads l LEFT JOIN users u ON u.id = l.owner_id
     WHERE ${sql} ORDER BY l.created_at DESC LIMIT ${PAGE + 1} OFFSET ${(page - 1) * PAGE}`, params);
  const people = await staff();
  const link = (n: number) => `?${new URLSearchParams({ ...(q as Record<string, string>), page: String(n) })}`;

  const select = (name: string, label: string, options: (string | [string, string])[]) => (
    <label><span className="label text-sm">{label}</span>
      <select name={name} defaultValue={q[name] ?? ""} className="field">
        <option value="">Any</option>
        {options.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{t}</option>; })}
      </select>
    </label>
  );
  const input = (name: string, label: string, type = "text") => (
    <label><span className="label text-sm">{label}</span><input name={name} type={type} defaultValue={q[name] ?? ""} className="field" /></label>
  );

  return (
    <>
      <Title action={
        <span className="flex flex-wrap gap-2">
          <a href={`/admin/leads/export?${new URLSearchParams(Object.entries(q).flatMap(([k, v]) => (k !== "page" && v ? [[k, v]] : [])))}`} className="btn btn-secondary btn-sm">Export to Excel (CSV)</a>
          <WaterButton href="/admin/leads/new" className="btn btn-primary btn-sm">Add a lead</WaterButton>
        </span>
      }>Leads</Title>
      <nav aria-label="Service" className="mb-4 flex flex-wrap gap-2">
        {[["", "All enquiries"], ...OFFERED_SERVICES.map((s): [string, string] => [s.id, s.label])].map(([id, label]) => (
          <Link key={id} href={id ? `?service=${id}` : "/admin/leads"} aria-current={(q.service ?? "") === id ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 font-semibold ${(q.service ?? "") === id ? "border-ink bg-ink text-ivory" : "border-line bg-card"}`}>{label}</Link>
        ))}
      </nav>
      <form className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        {input("q", "Name, mobile or ID")}
        {select("status", "Status", [...LEAD_STATUSES])}
        {select("service", "Service", OFFERED_SERVICES.map((s) => [s.id, s.label]))}
        {select("source", "Source", [...LEAD_SOURCES])}
        <label><span className="label text-sm">Budget</span>
          <select name="budget" defaultValue={q.budget ?? ""} className="field">
            <option value="">Any</option>
            {BUDGET_GROUPS.map(([service, bands]) => <optgroup key={service} label={serviceLabel(service)}>{bands.map((b) => <option key={service + b} value={b}>{b}</option>)}</optgroup>)}
          </select>
        </label>
        {input("location", "Location")}
        {select("owner", "Owner", [["none", "Unassigned"], ...people.map((p): [string, string] => [String(p.id), p.name])])}
        {input("from", "Created from", "date")}
        {input("to", "Created to", "date")}
        <div className="flex items-end gap-3">
          <WaterButton className="btn btn-primary btn-sm">Filter</WaterButton>
          <Link href="/admin/leads" className="link pb-2">Clear</Link>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[70rem] text-left text-[.95rem]">
          <thead className="border-b border-line">
            <tr>{["Lead ID", "Customer", "Mobile", "Service", "Location", "Budget", "Source", "Owner", "Status", "Created", "Follow-up"].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.slice(0, PAGE).map((l) => (
              <tr key={l.id} className="border-b border-line last:border-0 hover:bg-ivory">
                <td className="whitespace-nowrap px-3 py-2"><Link href={`/admin/leads/${l.id}`} className="link">{l.ref}</Link></td>
                <td className="px-3 py-2">{l.name}</td>
                <td className="whitespace-nowrap px-3 py-2">{l.mobile}</td>
                <td className="px-3 py-2">{serviceLabel(l.service)}</td>
                <td className="px-3 py-2">{[l.locality, l.city].filter(Boolean).join(", ")}</td>
                <td className="px-3 py-2">{l.budget}</td>
                <td className="px-3 py-2">{l.source}</td>
                <td className="px-3 py-2">{l.owner_name ?? <Badge tone="warn">Unassigned</Badge>}</td>
                <td className="px-3 py-2"><Badge tone={l.status === "Lost" ? "bad" : l.status === CONVERTED_STATUS ? "good" : "plain"}>{l.status}</Badge></td>
                <td className="whitespace-nowrap px-3 py-2">{dateTime(l.created_at)}</td>
                <td className="whitespace-nowrap px-3 py-2">{l.next_follow_up ? day(l.next_follow_up) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-5 text-muted">No leads match. New website enquiries appear here as soon as they're sent.</p>}
      </div>
      <div className="mt-3 flex gap-4">
        {page > 1 && <Link className="link" href={link(page - 1)}>Newer</Link>}
        {rows.length > PAGE && <Link className="link" href={link(page + 1)}>Older</Link>}
      </div>
    </>
  );
}
