import type { Metadata, Viewport } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import { ThemeKeeper } from "@/components/ThemeToggle";
import { OPEN_GRAPH, SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/seo";
import "./globals.css";

// DM Sans for body text and menus: clean and friendly. Playfair Display for headings: an elegant serif that suits interiors.
const sans = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-sans-body", display: "swap" });
const serif = Playfair_Display({ subsets: ["latin", "latin-ext"], variable: "--font-serif-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s | Red Soil" },
  description: SITE_DESCRIPTION,
  openGraph: OPEN_GRAPH,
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
