import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DATABASE_READY } from "@/lib/db";

export const metadata: Metadata = { title: "Partner portal", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function DesignerRoot({ children }: { children: React.ReactNode }) {
  if (!DATABASE_READY) notFound();
  // data-panel keeps these pages light, whatever theme was chosen on the website.
  return <div data-panel>{children}</div>;
}
