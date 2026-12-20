import Link from "next/link";
import { can, requireUser, type Permission } from "@/lib/auth";
import { ROLES } from "@/lib/options";
import { logout } from "../actions/auth";

const NAV: [string, string, Permission | null][] = [
  ["/admin", "Dashboard", null], ["/admin/leads", "All enquiries", "leads"],
  ["/admin/leads?service=home-interiors", "Home Interiors", "leads"], ["/admin/leads?service=home-renovation", "Home Renovation", "leads"],
  ["/admin/leads?service=buy-property", "Buy Property", "leads"], ["/admin/leads?service=sell-property", "Sell Property", "leads"],
  ["/admin/customers", "Customers", "leads"], ["/admin/appointments", "Consultations", "appointments"],
  ["/admin/partners", "Partners & matching", "partners"], ["/admin/reports", "Reports", "reports"], ["/admin/users", "Users", "users"],
  ["/admin/settings", "Settings", "settings"], ["/admin/audit", "Audit log", "audit"], ["/admin/account", "My account", null],
];

export default async function Panel({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen bg-ivory text-base lg:grid lg:grid-cols-[14rem_1fr]">
      <aside className="bg-ink text-ivory lg:min-h-screen">
        <div className="flex items-center justify-between gap-3 p-4 lg:block">
          <p className="font-display font-semibold tracking-tight text-xl">Red Soil admin</p>
          <p className="text-sm text-ivory/70">{user.name}<span className="hidden lg:block">{ROLES[user.role]}</span></p>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-2 pb-3 lg:flex-col">
          {NAV.filter(([, , p]) => !p || can(user, p)).map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded px-3 py-2 hover:bg-ivory/10">{label}</Link>
          ))}
          <form action={logout}><button className="cursor-pointer whitespace-nowrap rounded px-3 py-2 text-left hover:bg-ivory/10">Sign out</button></form>
          <Link href="/" className="whitespace-nowrap rounded px-3 py-2 text-sand hover:bg-ivory/10">View website</Link>
        </nav>
      </aside>
      <main className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
