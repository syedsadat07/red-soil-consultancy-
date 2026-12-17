"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function StickyCta() {
  if (usePathname() === "/free-consultation") return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper p-3 md:hidden">
      <Link href="/free-consultation" className="btn btn-primary w-full" data-cta="sticky-mobile">Get Free Consultation</Link>
    </div>
  );
}
