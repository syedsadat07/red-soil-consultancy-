// The homeowner's private project page, reached by the link given after the enquiry.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { FileUploader } from "@/components/FileUploader";
import { dateTime, day } from "@/lib/format";
import { detailFacts } from "@/lib/booking";
import { CONSULT_MODES, CONSULT_WINDOWS, serviceLabel } from "@/lib/options";
import { leadFiles } from "@/lib/private-files";
import { hundredthsText, rupees } from "@/lib/quote-math";
import { addDays, todayIST } from "@/lib/slots";
import { STAGES, isVerified, latestQuotes, leadByToken, projectStage, sentMatches } from "@/lib/workflow";
import { DATABASE_READY, query } from "@/lib/db";
import { chooseStudio, requestStudioConsultation, shareContact, toggleShortlist } from "../../../my/actions";
import { WaterButton } from "@/components/ui/water-ripple-button";

export const metadata: Metadata = { title: "Your project", robots: { index: false, follow: false } };

type Props = { params: Promise<{ token: string }> };

export default async function MyProject({ params }: Props) {
  const { token } = await params;
  if (!DATABASE_READY) notFound();
  const lead = await leadByToken(token);
  if (!lead) notFound();

  const [matches, files, meetings] = await Promise.all([
    sentMatches(lead.id),
    leadFiles(lead.id, { documents: true }),
    query<{ id: number; partner_id: number | null; date: string; time: string; time_preference: string; mode: string; status: string; studio_note: string }>(
      "SELECT id, partner_id, date, time, time_preference, mode, status, studio_note FROM appointments WHERE lead_id=$1 ORDER BY id DESC", [lead.id]),
  ]);
  const quotes = await latestQuotes(matches.map((m) => m.id));
  const quoteFor = (matchId: number) => quotes.find((q) => q.match_id === matchId);
  const stage = projectStage(matches, quotes.length);
  const quoted = matches.filter((m) => quoteFor(m.id));
  const sectionNames = [...new Set(quotes.flatMap((q) => q.sections.map((s) => s.name)))];
  const hidden = (matchId: number) => (<><input type="hidden" name="token" value={token} /><input type="hidden" name="matchId" value={matchId} /></>);

  const brief: [string, string][] = [
    ["Service", serviceLabel(lead.service)], ["Scope", lead.scope.join(", ")], ["Property", [lead.property_type, lead.area_sqft && `${lead.area_sqft} sq ft`].filter(Boolean).join(", ")],
    ["Status", lead.project_status], ["Location", [lead.locality, lead.city].filter(Boolean).join(", ")],
    ["Budget", [lead.budget, lead.budget_flex].filter(Boolean).join(", ")], ["Styles", lead.styles.join(", ")],
    ["Plan around", lead.lifestyle.join(", ")], ...detailFacts(lead.service, lead.details, "customer"), ["Notes", lead.message],
  ];

  return (
    <div className="bg-ivory">
      <div className="wrap py-10 md:py-14">
        <p className="text-muted">Project {lead.ref} · sent {day(lead.created_at)}</p>
        <h1 className="h1 mt-2">{stage.text}</h1>
        <ol className="mt-6 grid gap-2 sm:grid-cols-5" aria-label="Progress">
          {STAGES.map((s, i) => (
            <li key={s} aria-current={i === stage.step ? "step" : undefined} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${i <= stage.step ? "border-ink bg-card" : "border-line text-muted"}`}>
              {i < stage.step ? "✓ " : ""}{s}
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-2xl text-muted">Keep this page&apos;s link to yourself: anyone with it can see your project. Studios see your brief without your name, phone or email until you choose to share them.</p>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[1.7fr_1fr] [&>*]:min-w-0">
          <div className="grid gap-6 [&>*]:min-w-0">
            <section className="card p-6" aria-labelledby="studios-title">
              <h2 id="studios-title" className="h3">Studios</h2>
              {matches.length === 0 ? (
                <p className="mt-2 text-muted">Our team is reviewing your brief. Once it&apos;s ready we send it to suitable studios and they appear here.</p>
              ) : (
                <ul className="mt-4 grid gap-4">
                  {matches.map((m) => {
                    const q = quoteFor(m.id);
                    const meeting = meetings.find((x) => x.partner_id === m.partner_id);
                    return (
                      <li key={m.id} className={`rounded-xl border p-5 ${m.homeowner_status === "selected" ? "border-ink" : "border-line"}`}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-display font-semibold tracking-tight text-2xl">{m.brand_name}</p>
                            <p className="text-sm text-muted">
                              {isVerified(m.verification) && <span className="mr-2 font-semibold text-[#2f5a27]">✓ Verified</span>}
                              {m.partner_response === "declined" ? "Can't take this project" : q ? `Proposal received${q.version > 1 ? ` (version ${q.version})` : ""}` : m.partner_response === "accepted" ? "Preparing a proposal" : "Reviewing your brief"}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {m.published && <WaterButton href={`/partners/${m.slug}`} className="btn btn-secondary btn-sm">Profile</WaterButton>}
                            <ActionForm action={toggleShortlist}>{hidden(m.id)}<WaterButton className="btn btn-secondary btn-sm" aria-pressed={m.shortlisted}>{m.shortlisted ? "★ Shortlisted" : "☆ Shortlist"}</WaterButton></ActionForm>
                          </div>
                        </div>
                        {m.studio_note && <p className="mt-2 text-sm text-muted">Studio&apos;s note: {m.studio_note}</p>}
                        {m.partner_response !== "declined" && (
                          <div className="mt-4 grid gap-4 border-t border-line pt-4 md:grid-cols-2">
                            <div>
                              <p className="font-semibold">Contact details</p>
                              {m.contact_shared_at ? (
                                <p className="text-sm text-muted">Shared on {day(m.contact_shared_at)}.</p>
                              ) : (
                                <ActionForm action={shareContact} confirm={`Share your name, phone number and email with ${m.brand_name}?`}>
                                  {hidden(m.id)}
                                  <p className="text-sm text-muted">Not shared. They can still reply here.</p>
                                  <WaterButton className="btn btn-secondary btn-sm mt-2">Share my contact details</WaterButton>
                                </ActionForm>
                              )}
                            </div>
                            <div>
                              <p className="font-semibold">Meeting</p>
                              {meeting ? (
                                <p className="text-sm">
                                  {meeting.mode}, {day(meeting.date)} {meeting.time || meeting.time_preference}: <strong>{meeting.status}</strong>
                                  {meeting.studio_note && <span className="block text-muted">{meeting.studio_note}</span>}
                                </p>
                              ) : (
                                <details>
                                  <summary className="link cursor-pointer">Request a consultation</summary>
                                  <ActionForm action={requestStudioConsultation} className="mt-2 grid gap-2">
                                    {hidden(m.id)}
                                    <select name="mode" className="field" required defaultValue=""><option value="" disabled>How to meet</option>{CONSULT_MODES.map((x) => <option key={x}>{x}</option>)}</select>
                                    <input type="date" name="date" className="field" required min={addDays(todayIST(), 1)} max={addDays(todayIST(), 60)} aria-label="Preferred date" />
                                    <select name="window" className="field" required defaultValue=""><option value="" disabled>Time of day</option>{CONSULT_WINDOWS.map((x) => <option key={x}>{x}</option>)}</select>
                                    <WaterButton className="btn btn-primary btn-sm">Send request</WaterButton>
                                  </ActionForm>
                                </details>
                              )}
                            </div>
                          </div>
                        )}
                        {q && m.homeowner_status !== "selected" && (
                          <ActionForm action={chooseStudio} className="mt-4" confirm={`Choose ${m.brand_name} for your project?`}>
                            {hidden(m.id)}
                            <WaterButton className="btn btn-primary btn-sm">Choose this studio</WaterButton>
                          </ActionForm>
                        )}
                        {m.homeowner_status === "selected" && <p className="mt-4 font-semibold">✓ You chose this studio.</p>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {quoted.length > 0 && (
              <section className="card p-6" aria-labelledby="compare-title">
                <h2 id="compare-title" className="h3">Compare proposals</h2>
                <p className="mt-1 text-sm text-muted">Each studio priced the same brief. Totals are as quoted by the studio; ask them about anything that looks different.</p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[36rem] text-left text-[.95rem]">
                    <thead><tr className="border-b border-line"><th className="py-2 pr-3"><span className="sr-only">Item</span></th>{quoted.map((m) => <th key={m.id} scope="col" className="py-2 pr-3 font-display font-semibold tracking-tight text-lg">{m.brand_name}{m.shortlisted && " ★"}</th>)}</tr></thead>
                    <tbody>
                      {sectionNames.map((name) => (
                        <tr key={name} className="border-b border-line">
                          <th scope="row" className="py-2 pr-3 font-medium">{name}</th>
                          {quoted.map((m) => { const s = quoteFor(m.id)!.sections.find((x) => x.name === name); return <td key={m.id} className="py-2 pr-3 tabular-nums">{s ? rupees(s.total) : <span className="text-muted">Not included</span>}</td>; })}
                        </tr>
                      ))}
                      {([
                        ["Discount", (q) => (BigInt(q.discount_paise) ? `− ${rupees(q.discount_paise)}` : "None")],
                        ["Tax", (q) => (q.tax_bp ? `${rupees(q.tax_paise)} (${hundredthsText(q.tax_bp)}%)` : "Not included")],
                        ["Total", (q) => <strong>{rupees(q.total_paise)}</strong>],
                        ["Timeline", (q) => q.timeline || "Not stated"],
                        ["Payment stages", (q) => q.milestones || "Not stated"],
                        ["Not included", (q) => q.exclusions || "Not stated"],
                        ["Valid until", (q) => (q.valid_until ? day(q.valid_until) : "Not stated")],
                      ] as [string, (q: NonNullable<ReturnType<typeof quoteFor>>) => React.ReactNode][]).map(([label, get]) => (
                        <tr key={label} className="border-b border-line align-top last:border-0">
                          <th scope="row" className="py-2 pr-3 font-medium">{label}</th>
                          {quoted.map((m) => <td key={m.id} className="whitespace-pre-line py-2 pr-3">{get(quoteFor(m.id)!)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {quoted.map((m) => {
                  const q = quoteFor(m.id)!;
                  return (
                    <details key={m.id} className="mt-4 border-t border-line pt-3">
                      <summary className="link cursor-pointer">Every line from {m.brand_name}</summary>
                      {q.note && <p className="mt-2 whitespace-pre-line">{q.note}</p>}
                      <div className="mt-2 overflow-x-auto">
                        <table className="w-full min-w-[34rem] text-left text-sm">
                          <thead><tr className="border-b border-line">{["Section", "Item", "Material", "Qty", "Rate", "Amount"].map((h) => <th key={h} className="py-1.5 pr-2">{h}</th>)}</tr></thead>
                          <tbody>
                            {q.items.map((i) => (
                              <tr key={i.id} className="border-b border-line tabular-nums">
                                <td className="py-1.5 pr-2">{i.section}</td><td className="pr-2">{i.description}</td><td className="pr-2">{i.material}</td>
                                <td className="pr-2">{hundredthsText(i.quantity_centi)} {i.unit}</td><td className="pr-2">{rupees(i.rate_paise)}</td><td className="pr-2">{rupees(i.amount_paise)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="mt-1 text-sm text-muted">Sent {dateTime(q.submitted_at)}</p>
                    </details>
                  );
                })}
              </section>
            )}
          </div>

          <aside className="grid gap-6">
            <section className="card p-6" aria-labelledby="brief-title">
              <h2 id="brief-title" className="h3">Your brief</h2>
              <dl className="mt-3 divide-y divide-line">
                {brief.filter(([, v]) => v).map(([k, v]) => <div key={k} className="py-2"><dt className="text-sm text-muted">{k}</dt><dd>{v}</dd></div>)}
              </dl>
              <p className="mt-3 text-sm text-muted">To change something, reply to our call or message us with your reference {lead.ref}.</p>
            </section>
            <section className="card p-6" aria-labelledby="files-title">
              <h2 id="files-title" className="h3">Files</h2>
              {files.length ? (
                <ul className="mt-2 grid gap-1">{files.map((f) => <li key={f.id}><a className="link" href={f.url} target="_blank" rel="noreferrer">{f.name}</a></li>)}</ul>
              ) : <p className="mt-2 text-muted">No files yet.</p>}
              <FileUploader token={token} />
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
