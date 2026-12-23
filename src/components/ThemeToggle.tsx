"use client";
// The light and dark switch. The theme lives in data-theme on <html> and is remembered in this browser.
// src/app/layout.tsx sets it before the first paint; the colours are in src/app/globals.css.
import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";

type Theme = "light" | "dark";
const KEY = "theme";
const BAR = { light: "#f9f8f5", dark: "#14100d" }; // the browser's own bar on phones

function saved(): Theme {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return current(); // storage is blocked: keep what is on screen
  }
}

const current = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function apply(theme: Theme) {
  const html = document.documentElement;
  if (current() === theme) return;
  html.dataset.themeSwitching = "";
  html.dataset.theme = theme;
  void getComputedStyle(document.body).color; // take the new colours now, while transitions are off
  setTimeout(() => delete html.dataset.themeSwitching, 1);
}

function subscribe(changed: () => void) {
  const watcher = new MutationObserver(changed);
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => watcher.disconnect();
}

export const useTheme = () => useSyncExternalStore(subscribe, current, (): Theme => "light");

/** Sits once in the root layout: keeps the page, other open tabs and the browser bar on the same theme. */
export function ThemeKeeper() {
  const theme = useTheme();
  // In development React resets <html> once after loading, which would lose the saved theme.
  useLayoutEffect(() => apply(saved()), []);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) apply(saved()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR[theme]);
  }, [theme]);
  return null;
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useTheme();
  const flip = () => {
    const next = current() === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, next); } catch { /* storage is blocked: the choice lasts for this visit */ }
    apply(next);
  };
  return (
    <button type="button" role="switch" aria-checked={theme === "dark"} aria-label="Dark theme" onClick={flip} className={`theme-toggle ${className}`}>
      <span aria-hidden="true" className="theme-toggle__knob" />
      <span aria-hidden="true" className="theme-toggle__icon theme-toggle__icon--sun">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>
      </span>
      <span aria-hidden="true" className="theme-toggle__icon theme-toggle__icon--moon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" /></svg>
      </span>
    </button>
  );
}
