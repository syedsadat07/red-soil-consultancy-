import Link from "next/link";
import { Title } from "@/components/admin/ui";
import { leadScope } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { CLOSED_STATUSES, CONVERTED_STATUS, serviceLabel, sqlList } from "@/lib/options";
import { WaterButton } from "@/components/ui/water-ripple-button";

type Row = { mobile: string; name: string; email: string | null; enquiries: number; open: number; converted: number; services: string[]; last_at: Date };

/** One row per mobile number, with everything that customer has asked for. */
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser("leads");
  const { q = "" } = await searchParams;
  const scope = leadScope(user, 1);
  const params = [...scope.params];
  let search = "";
  if (q) {
    params.push(`%${q.slice(0, 80).replace(/[\\%_]/g, "\\$&")}%`);
    search = `AND (l.name ILIKE $${params.length} OR l.mobile ILIKE $${params.length} OR l.email ILIKE $${params.length})`;
  }
  const rows = await query<Row>(
    `SELECT l.mobile, (array_agg(l.name ORDER BY l.created_at DESC))[1] AS name,
            (array_agg(l.email ORDER BY l.created_at DESC) FILTER (WHERE l.email <> ''))[1] AS email,
            count(*)::int AS enquiries,
            count(*) FILTER (WHERE l.status NOT IN (${sqlList(CLOSED_STATUSES)}))::int AS open,
            count(*) FILTER (WHERE l.status = '${CONVERTED_STATUS}')::int AS converted,
            array_agg(DISTINCT l.service) AS services, max(l.created_at) AS last_at
     FROM leads l WHERE l.mobile <> '' AND ${scope.sql} ${search}
     GROUP BY l.mobile ORDER BY max(l.created_at) DESC LIMIT 200`, params);

  return (
    <>
      <Title>Customers</Title>
      <form className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <label><span className="label text-sm">Name, mobile or email</span><input name="q" defaultValue={q} className="field" /></label>
        <WaterButton className="btn btn-primary btn-sm">Search</WaterButton>
        <Link href="/admin/customers" className="link pb-2">Clear</Link>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[52rem] text-left text-[.95rem]">
          <thead className="border-b border-line">
            <tr>{["Customer", "Mobile", "Email", "Enquiries", "Open", "Converted", "Services", "Latest"].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.mobile} className="border-b border-line last:border-0 hover:bg-ivory">
                <td className="px-3 py-2">{c.name}</td>
                <td className="whitespace-nowrap px-3 py-2"><Link className="link" href={`/admin/leads?q=${c.mobile}`}>{c.mobile}</Link></td>
                <td className="px-3 py-2">{c.email ?? ""}</td>
                <td className="px-3 py-2 tabular-nums">{c.enquiries}</td>
                <td className="px-3 py-2 tabular-nums">{c.open}</td>
                <td className="px-3 py-2 tabular-nums">{c.converted}</td>
                <td className="px-3 py-2">{c.services.map(serviceLabel).join(", ")}</td>
                <td className="whitespace-nowrap px-3 py-2">{dateTime(c.last_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-5 text-muted">No customers yet. They appear here as soon as someone sends an enquiry.</p>}
      </div>
      <p className="mt-3 text-sm text-muted">Select a mobile number to see that customer&apos;s enquiry history.</p>
    </>
  );
}
