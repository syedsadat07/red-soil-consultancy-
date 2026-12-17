"use client";
// Wraps every public page. It is remounted on each navigation, so the new page fades in,
// and its headings and cards slide up as they are scrolled into view.
import { useEffect, useRef } from "react";

const REVEAL = "h2, .card, details, dl.grid > div";

export default function Template({ children }: { children: React.ReactNode }) {
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Nothing is hidden in advance, so the page reads normally even if this never runs.
    // What is already on screen stays put; only what is still below it animates.
    const watcher = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        watcher.unobserve(target);
        // Neighbours in a row arrive one after another.
        const item = target.closest("li") ?? target;
        const place = item.parentElement ? [...item.parentElement.children].indexOf(item) : 0;
        target.animate(
          [{ opacity: 0, transform: "translateY(32px)" }, { opacity: 1, transform: "none" }],
          { duration: 550, delay: Math.min(place, 4) * 80, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" },
        );
      }
    });
    for (const el of page.current!.querySelectorAll(REVEAL)) {
      if (el.parentElement?.closest(REVEAL)) continue;
      if (el.getBoundingClientRect().top > window.innerHeight) watcher.observe(el);
    }
    return () => watcher.disconnect();
  }, []);

  return <div ref={page} className="site-motion page-enter">{children}</div>;
}
