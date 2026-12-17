import { ActionForm } from "@/components/admin/ActionForm";
import { Field, Panel, Title } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { ROLES, type Role } from "@/lib/options";
import { createUser, updateUser } from "../../actions/settings";
import { WaterButton } from "@/components/ui/water-ripple-button";

export default async function Users() {
  await requireUser("users");
  const users = await query<{ id: number; name: string; email: string; role: Role; active: boolean; partner_id: number | null }>("SELECT id, name, email, role, active, partner_id FROM users ORDER BY id");
  const studios = await query<{ id: number; brand_name: string }>("SELECT id, brand_name FROM partners WHERE NOT archived ORDER BY brand_name");
  const studioField = (value: number | null) => (
    <Field label="Studio (partner logins only)">
      <select name="partnerId" defaultValue={value ?? ""} key={value} className="field">
        <option value="">None</option>
        {studios.map((s) => <option key={s.id} value={s.id}>{s.brand_name}</option>)}
      </select>
    </Field>
  );
  const roles = Object.entries(ROLES).map(([v, l]) => <option key={v} value={v}>{l}</option>);
  return (
    <>
      <Title>Users and roles</Title>
      <div className="grid max-w-4xl gap-3">
        {users.map((u) => (
          <Panel key={u.id}>
            <p className="mb-2"><strong>{u.name}</strong> {u.email}</p>
            <ActionForm action={updateUser} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={u.id} />
              <Field label="Role"><select name="role" defaultValue={u.role} key={u.role} className="field">{roles}</select></Field>
              {studioField(u.partner_id)}
              <Field label="Reset password (optional)"><input type="password" name="password" autoComplete="new-password" className="field" /></Field>
              <label className="flex min-h-12 items-center gap-2"><input type="checkbox" name="active" defaultChecked={u.active} className="h-4 w-4 accent-clay" />Active</label>
              <WaterButton className="btn btn-secondary btn-sm">Save</WaterButton>
            </ActionForm>
          </Panel>
        ))}
        <Panel title="Add a staff account">
          <ActionForm action={createUser} reset className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input name="name" className="field" required /></Field>
            <Field label="Email"><input name="email" type="email" className="field" required /></Field>
            <Field label="Role"><select name="role" defaultValue="lead_executive" className="field">{roles}</select></Field>
            {studioField(null)}
            <Field label="Starting password (10+ characters)"><input name="password" type="password" autoComplete="new-password" minLength={10} className="field" required /></Field>
            <div className="col-span-full"><WaterButton className="btn btn-primary btn-sm">Create account</WaterButton></div>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
