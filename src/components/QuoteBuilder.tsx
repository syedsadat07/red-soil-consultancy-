"use client";
// An itemised proposal. Totals are worked out here as you type, in whole paise,
// and worked out again on the server before anything is saved.
import { useMemo, useState } from "react";
import { saveQuote } from "@/app/designer/actions";
import { priceLines, rupees, toBasisPoints, toHundredths, totals, type QuoteLineInput } from "@/lib/quote-math";
import { ActionForm } from "./admin/ActionForm";
import { WaterButton } from "@/components/ui/water-ripple-button";

export type QuoteDraft = {
  title: string; note: string; timeline: string; milestones: string; exclusions: string; validUntil: string;
  discount: string; taxPercent: string; lines: QuoteLineInput[];
};

const blank = (section = ""): QuoteLineInput => ({ section, description: "", quantity: "1", unit: "", material: "", rate: "" });

export function QuoteBuilder({ matchId, initial, sections }: { matchId: number; initial: QuoteDraft; sections: string[] }) {
  const [q, setQ] = useState<QuoteDraft>({ ...initial, lines: initial.lines.length ? initial.lines : [blank(sections[0] ?? "")] });
  const set = <K extends keyof QuoteDraft>(k: K, v: QuoteDraft[K]) => setQ((now) => ({ ...now, [k]: v }));
  const setLine = (i: number, k: keyof QuoteLineInput, v: string) => setQ((now) => ({ ...now, lines: now.lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)) }));

  const sum = useMemo(() => {
    const { lines, errors } = priceLines(q.lines);
    const t = totals(lines, toHundredths(q.discount || "0") ?? 0n, toBasisPoints(q.taxPercent) ?? 0);
    return { ...t, errors, amounts: q.lines.map((l) => priceLines([l]).lines[0]?.amountPaise) };
  }, [q]);

  const text = (k: keyof QuoteDraft, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label><span className="label text-[.95rem]">{label}</span><input className="field" value={q[k] as string} onChange={(e) => set(k, e.target.value)} {...extra} /></label>
  );
  const area = (k: keyof QuoteDraft, label: string) => (
    <label><span className="label text-[.95rem]">{label}</span><textarea className="field" rows={3} value={q[k] as string} onChange={(e) => set(k, e.target.value)} /></label>
  );

  return (
    <ActionForm action={saveQuote} className="grid grid-cols-1 gap-5">
      <input type="hidden" name="matchId" value={matchId} />
      <input type="hidden" name="payload" value={JSON.stringify(q)} />
      <div className="grid gap-3 sm:grid-cols-2">
        {text("title", "Proposal title", { placeholder: "e.g. 3BHK interiors, warm modern" })}
        {text("validUntil", "Valid until", { type: "date" })}
      </div>
      {area("note", "Introduction for the customer")}

      <fieldset className="min-w-0">
        <legend className="label">Line items</legend>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead><tr>{["Room or category", "Description", "Material, brand, grade", "Qty", "Unit", "Rate ₹", "Amount", ""].map((h) => <th key={h} className="pb-1 pr-2 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {q.lines.map((l, i) => (
                <tr key={i} className="align-top">
                  <td className="pb-2 pr-2"><input className="field" list="quote-sections" aria-label={`Line ${i + 1} room or category`} value={l.section} onChange={(e) => setLine(i, "section", e.target.value)} /></td>
                  <td className="pb-2 pr-2"><input className="field" aria-label={`Line ${i + 1} description`} value={l.description} onChange={(e) => setLine(i, "description", e.target.value)} /></td>
                  <td className="pb-2 pr-2"><input className="field" aria-label={`Line ${i + 1} material`} value={l.material} onChange={(e) => setLine(i, "material", e.target.value)} /></td>
                  <td className="w-20 pb-2 pr-2"><input className="field" inputMode="decimal" aria-label={`Line ${i + 1} quantity`} value={l.quantity} onChange={(e) => setLine(i, "quantity", e.target.value)} /></td>
                  <td className="w-24 pb-2 pr-2"><input className="field" placeholder="sq ft" aria-label={`Line ${i + 1} unit`} value={l.unit} onChange={(e) => setLine(i, "unit", e.target.value)} /></td>
                  <td className="w-32 pb-2 pr-2"><input className="field" inputMode="decimal" aria-label={`Line ${i + 1} rate`} value={l.rate} onChange={(e) => setLine(i, "rate", e.target.value)} /></td>
                  <td className="w-28 pb-2 pr-2 pt-3 tabular-nums">{sum.amounts[i] !== undefined ? rupees(sum.amounts[i]!) : ""}</td>
                  <td className="pb-2 pt-2"><button type="button" className="link cursor-pointer" aria-label={`Remove line ${i + 1}`} onClick={() => setQ((now) => ({ ...now, lines: now.lines.filter((_, j) => j !== i) }))}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <datalist id="quote-sections">{sections.map((s) => <option key={s} value={s} />)}</datalist>
        <WaterButton type="button" className="btn btn-secondary btn-sm mt-1" onClick={() => setQ((now) => ({ ...now, lines: [...now.lines, blank(now.lines.at(-1)?.section)] }))}>Add a line</WaterButton>
        {sum.errors.length > 0 && <ul className="error mt-2">{sum.errors.slice(0, 4).map((e) => <li key={e}>{e}</li>)}</ul>}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        {text("discount", "Discount ₹", { inputMode: "decimal", placeholder: "0" })}
        {text("taxPercent", "Tax %", { inputMode: "decimal", placeholder: "Enter your applicable rate" })}
      </div>
      <dl className="ml-auto grid w-full max-w-xs gap-1 rounded-lg bg-ivory p-4 tabular-nums">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{rupees(sum.subtotal)}</dd></div>
        <div className="flex justify-between"><dt>Discount</dt><dd>− {rupees(sum.discount)}</dd></div>
        <div className="flex justify-between"><dt>Tax</dt><dd>{rupees(sum.tax)}</dd></div>
        <div className="flex justify-between border-t border-line pt-1 font-bold"><dt>Total</dt><dd>{rupees(sum.total)}</dd></div>
      </dl>
      <div className="grid gap-3 sm:grid-cols-2">
        {area("timeline", "Timeline")}
        {area("milestones", "Payment stages")}
      </div>
      {area("exclusions", "Not included, and assumptions")}
      <div className="flex flex-wrap gap-3">
        <WaterButton name="intent" value="draft" className="btn btn-secondary">Save draft</WaterButton>
        <WaterButton name="intent" value="submit" className="btn btn-primary">Send to customer</WaterButton>
      </div>
    </ActionForm>
  );
}
