import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { PageHead } from "@/components/Sections";
import { Breadcrumbs } from "@/components/StructuredData";
import { PARTNER_SERVICES, SPECIALITIES } from "@/lib/options";
import { pageMeta } from "@/lib/seo";
import { applyAsStudio } from "./actions";
import { WaterButton } from "@/components/ui/water-ripple-button";

const PAGE = {
  title: "For Interior Design Studios in Bengaluru",
  description: "List your studio with Red Soil and receive structured briefs from Bengaluru homeowners that fit your services, locality and budget range.",
  path: "/for-designers",
};
export const metadata: Metadata = pageMeta(PAGE);

const STEPS = [
  ["Apply", "Tell us about your studio, services and the areas you cover."],
  ["Get verified", "We check business details and references, agree terms and collect approved portfolio photos."],
  ["Receive briefs", "Each brief arrives in one standard format, matched on locality, services and budget."],
  ["Send itemised proposals", "Quote line by line in the partner portal. The customer compares studios side by side."],
  ["Meet your shortlist", "Customers share their contact details or ask to meet when they're ready."],
];

export default function ForDesigners() {
  return (
    <>
      <Breadcrumbs trail={[["For Design Studios", PAGE.path]]} />
      <PageHead title="Briefs that fit your studio" intro="Red Soil sends homeowners' project briefs only to studios whose services, locality and budget range match.">
        <WaterButton href="#apply" className="btn btn-primary">Apply to list your studio</WaterButton>
        <WaterButton href="/designer/login" className="btn btn-secondary">Partner login</WaterButton>
      </PageHead>
      <section className="wrap section">
        <h2 className="h2">How it works for studios</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-5">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="border-t-2 border-ink pt-4">
              <p className="font-semibold text-clay">Step {i + 1}</p>
              <h3 className="h3 mt-1">{t}</h3>
              <p className="mt-2 text-muted">{d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-2xl text-muted">Commercial terms, such as any referral commission or listing fee, are agreed in writing before your studio receives briefs. Paid placement is always labelled on the site.</p>
      </section>
      <section id="apply" className="bg-ivory">
        <div className="wrap section">
          <h2 className="h2">Apply to list your studio</h2>
          <ActionForm action={applyAsStudio} reset className="card mt-6 grid max-w-3xl gap-4 p-6 sm:grid-cols-2">
            <label><span className="label">Studio name</span><input name="studio" className="field" required maxLength={80} /></label>
            <label><span className="label">Your name</span><input name="owner" className="field" required maxLength={80} autoComplete="name" /></label>
            <label><span className="label">Mobile</span><input name="mobile" type="tel" className="field" required autoComplete="tel" /></label>
            <label><span className="label">Email</span><input name="email" type="email" className="field" required autoComplete="email" /></label>
            <label><span className="label">Base city</span><input name="city" className="field" defaultValue="Bengaluru" required /></label>
            <label><span className="label">Localities you cover (comma separated)</span><input name="areas" className="field" placeholder="Whitefield, HSR Layout" /></label>
            <label><span className="label">Years in business</span><input name="years" inputMode="numeric" className="field" maxLength={3} /></label>
            <label><span className="label">Smallest project you take (₹)</span><input name="minimum" inputMode="numeric" className="field" /></label>
            <label className="sm:col-span-2"><span className="label">Website or portfolio link (https://)</span><input name="website" type="url" className="field" /></label>
            <fieldset className="sm:col-span-2"><legend className="label">Services</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2">{PARTNER_SERVICES.map((s) => <label key={s} className="flex items-center gap-2"><input type="checkbox" name="services" value={s} className="h-4 w-4 accent-clay" />{s}</label>)}</div>
            </fieldset>
            <fieldset className="sm:col-span-2"><legend className="label">Styles</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2">{SPECIALITIES.map((s) => <label key={s} className="flex items-center gap-2"><input type="checkbox" name="styles" value={s} className="h-4 w-4 accent-clay" />{s}</label>)}</div>
            </fieldset>
            <label className="sm:col-span-2"><span className="label">About your studio</span><textarea name="about" rows={4} maxLength={1500} className="field" /></label>
            <div aria-hidden="true" className="absolute -left-[9999px]"><label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label></div>
            <label className="flex gap-2 sm:col-span-2"><input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-clay" />Red Soil may contact me about this application. I have read the <Link href="/privacy" className="link">Privacy Policy</Link>.</label>
            <div className="sm:col-span-2"><WaterButton className="btn btn-primary">Send application</WaterButton></div>
          </ActionForm>
        </div>
      </section>
    </>
  );
}
