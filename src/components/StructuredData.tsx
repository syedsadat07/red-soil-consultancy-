// Facts about the business and its pages in the format search engines read (schema.org JSON-LD).
// Only confirmed details go in: phone, address and social pages appear once they are saved in Admin → Settings.
import type { Settings } from "@/lib/settings";
import { SITE_URL } from "@/lib/seo";
import type { Faq } from "./Sections";

const ORGANIZATION = { "@id": `${SITE_URL}/#organization` };
const AREA = { "@type": "City", name: "Bengaluru", alternateName: "Bangalore" };

function JsonLd({ data }: { data: object }) {
  // "<" is escaped so that saved text can never close the script tag.
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function BusinessData({ settings: s }: { settings: Settings }) {
  const social = [s.instagram, s.facebook, s.linkedin].filter((url) => url.startsWith("https://"));
  return (
    <JsonLd
      data={{
        "@graph": [
          {
            "@type": "Organization",
            ...ORGANIZATION,
            name: s.businessName,
            alternateName: "Red Soil Consultancy",
            url: SITE_URL,
            logo: `${SITE_URL}/brand/icon-512.png`,
            description: "A consultancy that connects people in Bengaluru with providers for home interiors, renovation and real estate.",
            areaServed: AREA,
            ...(s.phone && { telephone: s.phone }),
            ...(s.email && { email: s.email }),
            ...(s.address && { address: s.address }),
            ...(social.length && { sameAs: social }),
          },
          { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "Red Soil", alternateName: "Red Soil Consultancy", url: SITE_URL, inLanguage: "en-IN", publisher: ORGANIZATION },
        ],
      }}
    />
  );
}

/** Where the page sits in the site: Home, then each step down to this page. */
export function Breadcrumbs({ trail }: { trail: [name: string, path: string][] }) {
  return (
    <JsonLd
      data={{
        "@type": "BreadcrumbList",
        itemListElement: [["Home", ""] as const, ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${path}` })),
      }}
    />
  );
}

export function ServiceData({ name, description, path }: { name: string; description: string; path: string }) {
  return <JsonLd data={{ "@type": "Service", name, serviceType: name, description, url: `${SITE_URL}${path}`, areaServed: AREA, provider: ORGANIZATION }} />;
}

export function FaqData({ items }: { items: Faq[] }) {
  return <JsonLd data={{ "@type": "FAQPage", mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />;
}
