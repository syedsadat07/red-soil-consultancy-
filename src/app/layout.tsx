import type { Metadata, Viewport } from "next";
import { Inter, Libre_Baskerville } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });
// A classic serif, used only for the home page title.
const baskerville = Libre_Baskerville({ weight: "400", subsets: ["latin"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Red Soil | Home Interiors, Renovation & Real Estate in Bengaluru", template: "%s | Red Soil" },
  description: "Tell Red Soil what you need and we help you connect with suitable, verified partners for home interiors, renovation and real estate. No consultancy fee.",
  openGraph: { type: "website", siteName: "Red Soil", locale: "en_IN" },
};

export const viewport: Viewport = { themeColor: "#f5f5f7" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${baskerville.variable}`}>
      <body>{children}</body>
    </html>
  );
}
