import type { Metadata } from "next";
import Link from "next/link";
import { Room3D } from "@/components/Room3D";
import { FinalCta, PageHead, Process } from "@/components/Sections";
import { WaterButton } from "@/components/ui/water-ripple-button";

export const metadata: Metadata = {
  title: "Home Renovation in Bengaluru",
  description: "Kitchen, bathroom, painting, civil, electrical and complete renovations. Red Soil helps you connect with suitable providers, with no consultancy fee.",
  alternates: { canonical: "/home-renovation" },
};

const TYPES = [
  ["Complete renovation", "Multiple rooms or the whole home, planned in one sequence."],
  ["Kitchen", "New layouts, counters, tiling, plumbing points and storage."],
  ["Bathroom", "Waterproofing, tiles, fittings and ventilation."],
  ["Painting", "Interior and exterior repainting, textures and dampness treatment."],
  ["Civil work", "Walls, flooring, ceilings and repairs."],
  ["Electrical work", "Rewiring, new points, lighting and load upgrades."],
];

export default function Renovation() {
  return (
    <>
      <PageHead
        title="Renovate without chasing five contractors"
        intro="Describe what needs work once. We help you find providers who handle it and arrange the next steps."
        art={<Room3D service="home-renovation" label="A bare room being renovated into a kitchen" className="aspect-[4/3] w-full" />}
      >
        <WaterButton href="/free-consultation?service=home-renovation" className="btn btn-primary" data-cta="renovation-head">Enquire now</WaterButton>
      </PageHead>
      <section className="wrap section">
        <h2 className="h2">Types of renovation</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TYPES.map(([t, d]) => (
            <li key={t} className="card flex flex-col p-6">
              <h3 className="h3">{t}</h3>
              <p className="mt-1 grow text-muted">{d}</p>
              <Link href={`/free-consultation?service=home-renovation&scope=${encodeURIComponent(t)}`} className="link mt-4">Enquire about {t.toLowerCase()}</Link>
            </li>
          ))}
        </ul>
      </section>
      <div className="bg-ivory"><Process heading="From enquiry to handover" /></div>
      <FinalCta service="home-renovation" />
    </>
  );
}
