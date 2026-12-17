import { ActionForm } from "@/components/admin/ActionForm";
import { Field, Panel, Title } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { ROLES } from "@/lib/options";
import { changePassword } from "../../actions/auth";
import { WaterButton } from "@/components/ui/water-ripple-button";

export default async function Account() {
  const user = await requireUser();
  return (
    <>
      <Title>My account</Title>
      <Panel className="max-w-md">
        <p>{user.name}, {user.email}<br /><span className="text-muted">{ROLES[user.role]}</span></p>
        <ActionForm action={changePassword} reset className="mt-4 grid gap-3">
          <Field label="Current password"><input type="password" name="current" autoComplete="current-password" className="field" required /></Field>
          <Field label="New password (10+ characters)"><input type="password" name="next" autoComplete="new-password" minLength={10} className="field" required /></Field>
          <WaterButton className="btn btn-primary">Change password</WaterButton>
        </ActionForm>
      </Panel>
    </>
  );
}
