import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { PartnerForm } from "@/components/admin/PartnerForm";
import { Field, Panel, Title } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { one, query } from "@/lib/db";
import type { Partner } from "@/lib/partners";
import { addProject, removeProject, setArchived } from "../../../actions/partners";
import { WaterButton } from "@/components/ui/water-ripple-button";

export default async function EditPartner({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("partners");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_000_000_000) notFound();
  const partner = await one<Partner>("SELECT * FROM partners WHERE id=$1", [id]);
  if (!partner) notFound();
  const projects = await query<{ id: number; media_id: number; title: string; summary: string }>("SELECT * FROM portfolio WHERE partner_id=$1 ORDER BY id", [id]);

  return (
    <>
      <Link href="/admin/partners" className="link">All partners</Link>
      <Title action={partner.published && !partner.archived && <WaterButton href={`/partners/${partner.slug}`} className="btn btn-secondary btn-sm">View live profile</WaterButton>}>{partner.brand_name}</Title>
      <PartnerForm p={partner} />

      <Panel title="Project photos" className="mt-4 max-w-4xl">
        <ul className="mb-4 grid gap-3 sm:grid-cols-3">
          {projects.map((w) => (
            <li key={w.id} className="rounded-lg border border-line p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/media/${w.media_id}`} alt={w.title} className="aspect-[4/3] w-full rounded object-cover" />
              <p className="mt-1 font-semibold">{w.title}</p>
              <p className="text-sm text-muted">{w.summary}</p>
              <ActionForm action={removeProject} confirm={`Remove “${w.title}”? The photo is deleted.`}>
                <input type="hidden" name="projectId" value={w.id} />
                <button className="link cursor-pointer">Remove</button>
              </ActionForm>
            </li>
          ))}
        </ul>
        <ActionForm action={addProject} reset className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={id} />
          <Field label="Title"><input name="title" className="field" required /></Field>
          <Field label="Summary (type, location area, style, scope)"><input name="summary" className="field" /></Field>
          <Field label="Photo, up to 1.5 MB"><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="field" required /></Field>
          <label className="flex items-end gap-2 pb-2"><input type="checkbox" name="approved" required className="mb-1 h-4 w-4 accent-clay" />The partner permitted publishing this. It shows no customer address or personal detail.</label>
          <div className="col-span-full"><WaterButton className="btn btn-secondary btn-sm">Add project</WaterButton></div>
        </ActionForm>
      </Panel>

      <Panel title={partner.archived ? "Restore" : "Archive"} className="mt-4 max-w-4xl">
        <ActionForm action={setArchived} confirm={partner.archived ? undefined : "Archive this partner? It is removed from the website."}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="archived" value={String(!partner.archived)} />
          <WaterButton className="btn btn-secondary btn-sm">{partner.archived ? "Restore partner" : "Archive partner"}</WaterButton>
        </ActionForm>
      </Panel>
    </>
  );
}
