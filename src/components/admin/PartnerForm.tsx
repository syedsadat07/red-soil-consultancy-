import { savePartner } from "@/app/admin/actions/partners";
import { BUDGET_BANDS } from "@/lib/booking";
import {
  AGREEMENT_STATUSES, PARTNER_AVAILABILITY, PARTNER_SERVICES, PARTNER_STATUSES, PRICE_BASES, PROJECT_TYPES, SERVICES, SPECIALITIES, VERIFICATION_CHECKS,
} from "@/lib/options";
import type { Partner } from "@/lib/partners";
import { ActionForm } from "./ActionForm";
import { Checks, Field, Panel } from "./ui";
import { WaterButton } from "@/components/ui/water-ripple-button";

export function PartnerForm({ p }: { p?: Partner }) {
  const input = (name: string, label: string, value: string | number | null | undefined, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label}><input name={name} defaultValue={value ?? ""} className="field" {...extra} /></Field>
  );
  const group = (label: string, children: React.ReactNode) => (
    <fieldset className="col-span-full"><legend className="label text-[.95rem]">{label}</legend>{children}</fieldset>
  );
  const flag = (name: string, label: string, on?: boolean) => (
    <label className="flex gap-2"><input type="checkbox" name={name} defaultChecked={on} className="mt-1 h-4 w-4 accent-clay" />{label}</label>
  );

  return (
    <ActionForm action={savePartner} className="grid max-w-4xl gap-4">
      {p && <input type="hidden" name="id" value={p.id} />}
      <Panel title="Public profile">
        <div className="grid gap-3 sm:grid-cols-2">
          {input("brandName", "Brand or company name", p?.brand_name, { required: true })}
          {input("shortDescription", "Short introduction", p?.short_description, { maxLength: 200 })}
          <Field label="Full description" wide><textarea name="description" rows={5} defaultValue={p?.description} className="field" /></Field>
          {group("Service categories (which of the four booking services they handle)", <Checks name="categories" options={SERVICES.map((s) => ({ id: s.id, label: s.label }))} selected={p?.categories ?? []} />)}
          {group("Services offered", <Checks name="services" options={PARTNER_SERVICES} selected={p?.services ?? []} />)}
          {group("Specialities and design styles", <Checks name="specialities" options={SPECIALITIES} selected={p?.specialities ?? []} />)}
          {group("Project types", <Checks name="projectTypes" options={PROJECT_TYPES} selected={p?.project_types ?? []} />)}
          {group("Budgets they take on: interiors and renovation", <Checks name="budgetBands" options={[...new Set([...BUDGET_BANDS.interiors, ...BUDGET_BANDS.renovation])]} selected={p?.budget_bands ?? []} />)}
          {group("Budgets they take on: buying and selling property", <Checks name="budgetBands" options={BUDGET_BANDS.property} selected={p?.budget_bands ?? []} />)}
          {input("areas", "Areas served (comma separated)", p?.areas.join(", "), { placeholder: "Whitefield, Sarjapur Road" })}
          {input("cities", "Cities served (comma separated)", p?.cities.join(", "), { placeholder: "Bengaluru" })}
          {input("experience", "Experience", p?.experience, { placeholder: "e.g. 12 years, 300+ homes", maxLength: 120 })}
          {input("consultationMethods", "Consultation availability", p?.consultation_methods, { placeholder: "e.g. Studio visit, home visit" })}
          {input("website", "Website (https://)", p?.website, { type: "url" })}
          {input("social", "Social page (https://)", p?.social, { type: "url" })}
          <Field label={`Logo, JPG/PNG/WebP up to 1.5 MB${p?.logo_media_id ? " (uploaded; choose to replace)" : ""}`}><input type="file" name="logo" accept="image/jpeg,image/png,image/webp" className="field" /></Field>
          <Field label={`Cover photo${p?.cover_media_id ? " (uploaded; choose to replace)" : ""}`}><input type="file" name="cover" accept="image/jpeg,image/png,image/webp" className="field" /></Field>
        </div>
      </Panel>
      <Panel title="Indicative price">
        <div className="grid gap-3 sm:grid-cols-2">
          {input("priceMin", "From (₹)", p?.price_min, { inputMode: "numeric" })}
          {input("priceMax", "To (₹)", p?.price_max, { inputMode: "numeric" })}
          <Field label="Pricing basis"><select name="priceBasis" defaultValue={p?.price_basis ?? ""} key={p?.price_basis} className="field"><option value="">Choose</option>{PRICE_BASES.map((b) => <option key={b}>{b}</option>)}</select></Field>
          {input("priceConfirmedOn", "Partner last confirmed on", p?.price_confirmed_on, { type: "date" })}
        </div>
        <p className="mt-2 text-sm text-muted">Enter prices only if the partner supplied and approved them.</p>
      </Panel>
      <Panel title="Internal only">
        <div className="grid gap-3 sm:grid-cols-3">
          {input("contactPerson", "Contact person", p?.contact_person)}
          {input("contactPhone", "Contact phone", p?.contact_phone)}
          {input("contactEmail", "Contact email", p?.contact_email, { type: "email" })}
          <Field label="Notes and commercial terms" wide><textarea name="internalNotes" rows={3} defaultValue={p?.internal_notes} className="field" /></Field>
          {group("Verification checks completed", <Checks name="verification" options={VERIFICATION_CHECKS} selected={p?.verification ?? []} />)}
          <Field label="Partner status"><select name="status" defaultValue={p?.status ?? "Pending Verification"} key={p?.status} className="field">{PARTNER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Availability"><select name="availability" defaultValue={p?.availability ?? "Available"} key={p?.availability} className="field">{PARTNER_AVAILABILITY.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Agreement status"><select name="agreementStatus" defaultValue={p?.agreement_status ?? "Not started"} key={p?.agreement_status} className="field">{AGREEMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        </div>
      </Panel>
      <Panel title="Publishing">
        <div className="grid gap-2">
          {flag("displayPermission", "The partner gave written permission to show their brand, logo and photos.", p?.display_permission)}
          {flag("featured", "Featured", p?.featured)}
          {flag("sponsored", "Sponsored: this placement is paid. It will be labelled on the website.", p?.sponsored)}
          {flag("published", "Published on the website", p?.published)}
        </div>
        <p className="mt-2 text-sm text-muted">Only Verified or Active partners with a signed agreement are suggested for enquiries. “Verified” shows only when identity, references, capability, coverage and agreement checks are all ticked.</p>
        <WaterButton className="btn btn-primary mt-4">Save partner</WaterButton>
      </Panel>
    </ActionForm>
  );
}
