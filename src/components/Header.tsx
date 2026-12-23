"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import logoLight from "../../public/brand/redsoil-logo-light.png";
import logo from "../../public/brand/redsoil-logo.png";
import { currentPage, PAGES } from "./nav-items";
import { ThemeToggle, useTheme } from "./ThemeToggle";
import { LiquidNavbar } from "./ui/liquid-glass-navbar";

export function Header({ phone, whatsapp }: { phone: string; whatsapp: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const theme = useTheme();
  const [tapped, setTapped] = useState<number | null>(null);
  useEffect(() => {
    setOpen(false);
    setTapped(null);
  }, [pathname]);

  const contact = whatsapp
    ? { href: `https://wa.me/${whatsapp.replace(/\D/g, "")}`, label: "WhatsApp us" }
    : phone
      ? { href: `tel:${phone.replace(/[^\d+]/g, "")}`, label: phone }
      : null;

  const links = PAGES.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      aria-current={pathname === href ? "page" : undefined}
      className={`nav-link whitespace-nowrap py-2 font-medium aria-[current=page]:underline aria-[current=page]:underline-offset-8 hover:text-clay aria-[current=page]:text-clay`}
    >
      {label}
    </Link>
  ));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-card xl:relative">
      <div className="wrap flex h-[4.75rem] items-center justify-between gap-4">
        <Link href="/" className="shrink-0" aria-label="Red Soil home">
          <Image src={logo} alt="Red Soil" className="h-12 w-auto dark:hidden md:h-16" priority />
          <Image src={logoLight} alt="Red Soil" className="hidden h-12 w-auto dark:block md:h-16" />
        </Link>
        <div className="hidden xl:block">
          <LiquidNavbar tone={theme} compact={false} active={tapped ?? currentPage(pathname)} onChange={(i) => setTapped(i)} items={PAGES.map(({ href, label, icon, fx }) => ({ href, label, icon, fx }))} />
        </div>
        <div className="flex items-center gap-3">
          {/* Beside the menu button on phones; in the far right corner of the bar on desktops. */}
          <ThemeToggle className="xl:absolute xl:right-6 xl:top-1/2 xl:-translate-y-1/2" />
          {contact && <a href={contact.href} className="link hidden whitespace-nowrap 2xl:inline">{contact.label}</a>}
          <button type="button" className={`menu-toggle xl:hidden ${open ? "is-open" : ""}`} aria-label={open ? "Close" : "Menu"} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>
            <span />
          </button>
        </div>
      </div>
      <nav id="mobile-nav" aria-label="Main" inert={!open} className={`menu-panel absolute inset-x-0 top-full max-h-[70vh] overflow-y-auto border-y border-line bg-paper py-3 text-ink xl:hidden ${open ? "is-open" : ""}`}>
        <div className="wrap flex flex-col">
          {links}
          <Link href="/contact" className="py-2 font-medium">Contact</Link>
          {contact && <a href={contact.href} className="link py-2">{contact.label}</a>}
        </div>
      </nav>
    </header>
  );
}
