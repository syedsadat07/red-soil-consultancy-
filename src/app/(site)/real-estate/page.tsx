import type { Metadata } from "next";
import Link from "next/link";
import { Photo, type PhotoName } from "@/components/Photos";
import { PropertyCare, PropertyCollage } from "@/components/PhotoSections";
import { FinalCta, PageHead } from "@/components/Sections";
import { WaterButton } from "@/components/ui/water-ripple-button";

export const metadata: Metadata = {
  title: "Buy and Sell Property in Bengaluru",
  description: "Assistance to buy or sell residential, commercial and land assets. Share your brief and Red Soil helps you connect with suitable property professionals.",
  alternates: { canonical: "/real-estate" },
};

const PATHS = [
  {
    photo: "modernHome" as PhotoName, id: "buy", service: "buy-property" as const, title: "Buy a property", cta: "Enquire about buying",
    text: "Tell us the area, budget and kind of property you want. We help you connect with professionals who can show suitable options.",
    points: ["Apartments, villas and independent houses", "Commercial space", "Plots and land"],
  },
  {
    photo: "forSale" as PhotoName, id: "sell", service: "sell-property" as const, title: "Sell a property", cta: "Enquire about selling",
    text: "Share what you own and when you want to sell. We help you connect with professionals who can market it and handle enquiries.",
    points: ["Residential property", "Commercial property", "Land"],
  },
];

export default function RealEstate() {
  return (
    <>
      <PageHead title="Real estate help, from one first conversation" intro="Buying or selling: share your requirement and we take it from there.">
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
