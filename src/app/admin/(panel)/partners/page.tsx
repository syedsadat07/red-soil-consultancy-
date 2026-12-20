import Link from "next/link";
import { Badge, Title } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { serviceLabel } from "@/lib/options";
import type { Partner } from "@/lib/partners";
import { WaterButton } from "@/components/ui/water-ripple-button";

export default async function AdminPartners() {
  await requireUser("partners");
  const rows = await query<Partner>("SELECT * FROM partners ORDER BY archived, brand_name");
  return (
    <>
      <Title action={<WaterButton href="/admin/partners/new" className="btn btn-primary btn-sm">Add a partner</WaterButton>}>Partners</Title>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[56rem] text-left">
          <thead className="border-b border-line"><tr>{["Brand", "ID", "Status", "Handles", "Agreement", "Checks", "Placement", "Visibility"].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0">
                <td className="px-3 py-2"><Link className="link" href={`/admin/partners/${p.id}`}>{p.brand_name}</Link></td>
                <td className="px-3 py-2">P-{String(p.id).padStart(3, "0")}</td>
                <td className="px-3 py-2"><Badge tone={p.status === "Active" || p.status === "Verified" ? "good" : p.status === "Suspended" ? "bad" : "warn"}>{p.status}</Badge></td>
                <td className="px-3 py-2">{p.categories.map(serviceLabel).join(", ")}</td>
                <td className="px-3 py-2">{p.agreement_status}</td>
                <td className="px-3 py-2">{p.verification.length} of 6</td>
                <td className="px-3 py-2">{p.sponsored ? "Sponsored" : p.featured ? "Featured" : "Standard"}</td>
                <td className="px-3 py-2">{p.archived ? <Badge>Archived</Badge> : p.published ? <Badge tone="good">Published</Badge> : <Badge tone="warn">Not public</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-5 text-muted">No partners yet. Add one once you're discussing an agreement; it stays private until you publish it.</p>}
      </div>
    </>
  );
}
