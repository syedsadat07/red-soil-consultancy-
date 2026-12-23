import type { Metadata, Viewport } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import { ThemeKeeper } from "@/components/ThemeToggle";
import "./globals.css";

// DM Sans for body text and menus: clean and friendly. Playfair Display for headings: an elegant serif that suits interiors.
const sans = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-sans-body", display: "swap" });
const serif = Playfair_Display({ subsets: ["latin", "latin-ext"], variable: "--font-serif-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Red Soil | Home Interiors, Renovation & Real Estate in Bengaluru", template: "%s | Red Soil" },
  description: "Tell Red Soil what you need and we help you connect with suitable, verified partners for home interiors, renovation and real estate. No consultancy fee.",
  openGraph: { type: "website", siteName: "Red Soil", locale: "en_IN" },
};

export const viewport: Viewport = { themeColor: "#f9f8f5" };

// Runs before the first paint, so a visitor who chose the dark theme never sees a white flash.
const THEME_SCRIPT = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.setAttribute("data-theme","dark")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-theme="light" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ThemeKeeper />
        {children}
      </body>
    </html>
  );
}
