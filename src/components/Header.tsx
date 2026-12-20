"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import logo from "../../public/brand/redsoil-logo.png";
import logoLight from "../../public/brand/redsoil-logo-light.png";
import { currentPage, PAGES } from "./nav-items";
import { LiquidNavbar } from "./ui/liquid-glass-navbar";

export function Header({ phone, whatsapp }: { phone: string; whatsapp: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [tapped, setTapped] = useState<number | null>(null);
  useEffect(() => {
    setOpen(false);
    setTapped(null);
  }, [pathname]);

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    // On desktop the header stays at the top of the page and scrolls away, so only phones and tablets track the scroll.
    const check = () => setScrolled(window.scrollY > 8 && !window.matchMedia("(min-width: 80rem)").matches);
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);
  // Over the home page's photos the bar is clear with white lettering, until the page moves or the menu opens.
  const clear = pathname === "/" && !scrolled && !open;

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
      className={`nav-link whitespace-nowrap py-2 font-medium aria-[current=page]:underline aria-[current=page]:underline-offset-8 ${clear ? "" : "hover:text-clay aria-[current=page]:text-clay"}`}
    >
      {label}
    </Link>
  ));

  return (
    <header className={`sticky top-0 z-40 border-b xl:relative transition-colors duration-300 ${clear ? "border-transparent bg-transparent text-white" : "border-line bg-ivory/75 backdrop-blur-md"}`}>
      <div className="wrap flex h-[4.75rem] items-center justify-between gap-4">
        <Link href="/" className="shrink-0" aria-label="Red Soil home">
          {/* White lettering while the bar is clear over the videos, black once it turns light. */}
          <Image src={logoLight} alt="Red Soil" className={`h-13 w-auto ${clear ? "" : "hidden"}`} priority />
          <Image src={logo} alt="Red Soil" className={`h-13 w-auto ${clear ? "hidden" : ""}`} priority />
        </Link>
        {/* The liquid bar. Its light lettering suits the videos; dark lettering suits the light header. */}
        <div className="hidden xl:block">
          <LiquidNavbar tone={clear ? "dark" : "light"} compact={false} active={tapped ?? currentPage(pathname)} onChange={(i) => setTapped(i)} items={PAGES.map(({ href, label, icon, fx }) => ({ href, label, icon, fx }))} />
        </div>
        <div className="flex items-center gap-3">
          {contact && <a href={contact.href} className={`link hidden whitespace-nowrap 2xl:inline ${clear ? "text-white" : ""}`}>{contact.label}</a>}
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
