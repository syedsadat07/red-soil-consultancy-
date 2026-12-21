import Link from "next/link";
import { AppointmentForm, type Appointment } from "@/components/admin/AppointmentForm";
import { Badge, Title } from "@/components/admin/ui";
import { leadScope, staff } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { day } from "@/lib/format";
import { APPOINTMENT_STATUSES, OFFERED_SERVICES, serviceLabel } from "@/lib/options";
import { todayIST } from "@/lib/slots";
import { WaterButton } from "@/components/ui/water-ripple-button";

type Row = Appointment & { name: string; ref: string; service: string; mobile: string; assigned_name: string | null };
type Search = Promise<Record<string, string | undefined>>;

export default async function Appointments({ searchParams }: { searchParams: Search }) {
  const user = await requireUser("appointments");
  const q = await searchParams;
  const scope = leadScope(user, 1);
  const where = [scope.sql];
  const params = [...scope.params];
  const add = (sql: (p: string) => string, v: unknown) => { params.push(v); where.push(sql(`$${params.length}`)); };

  const view = q.view === "all" ? "all" : "upcoming";
  if (q.date) add((p) => `a.date = ${p}`, q.date);
  else if (view === "upcoming" && !q.status) add((p) => `(a.date >= ${p} OR a.status = 'Requested') AND a.status NOT IN ('Completed','Cancelled','No Show')`, todayIST());
  if (q.status) add((p) => `a.status = ${p}`, q.status);
  if (q.service) add((p) => `l.service = ${p}`, q.service);
  if (q.assigned && /^\d{1,9}$/.test(q.assigned)) add((p) => `a.assigned_id = ${p}`, Number(q.assigned));

  const [rows, people] = await Promise.all([
    query<Row>(
      `SELECT a.*, l.name, l.ref, l.service, l.mobile, u.name AS assigned_name FROM appointments a
       JOIN leads l ON l.id=a.lead_id LEFT JOIN users u ON u.id=a.assigned_id
       WHERE ${where.join(" AND ")} ORDER BY a.date ${view === "all" ? "DESC" : "ASC"}, a.time LIMIT 200`, params),
    staff(),
  ]);
  const dates = [...new Set(rows.map((r) => r.date))];

  return (
    <>
      <Title>Appointments</Title>
      <form className="card mb-4 grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
        <label><span className="label text-sm">Show</span><select name="view" defaultValue={view} className="field"><option value="upcoming">Upcoming</option><option value="all">All, newest first</option></select></label>
        <label><span className="label text-sm">Date</span><input type="date" name="date" defaultValue={q.date} className="field" /></label>
        <label><span className="label text-sm">Status</span><select name="status" defaultValue={q.status ?? ""} className="field"><option value="">Any</option>{APPOINTMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label><span className="label text-sm">Service</span><select name="service" defaultValue={q.service ?? ""} className="field"><option value="">Any</option>{OFFERED_SERVICES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label><span className="label text-sm">Team member</span><select name="assigned" defaultValue={q.assigned ?? ""} className="field"><option value="">Anyone</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <div className="flex items-end gap-3"><WaterButton className="btn btn-primary btn-sm">Filter</WaterButton><Link href="/admin/appointments" className="link pb-2">Clear</Link></div>
      </form>
      {!rows.length && <p className="card p-5 text-muted">No appointments here. Requests from the website appear as soon as they're sent.</p>}
      {dates.map((date) => (
        <section key={date} className="mb-5">
          <h2 className="mb-2 text-xl">{day(date)}</h2>
          <div className="grid gap-3">
            {rows.filter((r) => r.date === date).map((a) => (
              <div key={a.id} className="card p-4">
                <p className="mb-3 flex flex-wrap items-center gap-3">
                  <strong>{a.time || a.time_preference}</strong>
                  <Link href={`/admin/leads/${a.lead_id}`} className="link">{a.name} ({a.ref})</Link>
                  <span>{serviceLabel(a.service)}</span>
                  {a.mode && <span>{a.mode}</span>}
                  <span>{a.mobile}</span>
                  <Badge tone={a.status === "Requested" ? "warn" : a.status === "Cancelled" || a.status === "No Show" ? "bad" : "good"}>{a.status}</Badge>
                  <span className="text-muted">{a.assigned_name ?? "Unassigned"}</span>
                </p>
                <AppointmentForm a={a} people={people} canAssign={user.role === "super_admin"} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
