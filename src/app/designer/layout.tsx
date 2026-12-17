import type { Metadata } from "next";

export const metadata: Metadata = { title: "Partner portal", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function DesignerRoot({ children }: { children: React.ReactNode }) {
  return children;
}
