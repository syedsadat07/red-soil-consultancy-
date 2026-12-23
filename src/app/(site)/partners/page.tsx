import type { Metadata } from "next";
import Link from "next/link";
import { PartnerExplorer } from "@/components/PartnerExplorer";
import { FinalCta, PageHead } from "@/components/Sections";
import { Breadcrumbs } from "@/components/StructuredData";
import { publicPartners } from "@/lib/partners";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";
import { WaterButton } from "@/components/ui/water-ripple-button";

const PAGE = {
  title: "Interior Design Partners in Bengaluru",
  description: "See Red Soil's approved partner brands, their specialities, coverage and indicative price ranges, and compare up to four side by side.",
  path: "/partners",
};
export const metadata: Metadata = pageMeta(PAGE);

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 80) : "");

export default async function Partners({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const [partners, s] = await Promise.all([publicPartners(), getSettings()]);
  return (
    <>
      <Breadcrumbs trail={[["Our Partners", PAGE.path]]} />
      <PageHead title="Our partners" intro="Only brands with a signed agreement and permission to be shown appear here." />
      <div className="wrap section">
        {partners.length ? (
          <PartnerExplorer partners={partners} initial={{ location: one(q.location), budget: one(q.budget), service: one(q.service), speciality: one(q.speciality) }} />
        ) : (
          <div className="card p-7">
            <h2 className="h3">More partners coming soon</h2>
            <p className="mt-2 max-w-xl text-muted">We're verifying our first partner brands. Share your requirement and our team will tell you who we can connect you with today.</p>
            <WaterButton href="/free-consultation" className="btn btn-primary mt-5">Enquire now</WaterButton>
          </div>
        )}
        <p className="mt-10 max-w-3xl border-t border-line pt-5 text-sm text-muted">
          {s.disclosure} Partners are listed alphabetically; the list is not a ranking.
        </p>
      </div>
      <FinalCta />
    </>
  );
}
