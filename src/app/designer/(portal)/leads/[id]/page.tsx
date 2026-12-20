// One brief, as a studio sees it. Contact details stay hidden until the customer shares them.
import Link from "next/link";
import { notFound } from "next/navigation";
import { answerConsultation, respondToLead } from "@/app/designer/actions";
import { ActionForm } from "@/components/admin/ActionForm";
import { Badge, Panel } from "@/components/admin/ui";
import { QuoteBuilder, type QuoteDraft } from "@/components/QuoteBuilder";
import { requireDesigner } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { dateTime, day } from "@/lib/format";
import { detailFacts, scopeOptions } from "@/lib/booking";
import { serviceLabel, type ServiceId } from "@/lib/options";
import { leadFiles } from "@/lib/private-files";
import { hundredthsText, rupees } from "@/lib/quote-math";
import { withItems, type Quote } from "@/lib/workflow";
import { WaterButton } from "@/components/ui/water-ripple-button";

type Brief = {
  match_id: number; lead_id: number; reason: string; partner_response: string; studio_note: string; shared_at: Date;
  contact_shared_at: Date | null; homeowner_status: string; ref: string; name: string; mobile: string; email: string;
  service: string; scope: string[]; property_type: string; project_status: string; locality: string; city: string;
  budget: string; budget_flex: string; area_sqft: number | null; styles: string[]; lifestyle: string[]; message: string;
  details: Record<string, string | string[]>;
};

const toDraft = (q?: Awaited<ReturnType<typeof withItems>>[number]): QuoteDraft => ({
  title: q?.title ?? "", note: q?.note ?? "", timeline: q?.timeline ?? "", milestones: q?.milestones ?? "", exclusions: q?.exclusions ?? "",
  validUntil: q?.valid_until ?? "", discount: q && BigInt(q.discount_paise) ? hundredthsText(q.discount_paise) : "",
  taxPercent: q?.tax_bp ? hundredthsText(q.tax_bp) : "",
  lines: (q?.items ?? []).map((i) => ({ section: i.section, description: i.description, quantity: hundredthsText(i.quantity_centi), unit: i.unit, material: i.material, rate: hundredthsText(i.rate_paise) })),
});

