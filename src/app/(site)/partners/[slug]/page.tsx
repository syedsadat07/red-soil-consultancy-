import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PartnerBadges, PartnerLogo } from "@/components/PartnerCard";
import { Breadcrumbs } from "@/components/StructuredData";
import { day, priceRange } from "@/lib/format";
import { publicPartners } from "@/lib/partners";
import { pageMeta } from "@/lib/seo";
import { WaterButton } from "@/components/ui/water-ripple-button";

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await publicPartners()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find((await params).slug);
  if (!p) notFound();
  return pageMeta({ title: p.brand_name, description: p.short_description, path: `/partners/${p.slug}` });
}

export default async function PartnerProfile({ params }: Props) {
  const p = await find((await params).slug);
  if (!p) notFound();
  const facts: [string, string][] = [
    ["Services", p.services.join(", ")],
    ["Specialities", p.specialities.join(", ")],
    ["Project types", p.project_types.join(", ")],
    ["Areas served", [...p.areas, ...p.cities].join(", ")],
    ["Indicative price", priceRange(p)],
    ["Price last confirmed", p.price_confirmed_on ? day(p.price_confirmed_on) : ""],
    ["Consultation", p.consultation_methods],
  ];
  return (
    <div className="wrap section">
      <Breadcrumbs trail={[["Our Partners", "/partners"], [p.brand_name, `/partners/${p.slug}`]]} />
      <Link href="/partners" className="link">All partners</Link>
      <div className="mt-6 flex flex-wrap items-center gap-5">
        <PartnerLogo partner={p} className="h-20 w-20" />
        <div>
          <h1 className="h1">{p.brand_name}</h1>
          <PartnerBadges partner={p} />
        </div>
      </div>
      {p.cover_media_id && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/media/${p.cover_media_id}`} alt="" className="mt-8 aspect-[21/9] w-full rounded-xl object-cover" />
      )}
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="lead">{p.short_description}</p>
          <p className="mt-4 max-w-2xl whitespace-pre-line">{p.description}</p>
          <div className="mt-5 flex flex-wrap gap-4">
            {p.website.startsWith("https://") && <a className="link" href={p.website} target="_blank" rel="noreferrer">Website</a>}
            {p.social.startsWith("https://") && <a className="link" href={p.social} target="_blank" rel="noreferrer">Social page</a>}
          </div>
        </div>
        <aside className="card h-fit p-6">
          <dl className="divide-y divide-line">
            {facts.map(([k, v]) => <div key={k} className="py-2.5"><dt className="font-semibold">{k}</dt><dd className="text-muted">{v || "Not provided"}</dd></div>)}
          </dl>
          <p className="mt-3 text-sm text-muted">Prices are indicative. Final quotations depend on scope, materials, measurements and site conditions.</p>
          <WaterButton href={`/free-consultation?service=home-interiors&partner=${p.slug}`} className="btn btn-primary mt-4 w-full" data-cta="partner-profile">Request consultation</WaterButton>
        </aside>
      </div>
      {p.portfolio.length > 0 && (
        <section className="mt-14">
          <h2 className="h2">Projects</h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {p.portfolio.map((w) => (
              <li key={w.id} className="card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/media/${w.media_id}`} alt={w.title} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                <div className="p-4"><h3 className="h3">{w.title}</h3><p className="text-muted">{w.summary}</p></div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
