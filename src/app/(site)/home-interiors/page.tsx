import type { Metadata } from "next";
import Link from "next/link";
import { PartnerCard } from "@/components/PartnerCard";
import { Photo } from "@/components/Photos";
import { InteriorGallery } from "@/components/PhotoSections";
import { FinalCta, PageHead } from "@/components/Sections";
import { Breadcrumbs, ServiceData } from "@/components/StructuredData";
import { publicPartners } from "@/lib/partners";
import { pageMeta } from "@/lib/seo";
import { WaterButton } from "@/components/ui/water-ripple-button";

const PAGE = {
  title: "Home Interiors & Modular Kitchens in Bengaluru",
  description: "Find interior designers in Bengaluru for modular kitchens, wardrobes and full-home interiors. Share your needs once and compare, with no consultancy fee.",
  path: "/home-interiors",
};
export const metadata: Metadata = pageMeta(PAGE);

const WORK = [
  ["Full home interiors", "One plan for every room, from layout and storage to lighting and finishes."],
  ["Modular kitchen", "Cabinets, counters and hardware sized to how you cook and the space you have."],
  ["Wardrobes", "Sliding or hinged storage built to your walls, with internal fittings you choose."],
  ["Bedrooms", "Beds, side units, study corners and calmer lighting."],
  ["Living room", "TV units, seating layouts, pooja or display niches and ceiling work."],
];

export default async function Interiors() {
  const partners = (await publicPartners()).filter((p) => p.services.some((s) => !["Real estate assistance", "Painting", "Civil and electrical", "Renovation"].includes(s)));
  return (
    <>
      <Breadcrumbs trail={[["Home Interiors", PAGE.path]]} />
      <ServiceData name="Home interiors" description={PAGE.description} path={PAGE.path} />
      <PageHead
        title="Home interiors in Bengaluru, matched to your budget"
        intro="Whether you are planning, waiting for possession or ready to execute, tell us about your home and we help you find designers who fit."
        art={<Photo name="livingLounge" eager drift className="aspect-[4/3] w-full" sizes="(min-width: 1024px) 40vw, 100vw" />}
      >
        <WaterButton href="/free-consultation?service=home-interiors" className="btn btn-primary" data-cta="interiors-head">Enquire now</WaterButton>
      </PageHead>

      <InteriorGallery />

      <section className="wrap section pt-0">
        <h2 className="h2">What we can help you get designed</h2>
        <dl className="mt-8 grid gap-x-10 md:grid-cols-2">
          {WORK.map(([t, d]) => (
            <div key={t} className="border-t border-line py-5"><dt className="h3 font-display font-semibold tracking-tight">{t}</dt><dd className="mt-1 text-muted">{d}</dd></div>
          ))}
        </dl>
      </section>

      <section className="bg-ivory">
        <div className="wrap section">
          <h2 className="h2">Interior partner brands</h2>
          {partners.length ? (
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{partners.map((p) => <li key={p.id}><PartnerCard partner={p} /></li>)}</ul>
          ) : (
            <p className="lead mt-4">We're onboarding our first interior partners. Send your requirement and our team will tell you who we can connect you with.</p>
          )}
          <p className="mt-6 max-w-2xl text-muted">Price ranges are supplied by partners and are indicative. A final quotation depends on scope, materials, measurements and site conditions.</p>
        </div>
      </section>
      <FinalCta service="home-interiors" />
    </>
  );
}