export default async function StudioBrief({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireDesigner();
  const matchId = Number((await params).id);
  if (!Number.isInteger(matchId) || matchId < 1 || matchId > 2_000_000_000) notFound();
  const b = await one<Brief>(
    `SELECT m.id AS match_id, m.lead_id, m.reason, m.partner_response, m.studio_note, m.shared_at, m.contact_shared_at, m.homeowner_status,
            l.ref, l.name, l.mobile, l.email, l.service, l.scope, l.property_type, l.project_status, l.locality, l.city, l.budget,
            l.budget_flex, l.area_sqft, l.styles, l.lifestyle, l.message, l.details
     FROM partner_matches m JOIN leads l ON l.id = m.lead_id
     WHERE m.id = $1 AND m.partner_id = $2 AND m.shared_at IS NOT NULL`, [matchId, user.partner_id]);
  if (!b) notFound();

  const [files, quotes, meetings] = await Promise.all([
    leadFiles(b.lead_id),
    query<Quote>("SELECT * FROM quotes WHERE match_id = $1 ORDER BY status = 'draft' DESC, version DESC", [matchId]).then(withItems),
    query<{ id: number; date: string; time: string; time_preference: string; mode: string; status: string; studio_note: string }>(
      "SELECT id, date, time, time_preference, mode, status, studio_note FROM appointments WHERE lead_id=$1 AND partner_id=$2 ORDER BY id DESC", [b.lead_id, user.partner_id]),
  ]);
  const draft = quotes.find((q) => q.status === "draft");
  const sent = quotes.filter((q) => q.status === "submitted");
  const facts: [string, string][] = [
    ["Service", serviceLabel(b.service)], ["Scope", b.scope.join(", ")],
    ["Property", [b.property_type, b.area_sqft && `${b.area_sqft} sq ft`].filter(Boolean).join(", ")], ["Status", b.project_status],
    ["Location", [b.locality, b.city].filter(Boolean).join(", ")], ["Budget", [b.budget, b.budget_flex].filter(Boolean).join(", ")],
    ["Styles", b.styles.join(", ")], ["Plan around", b.lifestyle.join(", ")],
    ...detailFacts(b.service, b.details, "partner"),
    ["Customer's notes", b.message],
  ];
  const sections = [...new Set([...b.scope, ...scopeOptions(b.service as ServiceId), "Civil and painting", "Lighting", "Design fee", "Logistics"])];

  return (
    <>
      <Link href="/designer" className="link">All briefs</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl">Brief {b.ref}</h1>
        <Badge tone={b.partner_response === "declined" ? "bad" : b.partner_response === "accepted" ? "good" : "warn"}>{b.partner_response === "pending" ? "Awaiting your answer" : b.partner_response}</Badge>
        {b.homeowner_status === "selected" && <Badge tone="good">Customer chose your studio</Badge>}
      </div>
      <p className="mt-1 text-muted">Sent to you {dateTime(b.shared_at)}. Every studio on this brief received the same version.</p>

      <div className="mt-6 grid items-start gap-4 xl:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
        <div className="grid gap-4 [&>*]:min-w-0">
          {b.partner_response === "pending" && (
            <Panel title="Can you take this on?">
              <ActionForm action={respondToLead} className="grid gap-3">
                <input type="hidden" name="matchId" value={matchId} />
                <label><span className="label text-[.95rem]">Note for the customer (needed if you decline)</span><input name="note" className="field" maxLength={500} /></label>
                <div className="flex gap-3">
                  <WaterButton name="answer" value="accepted" className="btn btn-primary btn-sm">Accept</WaterButton>
                  <WaterButton name="answer" value="declined" className="btn btn-secondary btn-sm">Decline</WaterButton>
                </div>
              </ActionForm>
            </Panel>
          )}

          {b.partner_response !== "declined" && (
            <Panel title={draft ? "Proposal draft" : sent.length ? "Revise your proposal" : "Your proposal"}>
              {sent.length > 0 && !draft && <p className="mb-3 text-sm text-muted">Sending again creates version {sent[0].version + 1}; the customer keeps seeing earlier versions in your history.</p>}
              <QuoteBuilder key={matchId} matchId={matchId} initial={toDraft(draft ?? sent[0])} sections={sections} />
            </Panel>
          )}

          {sent.length > 0 && (
            <Panel title="Sent versions">
              <ul className="divide-y divide-line">
                {sent.map((q) => (
                  <li key={q.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <span>Version {q.version}{q.title && `: ${q.title}`}</span>
                    <span className="tabular-nums">{rupees(q.total_paise)} · {dateTime(q.submitted_at)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {meetings.length > 0 && (
            <Panel title="Consultation requests">
              {meetings.map((m) => (
                <div key={m.id} className="mb-3 rounded-lg border border-line p-4">
                  <p><strong>{m.mode || "Meeting"}</strong>, {day(m.date)} {m.time || m.time_preference} · <Badge tone={m.status === "Requested" ? "warn" : m.status === "Cancelled" ? "bad" : "good"}>{m.status}</Badge></p>
                  {m.studio_note && <p className="text-sm text-muted">Your note: {m.studio_note}</p>}
                  {["Requested", "Reschedule Requested"].includes(m.status) && (
                    <ActionForm action={answerConsultation} className="mt-3 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="appointmentId" value={m.id} />
                      <label><span className="label text-sm">Date</span><input type="date" name="date" defaultValue={m.date} className="field" /></label>
                      <label><span className="label text-sm">Time</span><input type="time" name="time" className="field" /></label>
                      <label className="min-w-48 flex-1"><span className="label text-sm">Note</span><input name="note" className="field" maxLength={300} /></label>
                      <WaterButton name="decision" value="confirm" className="btn btn-primary btn-sm">Confirm</WaterButton>
                      <WaterButton name="decision" value="propose" className="btn btn-secondary btn-sm">Suggest this time</WaterButton>
                      <WaterButton name="decision" value="decline" className="btn btn-secondary btn-sm">Decline</WaterButton>
                    </ActionForm>
                  )}
                </div>
              ))}
            </Panel>
          )}
        </div>

        <div className="grid gap-4 [&>*]:min-w-0">
          <Panel title="Customer">
            {b.contact_shared_at ? (
              <dl className="grid gap-1">
                <div><dt className="text-sm text-muted">Name</dt><dd>{b.name}</dd></div>
                <div><dt className="text-sm text-muted">Mobile</dt><dd><a className="link" href={`tel:+91${b.mobile}`}>{b.mobile}</a></dd></div>
                {b.email && <div><dt className="text-sm text-muted">Email</dt><dd><a className="link" href={`mailto:${b.email}`}>{b.email}</a></dd></div>}
                <p className="mt-1 text-sm text-muted">Shared by the customer on {day(b.contact_shared_at)}.</p>
              </dl>
            ) : (
              <p className="text-muted">Hidden until the customer chooses to share them. Send a clear proposal; they can then share their details or ask for a meeting.</p>
            )}
          </Panel>
          <Panel title="The brief">
            <dl className="divide-y divide-line">
              {facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="py-1.5"><dt className="text-sm text-muted">{k}</dt><dd>{v}</dd></div>)}
            </dl>
            {b.reason && <p className="mt-3 text-sm"><strong>Why Red Soil matched you:</strong> {b.reason}</p>}
          </Panel>
          <Panel title="Files">
            {files.length ? (
              <ul className="grid gap-1">{files.map((f) => <li key={f.id}><a className="link" href={f.url} target="_blank" rel="noreferrer">{f.name}</a></li>)}</ul>
            ) : <p className="text-muted">No files attached.</p>}
            <p className="mt-2 text-sm text-muted">Links expire after 15 minutes; reload the page for fresh ones.</p>
          </Panel>
        </div>
      </div>
    </>
  );
}
