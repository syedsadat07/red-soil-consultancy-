import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { AppointmentForm, type Appointment } from "@/components/admin/AppointmentForm";
import { Badge, Field, Panel, Title } from "@/components/admin/ui";
import { getLead, staff } from "@/lib/admin";
import { ALL_BUDGETS, ALL_PROPERTY_TYPES, detailFacts } from "@/lib/booking";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { rankPartners, type MatchPartner } from "@/lib/matching";
import { leadFiles } from "@/lib/private-files";
import { hundredthsText, rupees } from "@/lib/quote-math";
import { latestQuotes } from "@/lib/workflow";
import { ACTIVITY_TYPES, LEAD_STATUSES, LOST_REASONS, serviceLabel } from "@/lib/options";
import { WaterButton } from "@/components/ui/water-ripple-button";
import {
  addAppointment, addNote, anonymiseLead, claimLead, dispatchBrief, editCustomer, newProjectLink, proposeMatch, updateMatch, updatePipeline,
} from "../../../actions/leads";

type Match = {
  contact_shared_at: Date | null; shortlisted: boolean; homeowner_status: string; studio_note: string;
  id: number; partner_id: number; brand_name: string; reason: string; approval_state: string; approval_note: string; approval_at: Date | null;
  shared_at: Date | null; partner_response: string; proposal_received: boolean; commission_amount: number | null; commission_status: string;
  contact_person: string; contact_phone: string; contact_email: string;
};

