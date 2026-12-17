import Link from "next/link";
import { Badge, Title } from "@/components/admin/ui";
import { leadScope, staff, type Lead } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { dateTime, day } from "@/lib/format";
import { BUDGETS, LEAD_SOURCES, LEAD_STATUSES, SERVICES, serviceLabel } from "@/lib/options";
import { WaterButton } from "@/components/ui/water-ripple-button";

type Search = Promise<Record<string, string | undefined>>;
const PAGE = 50;

export default async function Leads({ searchParams }: { searchParams: Search }) {
  const user = await requireUser("leads");
  const q = await searchParams;
  const scope = leadScope(user, 1);
  const where = [scope.sql];
  const params = [...scope.params];
  const add = (sql: (p: string) => string, value: unknown) => { params.push(value); where.push(sql(`$${params.length}`)); };

  if (q.q) add((p) => `(l.name ILIKE ${p} OR l.mobile ILIKE ${p} OR l.ref ILIKE ${p})`, `%${q.q.slice(0, 80).replace(/[\\%_]/g, "\\$&")}%`);
  if (q.status) add((p) => `l.status = ${p}`, q.status);
  if (q.service) add((p) => `l.service = ${p}`, q.service);
  if (q.source) add((p) => `l.source = ${p}`, q.source);
  if (q.budget) add((p) => `l.budget = ${p}`, q.budget);
  if (q.location) add((p) => `l.locality ILIKE ${p}`, `%${q.location.slice(0, 80).replace(/[\\%_]/g, "\\$&")}%`);
  if (q.owner === "none") where.push("l.owner_id IS NULL");
  else if (q.owner && /^\d{1,9}$/.test(q.owner)) add((p) => `l.owner_id = ${p}`, Number(q.owner));
  const created = "to_char(l.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')";
  if (q.from) add((p) => `${created} >= ${p}`, q.from);
  if (q.to) add((p) => `${created} <= ${p}`, q.to);

  const page = Math.max(1, Math.min(10_000, Math.floor(Number(q.page)) || 1));
  const rows = await query<Lead>(
    `SELECT l.*, u.name AS owner_name FROM leads l LEFT JOIN users u ON u.id = l.owner_id
     WHERE ${where.join(" AND ")} ORDER BY l.created_at DESC LIMIT ${PAGE + 1} OFFSET ${(page - 1) * PAGE}`, params);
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
      <Title action={<WaterButton href="/admin/leads/new" className="btn btn-primary btn-sm">Add a lead</WaterButton>}>Leads</Title>
      <form className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        {input("q", "Name, mobile or ID")}
        {select("status", "Status", [...LEAD_STATUSES])}
        {select("service", "Service", SERVICES.map((s) => [s.id, s.label]))}
        {select("source", "Source", [...LEAD_SOURCES])}
        {select("budget", "Budget", [...BUDGETS])}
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
                <td className="px-3 py-2"><Badge tone={l.status === "Lost" ? "bad" : l.status === "Won" ? "good" : "plain"}>{l.status}</Badge></td>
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
