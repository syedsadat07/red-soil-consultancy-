import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/Photos";
import { RENOVATION_PHOTOS, RenovationJourney } from "@/components/PhotoSections";
import { FinalCta, PageHead, Process } from "@/components/Sections";
import { Breadcrumbs, ServiceData } from "@/components/StructuredData";
import type { RENOVATION_SCOPES } from "@/lib/options";
import { pageMeta } from "@/lib/seo";
import { WaterButton } from "@/components/ui/water-ripple-button";

const PAGE = {
  title: "Home & Kitchen Renovation in Bengaluru",
  description: "Kitchen, bathroom, painting, civil, electrical or full home renovation in Bengaluru. Red Soil connects you with suitable providers, with no consultancy fee.",
  path: "/home-renovation",
};
export const metadata: Metadata = pageMeta(PAGE);

// The name on the card, what it covers, and the matching choice in the enquiry form, which arrives ticked.
const TYPES: [name: string, text: string, scope: (typeof RENOVATION_SCOPES)[number]][] = [
  ["Complete renovation", "Multiple rooms or the whole home, planned in one sequence.", "Complete Home Renovation"],
  ["Kitchen", "New layouts, counters, tiling, plumbing points and storage.", "Kitchen Renovation"],
  ["Bathroom", "Waterproofing, tiles, fittings and ventilation.", "Bathroom Renovation"],
  ["Painting", "Interior and exterior repainting, textures and dampness treatment.", "Painting"],
  ["Civil work", "Walls, flooring, ceilings and repairs.", "Civil Work"],
  ["Electrical work", "Rewiring, new points, lighting and load upgrades.", "Electrical Work"],
];

export default function Renovation() {
  return (
    <>
      <Breadcrumbs trail={[["Home Renovation", PAGE.path]]} />
      <ServiceData name="Home renovation" description={PAGE.description} path={PAGE.path} />
      <PageHead
        title="Home renovation in Bengaluru, without chasing five contractors"
        intro="Describe what needs work once. We help you find providers who handle it and arrange the next steps."
        art={<Photo name="renovating" eager drift className="aspect-[4/3] w-full" sizes="(min-width: 1024px) 40vw, 100vw" />}
      >
        <WaterButton href="/free-consultation?service=home-renovation" className="btn btn-primary" data-cta="renovation-head">Enquire now</WaterButton>
      </PageHead>
      <section className="wrap section">
        <h2 className="h2">Types of renovation</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TYPES.map(([t, d, scope], i) => (
            <li key={t} className="card card-lift flex flex-col overflow-hidden">
              <Photo name={RENOVATION_PHOTOS[t]} index={i} className="aspect-[16/10] !rounded-none" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
              <div className="flex grow flex-col p-6">
                <h3 className="h3">{t}</h3>
                <p className="mt-1 grow text-muted">{d}</p>
                <Link href={`/free-consultation?service=home-renovation&scope=${encodeURIComponent(scope)}`} className="link mt-4">Enquire about {t.toLowerCase()}</Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <RenovationJourney />
      <Process heading="From enquiry to handover" />
      <FinalCta service="home-renovation" />
    </>
  );
}
