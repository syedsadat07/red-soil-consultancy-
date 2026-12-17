import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/admin/actions/auth";
import { ActionForm } from "@/components/admin/ActionForm";
import { currentUser, homeFor } from "@/lib/auth";
import logo from "../../../../public/brand/redsoil-logo.png";
import { WaterButton } from "@/components/ui/water-ripple-button";

export default async function DesignerLogin() {
  const user = await currentUser();
  if (user) redirect(homeFor(user));
  return (
    <main className="grid min-h-screen place-items-center bg-ivory p-5">
      <div className="card w-full max-w-sm p-7">
        <Image src={logo} alt="Red Soil" className="mx-auto h-16 w-auto" />
        <h1 className="mt-5 text-center text-2xl">Partner studio sign in</h1>
        <p className="mt-2 text-center text-sm text-muted">For studios Red Soil has approved. New studio? <Link href="/for-designers" className="link">Apply here</Link>.</p>
        <ActionForm action={login} className="mt-5 grid gap-4">
          <label><span className="label">Email</span><input name="email" type="email" autoComplete="username" required className="field" /></label>
          <label><span className="label">Password</span><input name="password" type="password" autoComplete="current-password" required className="field" /></label>
          <WaterButton className="btn btn-primary">Sign in</WaterButton>
        </ActionForm>
      </div>
    </main>
  );
}
