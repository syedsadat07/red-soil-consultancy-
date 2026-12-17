"use client";
// Remembers where the visitor first came from, and reports CTA clicks to
// Google Analytics when an ID is configured.
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";

const KEY = "rs_attribution";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"];

type Gtag = (...args: unknown[]) => void;
export function track(event: string, data: Record<string, unknown> = {}) {
  (window as unknown as { gtag?: Gtag }).gtag?.("event", event, data);
}

export function readAttribution(): { utm: Record<string, string>; landingPage: string; referrer: string } {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "") ;
  } catch {
    return { utm: {}, landingPage: "", referrer: "" };
  }
}

/** Project pages carry a private link in their address: nothing is tracked there. */
const isPrivate = () => location.pathname.startsWith("/my/");

export function Attribution({ gaId }: { gaId: string }) {
  const pathname = usePathname();
  useEffect(() => {
    if (isPrivate()) return;
    const params = new URLSearchParams(location.search);
    const utm: Record<string, string> = {};
    for (const k of UTM_KEYS) {
      const v = params.get(k);
      if (v) utm[k] = v.slice(0, 200);
    }
    // A new campaign link replaces what we had; otherwise keep the first touch.
    if (Object.keys(utm).length || !sessionStorage.getItem(KEY)) {
      const external = document.referrer && new URL(document.referrer).host !== location.host;
      sessionStorage.setItem(KEY, JSON.stringify({ utm, landingPage: location.pathname.slice(0, 300), referrer: external ? document.referrer.slice(0, 300) : "" }));
    }
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest?.("[data-cta]");
      if (el && !isPrivate()) track("cta_click", { cta: el.getAttribute("data-cta"), page: location.pathname });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Analytics already running from another page is switched off on project pages.
  useEffect(() => {
    (window as unknown as Record<string, boolean>)[`ga-disable-${gaId}`] = pathname.startsWith("/my/");
  }, [pathname, gaId]);

  if (!/^G-[A-Z0-9]+$/.test(gaId) || pathname.startsWith("/my/")) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${gaId}');`}
      </Script>
    </>
  );
}
