"use client";
// The navbar for phones and tablets: a liquid bar that floats at the bottom of the screen.
// Desktops get the same bar inside the header.
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { currentPage, PAGES } from "./nav-items";
import { useTheme } from "./ThemeToggle";
import { LiquidNavbar } from "./ui/liquid-glass-navbar";

export function NavDock() {
  const pathname = usePathname();
  const [tapped, setTapped] = useState<number | null>(null);
  useEffect(() => setTapped(null), [pathname]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] xl:hidden">
      <LiquidNavbar
        variant="dock"
        tone={useTheme()}
        label="Pages"
        compact={false}
        active={tapped ?? currentPage(pathname)}
        onChange={(i) => setTapped(i)}
        calm
        items={PAGES.map(({ short, href, icon, fx, wideOnly }) => ({ label: short, href, icon, fx, wideOnly }))}
        className="pointer-events-auto"
        // Mostly solid, so it reads over photos, white pages and the dark footer alike.
        style={{ "--n-tint": "var(--dock-tint)" } as React.CSSProperties}
      />
    </div>
  );
}