export default async function LeadDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("leads");
  const lead = await getLead(user, Number((await params).id));
  if (!lead) notFound();

  const [people, activities, consents, appointments, matches, partners, notifications] = await Promise.all([
    staff(),
    query<{ id: number; type: string; note: string; created_at: Date; staff: string | null }>(
      "SELECT a.*, u.name AS staff FROM lead_activities a LEFT JOIN users u ON u.id=a.staff_id WHERE lead_id=$1 ORDER BY a.id DESC", [lead.id]),
    query<{ id: number; text: string; version: string; source: string; created_at: Date }>("SELECT * FROM consent_records WHERE lead_id=$1 ORDER BY id", [lead.id]),
    query<Appointment>("SELECT * FROM appointments WHERE lead_id=$1 ORDER BY id DESC", [lead.id]),
    query<Match>(
      `SELECT m.*, p.brand_name, p.contact_person, p.contact_phone, p.contact_email FROM partner_matches m
       JOIN partners p ON p.id=m.partner_id WHERE m.lead_id=$1 ORDER BY m.id`, [lead.id]),
    query<MatchPartner>(
      `SELECT id, brand_name, categories, services, cities, areas, budget_bands, status, availability, archived, agreement_status
       FROM partners WHERE NOT archived AND agreement_status='Signed' ORDER BY brand_name`),
    query<{ id: number; subject: string; recipient: string; status: string; created_at: Date }>(
      "SELECT * FROM notifications WHERE lead_id=$1 ORDER BY id DESC LIMIT 20", [lead.id]),
  ]);

  const [quotes, files] = await Promise.all([latestQuotes(matches.map((m) => m.id)), leadFiles(lead.id, { documents: true })]);
  const hidden = <input type="hidden" name="leadId" value={lead.id} />;
  const suggestions = rankPartners(lead, partners).filter((s) => !matches.some((m) => m.partner_id === s.partner.id)).slice(0, 5);
  const canShortlist = partners.filter((p) => ["Verified", "Active"].includes(p.status));
  const withCurrent = (list: readonly string[], value: string) => (value && !list.includes(value) ? [value, ...list] : list);
  const facts: [string, string][] = [
    ["Service", serviceLabel(lead.service)], ["Needs", lead.scope.join(", ")], ["Property", lead.property_type], ["Project status", lead.project_status],
    ["Location", [lead.locality, lead.city, lead.pin].filter(Boolean).join(", ")], ["Budget", lead.budget], ["Asked about", lead.interested_partner],
    ["Area", lead.area_sqft ? `${lead.area_sqft} sq ft` : ""], ["Styles", lead.styles.join(", ")], ["Plan around", lead.lifestyle.join(", ")],
    ["Budget flexibility", lead.budget_flex],
    ...detailFacts(lead.service, lead.details, "staff"),
    ["Message", lead.message], ["Source", lead.source],
    ["Campaign", Object.entries(lead.utm).filter(([, v]) => v).map(([k, v]) => `${k.replace("utm_", "")}: ${v}`).join(", ")],
    ["First page", lead.landing_page], ["Referrer", lead.referrer], ["Created", dateTime(lead.created_at)], ["First contact", dateTime(lead.first_contact_at)],
  ];

  return (
    <>
      <Link href="/admin/leads" className="link">All leads</Link>
      <Title action={!lead.owner_id && (
        <ActionForm action={claimLead}>{hidden}<WaterButton className="btn btn-primary btn-sm">Take this lead</WaterButton></ActionForm>
      )}>
        {lead.name} <span className="text-lg text-muted">{lead.ref}</span>
      </Title>
      <p className="-mt-3 mb-5 flex flex-wrap items-center gap-4">
        {lead.mobile && <><a className="link" href={`tel:+91${lead.mobile}`}>Call {lead.mobile}</a><a className="link" target="_blank" rel="noreferrer" href={`https://wa.me/91${lead.mobile}`}>WhatsApp</a></>}
        {lead.email && <a className="link" href={`mailto:${lead.email}`}>{lead.email}</a>}
        <Badge>{lead.status}</Badge>
      </p>

      <div className="grid items-start gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid gap-4">
          <Panel title="Pipeline">
            <ActionForm action={updatePipeline} className="grid gap-3 sm:grid-cols-2">
              {hidden}
              <Field label="Status"><select name="status" key={lead.status} defaultValue={lead.status} className="field">{LEAD_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field label="Reason, if lost or cancelled"><select name="lostReason" key={lead.lost_reason} defaultValue={lead.lost_reason} className="field"><option value="">Not lost</option>{LOST_REASONS.map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field label="Next follow-up"><input type="date" name="nextFollowUp" defaultValue={lead.next_follow_up} className="field" /></Field>
              {user.role === "super_admin" && (
                <Field label="Owner"><select name="ownerId" key={lead.owner_id} defaultValue={lead.owner_id ?? ""} className="field"><option value="">Unassigned</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
              )}
              <div className="col-span-full"><WaterButton className="btn btn-primary btn-sm">Save pipeline</WaterButton></div>
            </ActionForm>
          </Panel>

          <Panel title="Studios">
            <p className="mb-3 text-sm text-muted">Shortlist studios that fit, then send each the brief. Studios never see the customer's name, phone or email until the customer shares them from their project page.</p>
            {matches.map((m) => {
              const q = quotes.find((x) => x.match_id === m.id);
              return (
              <div key={m.id} className="mb-3 rounded-lg border border-line p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg">{m.brand_name}{m.shortlisted && " ★"}</h3>
                  <span className="flex flex-wrap gap-2">
                    <Badge tone={m.shared_at ? "good" : "plain"}>{m.shared_at ? "Brief sent" : "Not sent"}</Badge>
                    {m.shared_at && <Badge tone={m.partner_response === "accepted" ? "good" : m.partner_response === "declined" ? "bad" : "warn"}>Studio: {m.partner_response}</Badge>}
                    {m.contact_shared_at && <Badge tone="good">Contact shared</Badge>}
                    {m.homeowner_status === "selected" && <Badge tone="good">Chosen by customer</Badge>}
                  </span>
                </div>
                <p className="text-sm">{m.reason}</p>
                {m.shared_at && <p className="text-sm text-muted">Sent {dateTime(m.shared_at)}{m.studio_note && ` · Studio's note: ${m.studio_note}`}</p>}
                {q && (
                  <details className="mt-2">
                    <summary className="link cursor-pointer">Proposal version {q.version}: {rupees(q.total_paise)}</summary>
                    <ul className="mt-2 text-sm">
                      {q.items.map((i) => <li key={i.id}>{i.section}: {i.description}, {hundredthsText(i.quantity_centi)} {i.unit} × {rupees(i.rate_paise)} = {rupees(i.amount_paise)}</li>)}
                    </ul>
                    <p className="mt-1 text-sm">Subtotal {rupees(q.subtotal_paise)}, discount {rupees(q.discount_paise)}, tax {rupees(q.tax_paise)}. Timeline: {q.timeline || "not stated"}.</p>
                  </details>
                )}
                {!m.shared_at && (
                  <ActionForm action={dispatchBrief} className="mt-3 grid gap-2" confirm={`Send this brief, without contact details, to ${m.brand_name}?`}>
                    {hidden}<input type="hidden" name="matchId" value={m.id} />
                    <label className="flex gap-2 text-sm"><input type="checkbox" name="agreed" required className="mt-1 h-4 w-4 accent-clay" />The customer agreed that their brief, without their contact details, may be sent to partner studios (website enquiries agree on the form).</label>
                    <div><WaterButton className="btn btn-primary btn-sm">Send brief to {m.brand_name}</WaterButton></div>
                  </ActionForm>
                )}
                {m.shared_at && (
                  <ActionForm action={updateMatch} className="mt-3 flex flex-wrap items-end gap-2">
                    {hidden}<input type="hidden" name="matchId" value={m.id} />
                    <Field label="Partner response"><select name="partnerResponse" key={m.partner_response} defaultValue={m.partner_response} className="field"><option value="pending">Pending</option><option value="accepted">Accepted</option><option value="declined">Declined</option></select></Field>
                    <label className="flex min-h-12 items-center gap-2"><input type="checkbox" name="proposalReceived" defaultChecked={m.proposal_received} className="h-4 w-4 accent-clay" />Proposal received</label>
                    {user.role === "super_admin" && (
                      <>
                        <Field label="Commission ₹"><input name="commissionAmount" inputMode="numeric" defaultValue={m.commission_amount ?? ""} className="field w-32" /></Field>
                        <Field label="Commission status"><select name="commissionStatus" key={m.commission_status} defaultValue={m.commission_status} className="field"><option value="">None</option><option>Expected</option><option>Invoiced</option><option>Received</option></select></Field>
                      </>
                    )}
                    <WaterButton className="btn btn-secondary btn-sm">Save progress</WaterButton>
                  </ActionForm>
                )}
              </div>
              );
            })}
            {suggestions.length > 0 && (
              <div className="mb-4">
                <h3 className="text-lg">Suggested partners</h3>
                <p className="mb-2 text-sm text-muted">Matched on service, city, area, budget and the work requested. Verified or Active partners with a signed agreement only.</p>
                <ul className="grid gap-2">
                  {suggestions.map(({ partner: p, reasons, gaps }) => (
                    <li key={p.id} className="rounded-lg border border-line p-3">
                      <ActionForm action={proposeMatch} className="flex flex-wrap items-center justify-between gap-3">
                        {hidden}<input type="hidden" name="partnerId" value={p.id} /><input type="hidden" name="reason" value={reasons.join(". ")} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{p.brand_name}</p>
                          <p className="text-sm">{reasons.join(" · ")}</p>
                          {gaps.length > 0 && <p className="text-sm text-muted">Check: {gaps.join(" · ")}</p>}
                        </div>
                        <WaterButton className="btn btn-secondary btn-sm">Shortlist</WaterButton>
                      </ActionForm>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {partners.length ? (
              <ActionForm action={proposeMatch} reset className="mt-2 flex flex-wrap items-end gap-2">
                {hidden}
                <Field label="Add to shortlist"><select name="partnerId" className="field" required><option value="">Choose a partner</option>{canShortlist.map((p) => <option key={p.id} value={p.id}>{p.brand_name}</option>)}</select></Field>
                <div className="min-w-56 flex-1"><Field label="Why they fit"><input name="reason" className="field" required /></Field></div>
                <WaterButton className="btn btn-secondary btn-sm">Shortlist</WaterButton>
              </ActionForm>
            ) : <p className="text-muted">No partner with a signed agreement yet. Add one under Partners.</p>}
          </Panel>

          <Panel title="Appointments">
            {appointments.map((a) => (
              <div key={a.id} className="mb-3 rounded-lg border border-line p-4">
                <AppointmentForm a={a} people={people} canAssign={user.role === "super_admin"} />
              </div>
            ))}
            <ActionForm action={addAppointment} reset className="flex flex-wrap items-end gap-2">
              {hidden}
              <Field label="New appointment date"><input type="date" name="date" className="field" required /></Field>
              <Field label="Time"><input type="time" name="time" className="field" required /></Field>
              <WaterButton className="btn btn-secondary btn-sm">Book confirmed appointment</WaterButton>
            </ActionForm>
          </Panel>

          <Panel title="Activity">
            <ActionForm action={addNote} reset className="mb-4 flex flex-wrap items-end gap-2">
              {hidden}
              <Field label="Type"><select name="type" className="field">{ACTIVITY_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
              <div className="min-w-56 flex-1"><Field label="What happened?"><textarea name="note" rows={2} className="field" required /></Field></div>
              <WaterButton className="btn btn-secondary btn-sm">Add to timeline</WaterButton>
            </ActionForm>
            <ol className="divide-y divide-line">
              {activities.map((a) => (
                <li key={a.id} className="py-2">
                  <p className="whitespace-pre-line"><strong>{a.type === "System" ? "" : `${a.type}: `}</strong>{a.note}</p>
                  <p className="text-sm text-muted">{dateTime(a.created_at)}{a.staff && ` by ${a.staff}`}</p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="grid gap-4">
          <Panel title="Requirement">
            <dl className="divide-y divide-line">
              {facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="py-1.5"><dt className="text-sm text-muted">{k}</dt><dd className="break-words">{v}</dd></div>)}
            </dl>
          </Panel>
          <Panel title="Files">
            {files.length ? <ul className="grid gap-1">{files.map((f) => <li key={f.id}><a className="link" href={f.url} target="_blank" rel="noreferrer">{f.name}</a>{f.kind === "document" && <span className="ml-2"><Badge tone="warn">Document: staff only</Badge></span>}</li>)}</ul> : <p className="text-muted">No files.</p>}
          </Panel>
          <Panel title="Customer's project page">
            <p className="text-sm text-muted">The customer follows proposals on a private page. If they lost the link, or the lead came by phone, make a new one and send it to them. The old link stops working.</p>
            <ActionForm action={newProjectLink} className="mt-3" confirm="Make a new link? The customer's old link stops working.">
              {hidden}
              <WaterButton className="btn btn-secondary btn-sm">Make a new project link</WaterButton>
            </ActionForm>
          </Panel>
          <Panel title="Consent record">
            {consents.map((c) => (
              <div key={c.id} className="mb-3 text-sm">
                <p className="font-semibold">Given {dateTime(c.created_at)} (version {c.version}, {c.source})</p>
                <p className="text-muted">{c.text}</p>
              </div>
            ))}
          </Panel>
          <Panel title="Edit customer details">
            <details>
              <summary className="link cursor-pointer">Open the edit form</summary>
              <ActionForm action={editCustomer} className="mt-3 grid gap-3">
                {hidden}
                <Field label="Name"><input name="name" defaultValue={lead.name} className="field" /></Field>
                <Field label="Mobile"><input name="mobile" defaultValue={lead.mobile} className="field" /></Field>
                <Field label="Email"><input name="email" defaultValue={lead.email} className="field" /></Field>
                <Field label="Locality"><input name="locality" defaultValue={lead.locality} className="field" /></Field>
                <Field label="City"><input name="city" defaultValue={lead.city} className="field" /></Field>
                <Field label="PIN"><input name="pin" defaultValue={lead.pin} className="field" /></Field>
                <Field label="Property type"><select name="propertyType" defaultValue={lead.property_type} className="field"><option value="">Not given</option>{withCurrent(ALL_PROPERTY_TYPES, lead.property_type).map((s) => <option key={s}>{s}</option>)}</select></Field>
                <Field label="Budget"><select name="budget" defaultValue={lead.budget} className="field"><option value="">Not given</option>{withCurrent(ALL_BUDGETS, lead.budget).map((s) => <option key={s}>{s}</option>)}</select></Field>
                <Field label="Message"><textarea name="message" defaultValue={lead.message} rows={3} className="field" /></Field>
                <WaterButton className="btn btn-secondary btn-sm">Save details</WaterButton>
              </ActionForm>
            </details>
          </Panel>
          {notifications.length > 0 && (
            <Panel title="Emails">
              <ul className="text-sm">
                {notifications.map((n) => <li key={n.id} className="py-1">{n.subject}<br /><span className="text-muted">{n.recipient}: {n.status === "not_configured" ? "not sent, email isn't set up" : n.status}</span></li>)}
              </ul>
            </Panel>
          )}
          {user.role === "super_admin" && lead.mobile && (
            <Panel title="Deletion request">
              <details>
                <summary className="link cursor-pointer">Remove this customer's personal details</summary>
                <ActionForm action={anonymiseLead} className="mt-3 grid gap-3" confirm="This permanently removes the personal details. It cannot be undone.">
                  {hidden}
                  <Field label={`Type ${lead.ref} to confirm`}><input name="confirm" className="field" required /></Field>
                  <WaterButton className="btn btn-secondary btn-sm">Remove personal details</WaterButton>
                </ActionForm>
              </details>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
