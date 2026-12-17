"use client";
// The navbar for phones and tablets: a liquid bar that floats at the bottom of the screen.
// Desktops get the same bar inside the header.
import { usePathname } from "next/navigation";
import { currentPage, PAGES } from "./nav-items";
import { LiquidNavbar } from "./ui/liquid-glass-navbar";

export function NavDock() {
  const pathname = usePathname();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] xl:hidden">
      <LiquidNavbar
        variant="dock"
        label="Pages"
        compact={false}
        active={currentPage(pathname)}
        items={PAGES.map(({ short, href, icon, fx, wideOnly }) => ({ label: short, href, icon, fx, wideOnly }))}
        className="pointer-events-auto"
        // Mostly solid, so it reads over photos, white pages and the dark footer alike.
        style={{ "--n-tint": "rgba(255,255,255,.86)" } as React.CSSProperties}
      />
    </div>
  );
}
