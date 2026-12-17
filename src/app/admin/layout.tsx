import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DATABASE_READY } from "@/lib/db";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  if (!DATABASE_READY) notFound();
  return children;
}
