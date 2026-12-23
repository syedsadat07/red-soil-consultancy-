import type { Metadata } from "next";
import Link from "next/link";
import { Photo, type PhotoName } from "@/components/Photos";
import { PropertyCare, PropertyCollage } from "@/components/PhotoSections";
import { FinalCta, PageHead } from "@/components/Sections";
import { Breadcrumbs, ServiceData } from "@/components/StructuredData";
import { pageMeta } from "@/lib/seo";
import { WaterButton } from "@/components/ui/water-ripple-button";

const PAGE = {
  title: "Buy Property in Bengaluru: Homes, Commercial & Land",
  description: "Looking to buy a flat, villa, commercial space or plot in Bengaluru? Share your area and budget, and Red Soil connects you with suitable property professionals.",
  path: "/real-estate",
};
export const metadata: Metadata = pageMeta(PAGE);

const PATHS = [
  {
    photo: "modernHome" as PhotoName, id: "buy", service: "buy-property" as const, title: "Buy a property", cta: "Enquire about buying",
    text: "Tell us the area, budget and kind of property you want. We help you connect with professionals who can show suitable options.",
    points: ["Apartments, villas and independent houses", "Commercial space", "Plots and land"],
  },
];

export default function RealEstate() {
  return (
    <>
      <Breadcrumbs trail={[["Real Estate", PAGE.path]]} />
      <ServiceData name="Property buying assistance" description={PAGE.description} path={PAGE.path} />
      <PageHead title="Buy property in Bengaluru, starting with one conversation" intro="Share what you want to buy and we take it from there.">
        {PATHS.map((p) => <WaterButton key={p.id} href={`#${p.id}`} className="btn btn-secondary">{p.title}</WaterButton>)}
      </PageHead>
      <PropertyCollage />
      {PATHS.map((p, i) => (
        <section key={p.id} id={p.id} className={i % 2 ? "bg-ivory" : ""}>
          <div className="wrap section grid items-center gap-10 md:grid-cols-2">
            <Photo name={p.photo} className={`aspect-[4/3] w-full ${i % 2 ? "md:order-2" : ""}`} sizes="(min-width: 768px) 45vw, 100vw" />
            <div>
              <h2 className="h2">{p.title}</h2>
              <p className="lead mt-3">{p.text}</p>
              <ul className="mt-4 list-disc pl-5">{p.points.map((x) => <li key={x}>{x}</li>)}</ul>
              <WaterButton href={`/free-consultation?service=${p.service}`} className="btn btn-primary mt-6" data-cta={`realestate-${p.id}`}>{p.cta}</WaterButton>
            </div>
          </div>
        </section>
      ))}
      <PropertyCare />
      <p className="wrap py-8 text-muted">Red Soil does not provide property valuations, legal opinions or financial advice. Please verify titles, approvals and terms with qualified professionals before any transaction.</p>
      <FinalCta />
    </>
  );
}
