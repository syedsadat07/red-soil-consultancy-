// The site's main pages: used by the header, the menu and the bar on phones and tablets.
import { nimbusIcon as icon, type NimbusFx } from "./ui/liquid-glass-navbar";

export type SitePage = {
  href: string;
  label: string;
  /** shorter name for the bar on small screens */
  short: string;
  icon: React.ReactNode;
  fx: NimbusFx;
  /** left out of the bar on phones; still in the menu */
  wideOnly?: boolean;
};

// Paths with the class "nv-door" light up when their icon plays "glow".
export const PAGES: SitePage[] = [
  { href: "/", label: "Home", short: "Home", fx: "glow", icon: icon(<><path d="M3.5 11.2 12 4l8.5 7.2" /><path d="M6 9.6V20h12V9.6" /><path className="nv-door" d="M10 20v-5h4v5Z" /></>) },
  { href: "/home-interiors", label: "Home Interiors", short: "Interiors", fx: "drop", icon: icon(<><path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" /><path d="M3 12a2 2 0 0 1 2 2v1h14v-1a2 2 0 1 1 2 2v2H3v-2a2 2 0 0 1 0-4Z" /><path d="M6 18v2M18 18v2" /></>) },
  { href: "/home-renovation", label: "Renovation", short: "Renovation", fx: "wave", icon: icon(<><rect x="4" y="3.5" width="14" height="6" rx="1.5" /><path d="M18 6.5h2.5v5.5H12v3" /><rect x="10.5" y="15" width="3" height="5.5" rx="1" /></>) },
  { href: "/real-estate", label: "Real Estate", short: "Real Estate", fx: "glow", icon: icon(<><path d="M4 20V5.5L13 3v17" /><path d="M13 9h7v11" /><path d="M2.5 20h19M7 8h3M7 11.5h3M16 12.5h1M16 16h1" /><path className="nv-door" d="M7 20v-4h3v4Z" /></>) },
  { href: "/partners", label: "Our Partners", short: "Partners", fx: "pop", icon: icon(<><circle cx="9" cy="8.5" r="3.3" /><path d="M2.8 19.5c1-3 3.3-4.5 6.2-4.5s5.2 1.5 6.2 4.5" /><path d="M16 5.6a3.3 3.3 0 0 1 0 5.8M17.5 15.4c1.9.7 3.1 2 3.7 4.1" /></>) },
  { href: "/how-it-works", label: "How It Works", short: "How It Works", fx: "plane", wideOnly: true, icon: icon(<path d="M21 12.2 3.6 5.4l2.7 6.8-2.7 6.4L21 12.2Zm-14.7 0H13" />) },
  { href: "/about", label: "About Us", short: "About", fx: "spin", wideOnly: true, icon: icon(<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.8v.1" /></>) },
];

/** Which page is showing, or -1 when it is none of these. */
export const currentPage = (path: string) =>
  PAGES.findIndex(({ href }) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`)));
