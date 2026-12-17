import Image from "next/image";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { currentUser, homeFor } from "@/lib/auth";
import { one } from "@/lib/db";
import logo from "../../../../public/brand/redsoil-logo.png";
import { login } from "../actions/auth";
import { WaterButton } from "@/components/ui/water-ripple-button";

export default async function Login() {
  const signedIn = await currentUser();
  if (signedIn) redirect(homeFor(signedIn));
  const hasUsers = await one("SELECT 1 FROM users LIMIT 1");
  return (
    <main className="grid min-h-screen place-items-center bg-ivory p-5">
      <div className="card w-full max-w-sm p-7">
        <Image src={logo} alt="Red Soil" className="mx-auto h-16 w-auto" />
        <h1 className="mt-5 text-center text-2xl">Staff sign in</h1>
        {!hasUsers && (
          <p className="mt-4 rounded-lg border border-line bg-ivory p-3 text-sm">
            No staff account exists yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters) in the environment, then restart.
          </p>
        )}
        <ActionForm action={login} className="mt-5 grid gap-4">
          <label><span className="label">Email</span><input name="email" type="email" autoComplete="username" required className="field" /></label>
          <label><span className="label">Password</span><input name="password" type="password" autoComplete="current-password" required className="field" /></label>
          <WaterButton className="btn btn-primary">Sign in</WaterButton>
        </ActionForm>
      </div>
    </main>
  );
}
