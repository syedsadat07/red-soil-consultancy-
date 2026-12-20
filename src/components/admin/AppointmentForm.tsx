import { updateAppointment } from "@/app/admin/actions/leads";
import { APPOINTMENT_STATUSES } from "@/lib/options";
import { ActionForm } from "./ActionForm";
import { Field } from "./ui";
import { WaterButton } from "@/components/ui/water-ripple-button";

export type Appointment = {
  id: number; lead_id: number; date: string; time: string; time_preference: string; status: string;
  assigned_id: number | null; notes: string; outcome: string; mode: string;
};

export function AppointmentForm({ a, people, canAssign }: { a: Appointment; people: { id: number; name: string }[]; canAssign: boolean }) {
  return (
    <ActionForm action={updateAppointment} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <input type="hidden" name="appointmentId" value={a.id} />
      {a.mode && <p className="col-span-full text-sm text-muted">Customer asked for: <strong className="text-ink">{a.mode}</strong></p>}
      <Field label="Date"><input type="date" name="date" defaultValue={a.date} className="field" required /></Field>
      <Field label={a.time_preference ? `Time (asked: ${a.time_preference})` : "Time"}><input type="time" name="time" defaultValue={a.time} className="field" /></Field>
      <Field label="Status"><select name="status" defaultValue={a.status} key={a.status} className="field">{APPOINTMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
      {canAssign && <Field label="Team member"><select name="assignedId" defaultValue={a.assigned_id ?? ""} key={a.assigned_id} className="field"><option value="">Unassigned</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>}
      <Field label="Internal notes"><input name="notes" defaultValue={a.notes} className="field" /></Field>
      <Field label="Outcome"><input name="outcome" defaultValue={a.outcome} className="field" /></Field>
      <div className="flex items-end"><WaterButton className="btn btn-secondary btn-sm">Save appointment</WaterButton></div>
    </ActionForm>
  );
}
