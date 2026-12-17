import Image from "next/image";
import Link from "next/link";
import { logout } from "@/app/admin/actions/auth";
import { requireDesigner } from "@/lib/auth";
import { one } from "@/lib/db";
import logo from "../../../../public/brand/redsoil-logo.png";

export default async function Portal({ children }: { children: React.ReactNode }) {
  const user = await requireDesigner();
  const studio = await one<{ brand_name: string; slug: string; published: boolean }>("SELECT brand_name, slug, published FROM partners WHERE id=$1", [user.partner_id]);
  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-line bg-card">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-4">
            <Image src={logo} alt="Red Soil" className="h-10 w-auto" />
            <div><p className="font-display font-semibold tracking-tight text-lg leading-tight">{studio?.brand_name}</p><p className="text-sm text-muted">Partner portal · {user.name}</p></div>
          </div>
          <nav aria-label="Portal" className="flex flex-wrap items-center gap-2">
            <Link href="/designer" className="btn btn-secondary btn-sm">Briefs</Link>
            {studio?.published && <Link href={`/partners/${studio.slug}`} className="btn btn-secondary btn-sm">Public profile</Link>}
            <Link href="/designer/account" className="btn btn-secondary btn-sm">Password</Link>
            <form action={logout}><button className="btn btn-primary btn-sm">Sign out</button></form>
          </nav>
        </div>
      </header>
      <main className="wrap py-8">{children}</main>
    </div>
  );
}
