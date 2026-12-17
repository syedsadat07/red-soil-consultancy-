import { ActionForm } from "@/components/admin/ActionForm";
import { Checks, Field, Panel, Title } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { getSettings, type Settings } from "@/lib/settings";
import { updateSettings } from "../../actions/settings";
import { WaterButton } from "@/components/ui/water-ripple-button";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((label, i) => ({ id: String(i), label }));

export default async function SettingsPage() {
  await requireUser("settings");
  const s = await getSettings();
  const input = (name: keyof Settings, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label}><input name={name} defaultValue={String(s[name])} className="field" {...extra} /></Field>
  );
  return (
    <>
      <Title>Settings</Title>
      <ActionForm action={updateSettings} className="grid max-w-4xl gap-4">
        <Panel title="Business details">
          <p className="mb-3 text-sm text-muted">Anything left empty is simply not shown on the website.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {input("businessName", "Business or registered name")}
            {input("phone", "Phone number")}
            {input("whatsapp", "WhatsApp number with country code", { placeholder: "+91 …" })}
            {input("email", "Public email", { type: "email" })}
            <Field label="Office address" wide><textarea name="address" defaultValue={s.address} rows={2} className="field" /></Field>
            {input("instagram", "Instagram (https://)", { type: "url" })}
            {input("facebook", "Facebook (https://)", { type: "url" })}
            {input("linkedin", "LinkedIn (https://)", { type: "url" })}
            {input("serviceAreas", "Confirmed service areas", { placeholder: "Whitefield, Sarjapur Road, Marathahalli" })}
            {input("responseTime", "Response time promise", { placeholder: "e.g. within one working day" })}
          </div>
        </Panel>
        <Panel title="Consultation booking">
          <label className="flex gap-2"><input type="checkbox" name="slotBooking" defaultChecked={s.slotBooking} className="mt-1 h-4 w-4 accent-clay" />Let customers pick an exact time. When off, they give a preferred date and part of the day.</label>
          <fieldset className="mt-3"><legend className="label">Working days</legend><Checks name="workingDays" options={DAYS} selected={s.workingDays.map(String)} /></fieldset>
          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            {input("dayStart", "Opens", { type: "time" })}
            {input("dayEnd", "Closes", { type: "time" })}
            {input("slotMinutes", "Minutes per appointment", { type: "number", min: 15, max: 240 })}
            {input("slotCapacity", "Bookings per time", { type: "number", min: 1, max: 20 })}
          </div>
          <div className="mt-3"><Field label="Blocked dates (YYYY-MM-DD, separated by commas)"><textarea name="blockedDates" defaultValue={s.blockedDates} rows={2} className="field" /></Field></div>
        </Panel>
        <Panel title="Notifications, analytics and legal">
          <div className="grid gap-3 sm:grid-cols-2">
            {input("notifyEmail", "Email for new-lead alerts", { type: "email" })}
            {input("ga4Id", "Google Analytics 4 ID", { placeholder: "G-XXXXXXXXXX" })}
            <Field label="Commercial relationship disclosure" wide><textarea name="disclosure" defaultValue={s.disclosure} rows={3} className="field" required /></Field>
            <label className="col-span-full flex gap-2"><input type="checkbox" name="legalReviewed" defaultChecked={s.legalReviewed} className="mt-1 h-4 w-4 accent-clay" />The Privacy Policy, Terms and consent wording have passed legal review. This removes the draft notice.</label>
          </div>
          <p className="mt-3 text-sm text-muted">Email sending needs the SMTP settings on the server. It is currently {process.env.SMTP_HOST ? "set up" : "not set up, so messages are logged but not sent"}.</p>
        </Panel>
        <div><WaterButton className="btn btn-primary">Save settings</WaterButton></div>
      </ActionForm>
    </>
  );
}
