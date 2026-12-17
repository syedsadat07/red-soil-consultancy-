import Link from "next/link";
import { Title } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { dateTime } from "@/lib/format";

export default async function Audit() {
  await requireUser("audit");
  const rows = await query<{ id: number; action: string; entity: string; entity_id: number | null; detail: string; created_at: Date; name: string | null }>(
    "SELECT a.*, u.name FROM audit_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 300");
  return (
    <>
      <Title>Audit log</Title>
      <p className="mb-3 text-muted">The latest 300 significant actions.</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left text-[.95rem]">
          <thead className="border-b border-line"><tr>{["When", "Who", "Action", "Record", "Detail"].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line align-top last:border-0">
                <td className="whitespace-nowrap px-3 py-2">{dateTime(r.created_at)}</td>
                <td className="px-3 py-2">{r.name}</td>
                <td className="px-3 py-2">{r.action}</td>
                <td className="px-3 py-2">
                  {r.entity === "lead" && r.entity_id ? <Link className="link" href={`/admin/leads/${r.entity_id}`}>Lead {r.entity_id}</Link>
                    : r.entity === "partner" && r.entity_id ? <Link className="link" href={`/admin/partners/${r.entity_id}`}>Partner {r.entity_id}</Link>
                    : `${r.entity} ${r.entity_id ?? ""}`}
                </td>
                <td className="px-3 py-2">{r.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
