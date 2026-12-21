import { ActionForm } from "@/components/admin/ActionForm";
import { Field, Panel, Title } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { ALL_BUDGETS, ALL_PROPERTY_TYPES } from "@/lib/booking";
import { LEAD_SOURCES, OFFERED_SERVICES } from "@/lib/options";
import { createLead } from "../../../actions/leads";
import { WaterButton } from "@/components/ui/water-ripple-button";

export default async function NewLead() {
  await requireUser("leads");
  return (
    <>
      <Title>Add a lead</Title>
      <Panel className="max-w-3xl">
        <p className="mb-4 text-muted">For enquiries that arrive by phone, WhatsApp, social ads, email, referrals or events.</p>
        <ActionForm action={createLead} className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer name"><input name="name" className="field" required /></Field>
          <Field label="Mobile number"><input name="mobile" type="tel" className="field" required /></Field>
          <Field label="Email (optional)"><input name="email" type="email" className="field" /></Field>
          <Field label="Service"><select name="service" className="field" required><option value="">Choose</option>{OFFERED_SERVICES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
          <Field label="Source"><select name="source" className="field" required><option value="">Choose</option>{LEAD_SOURCES.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Campaign (optional)"><input name="campaign" className="field" /></Field>
          <Field label="Property type"><select name="propertyType" className="field"><option value="">Not known</option>{ALL_PROPERTY_TYPES.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Budget"><select name="budget" className="field"><option value="">Not known</option>{ALL_BUDGETS.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Area or locality"><input name="locality" className="field" /></Field>
          <Field label="City"><input name="city" defaultValue="Bengaluru" className="field" /></Field>
          <Field label="PIN code"><input name="pin" inputMode="numeric" className="field" /></Field>
          <Field label="Requirement" wide><textarea name="message" rows={3} className="field" /></Field>
          <Field label="How did they agree to be contacted?" wide><input name="consentHow" className="field" placeholder="e.g. asked for a callback on WhatsApp" required /></Field>
          <label className="col-span-full flex gap-2"><input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-clay" />The customer agreed that Red Soil may contact them.</label>
          <label className="col-span-full flex gap-2"><input type="checkbox" name="allowDuplicate" className="mt-1 h-4 w-4 accent-clay" />Create anyway if this number already has an open lead.</label>
          <div className="col-span-full"><WaterButton className="btn btn-primary">Create lead</WaterButton></div>
        </ActionForm>
      </Panel>
    </>
  );
}
