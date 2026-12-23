import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/Sections";
import { Breadcrumbs } from "@/components/StructuredData";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";
import { WaterButton } from "@/components/ui/water-ripple-button";

const PAGE = {
  title: "Contact Us",
  description: "Contact Red Soil about home interiors, renovation or buying property in Bengaluru. Send an enquiry and our team will call you back.",
  path: "/contact",
};
export const metadata: Metadata = pageMeta(PAGE);

export default async function Contact() {
  const s = await getSettings();
  const ways = [
    s.phone && { title: "Call us", text: s.phone, href: `tel:${s.phone.replace(/[^\d+]/g, "")}` },
    s.whatsapp && { title: "WhatsApp", text: s.whatsapp, href: `https://wa.me/${s.whatsapp.replace(/\D/g, "")}` },
    s.email && { title: "Email", text: s.email, href: `mailto:${s.email}` },
    s.instagram && { title: "Instagram", text: "Follow our work", href: s.instagram },
    s.facebook && { title: "Facebook", text: "Follow our work", href: s.facebook },
    s.linkedin && { title: "LinkedIn", text: "Company page", href: s.linkedin },
  ].filter(Boolean) as { title: string; text: string; href: string }[];

  return (
    <>
      <Breadcrumbs trail={[["Contact", PAGE.path]]} />
      <PageHead title="Contact Red Soil" intro="The quickest way to get useful help is to tell us about your requirement.">
        <WaterButton href="/free-consultation" className="btn btn-primary" data-cta="contact">Send an enquiry</WaterButton>
      </PageHead>
      <div className="wrap section">
        {ways.length > 0 && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ways.map((w) => (
              <li key={w.title} className="card p-6"><h2 className="h3">{w.title}</h2><a className="link break-words" href={w.href}>{w.text}</a></li>
            ))}
          </ul>
        )}
        {s.address && <div className="mt-8"><h2 className="h3">Office</h2><p className="whitespace-pre-line text-muted">{s.address}</p></div>}
        {!ways.length && !s.address && <p className="lead">Send an enquiry with your mobile number and our team will call you back.</p>}
      </div>
    </>
  );
}
