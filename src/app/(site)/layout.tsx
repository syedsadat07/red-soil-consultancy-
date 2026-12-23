import { Attribution } from "@/components/Attribution";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { NavDock } from "@/components/NavDock";
import { BusinessData } from "@/components/StructuredData";
import { getSettings } from "@/lib/settings";

// Business details and partners are edited in the admin, so render per request.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <BusinessData settings={settings} />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ink focus:p-3 focus:text-paper">Skip to content</a>
      <Header phone={settings.phone} whatsapp={settings.whatsapp} />
      <main id="main">{children}</main>
      <Footer settings={settings} />
      <NavDock />
      <Attribution gaId={settings.ga4Id} />
    </>
  );
}
