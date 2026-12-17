import { changePassword } from "@/app/admin/actions/auth";
import { ActionForm } from "@/components/admin/ActionForm";
import { requireDesigner } from "@/lib/auth";
import { WaterButton } from "@/components/ui/water-ripple-button";

export default async function DesignerAccount() {
  const user = await requireDesigner();
  return (
    <div className="card max-w-md p-6">
      <h1 className="text-2xl">Change password</h1>
      <p className="mt-1 text-muted">{user.email}</p>
      <ActionForm action={changePassword} reset className="mt-4 grid gap-3">
        <label><span className="label">Current password</span><input type="password" name="current" autoComplete="current-password" className="field" required /></label>
        <label><span className="label">New password (10+ characters)</span><input type="password" name="next" autoComplete="new-password" minLength={10} className="field" required /></label>
        <WaterButton className="btn btn-primary">Change password</WaterButton>
      </ActionForm>
    </div>
  );
}
