import Image from "next/image";
import Link from "next/link";
import { OFFERED_SERVICES } from "@/lib/options";
import type { Settings } from "@/lib/settings";
import logoLight from "../../public/brand/redsoil-logo-light.png";
import logo from "../../public/brand/redsoil-logo.png";

const QUICK = [
  ["/how-it-works", "How It Works"], ["/about", "About Red Soil"],
  ["/for-designers", "For design studios"], ["/contact", "Contact"],
] as const;

export function Footer({ settings: s }: { settings: Settings }) {
  const social = [["Instagram", s.instagram], ["Facebook", s.facebook], ["LinkedIn", s.linkedin]].filter(([, url]) => url.startsWith("https://"));
  const contact = [
    s.phone && <a key="p" href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>Phone: {s.phone}</a>,
    s.whatsapp && <a key="w" href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`}>WhatsApp: {s.whatsapp}</a>,
    s.email && <a key="e" href={`mailto:${s.email}`}>{s.email}</a>,
    s.address && <span key="a" className="whitespace-pre-line">{s.address}</span>,
  ].filter(Boolean);
  const list = "mt-3 flex flex-col gap-2 text-muted [&_a:hover]:text-ink [&_a:hover]:underline";

  return (
    <footer className="border-t border-line bg-ivory pb-20 xl:pb-0">
      <div className="wrap section grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Image src={logo} alt="Red Soil" className="h-20 w-auto dark:hidden" />
          <Image src={logoLight} alt="Red Soil" className="hidden h-20 w-auto dark:block" />
          <p className="mt-4 max-w-xs text-muted">One point of contact for home interiors, renovation and real estate.</p>
        </div>
        <div>
          <h2 className="text-base">Services</h2>
          <ul className={list}>{OFFERED_SERVICES.map((x) => <li key={x.id}><Link href={x.href}>{x.label}</Link></li>)}</ul>
        </div>
        <div>
          <h2 className="text-base">Quick links</h2>
          <ul className={list}>{QUICK.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
        </div>
        <div>
          <h2 className="text-base">Talk to us</h2>
          <div className={list}>
            {contact.length ? contact : <Link href="/free-consultation">Send an enquiry and we'll call you back</Link>}
            {social.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>)}
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="wrap flex flex-col gap-3 py-6 text-sm text-muted">
          <p className="flex flex-wrap gap-x-6 gap-y-1">
            <span>© {new Date().getFullYear()} {s.businessName}. All rights reserved.</span>
            <Link href="/privacy" className="underline">Privacy Policy</Link>
            <Link href="/terms" className="underline">Terms &amp; Conditions</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
