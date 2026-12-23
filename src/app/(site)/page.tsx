import type { Metadata } from "next";
import Link from "next/link";
import { PartnerCard } from "@/components/PartnerCard";
import { RoomPicker } from "@/components/RoomPicker";
import { Faqs, FinalCta, Process, Strengths } from "@/components/Sections";
import { Hero, ServicesGrid } from "@/components/StaticHero";
import { faqs } from "@/lib/faqs";
import { publicPartners } from "@/lib/partners";
import { getSettings } from "@/lib/settings";
import { SITE_DESCRIPTION, SITE_TITLE, pageMeta } from "@/lib/seo";
import { WaterButton } from "@/components/ui/water-ripple-button";

export const metadata: Metadata = pageMeta({ title: { absolute: SITE_TITLE }, description: SITE_DESCRIPTION, path: "/" });

export default async function Home() {
  const [settings, partners] = await Promise.all([getSettings(), publicPartners()]);
  const featured = [...partners].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 10);
  const projects = partners.flatMap((p) => p.portfolio.map((w) => ({ ...w, partner: p.brand_name, slug: p.slug }))).slice(0, 6);

  return (
    <>
      <Hero />
      <ServicesGrid />

      <Strengths />
      <Process />

      <div className="wrap pb-20 md:pb-24"><RoomPicker /></div>

      <section aria-labelledby="partners-title" className="bg-ivory">
        <div className="wrap section">
          {featured.length ? (
            <>
              <h2 id="partners-title" className="h2">Interior partners</h2>
              <ul className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((p) => <li key={p.id}><PartnerCard partner={p} /></li>)}
              </ul>
              {featured.length < 10 && <p className="mt-6 text-muted">More partners coming soon.</p>}
              <div className="mt-6 flex flex-wrap items-center gap-5">
                <WaterButton href="/partners" className="btn btn-primary">Compare partner brands</WaterButton>
                <p className="max-w-md text-muted">Compare up to four side by side. Prices shown are indicative; final quotations depend on scope, materials, measurements and site conditions.</p>
              </div>
            </>
          ) : (
            <div className="card p-6">
                <h3 id="partners-title" className="h3">What you'll be able to compare</h3>
                <dl className="mt-3 divide-y divide-line">
                  {[["Services", "Full home, modular kitchen, wardrobes and more"], ["Specialities", "Design styles each brand has confirmed"], ["Price range", "Indicative, with the pricing basis stated"], ["Coverage", "Areas and cities served"], ["Portfolio", "Approved project photos"]].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[8rem_1fr] gap-3 py-2.5"><dt className="font-semibold">{k}</dt><dd className="text-muted">{v}</dd></div>
                  ))}
                </dl>
            </div>
          )}
        </div>
      </section>

      {projects.length > 0 && (
        <section aria-labelledby="projects-title" className="wrap pb-20">
          <h2 id="projects-title" className="h2">Projects from our partners</h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((w) => (
              <li key={w.id} className="card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/media/${w.media_id}`} alt={w.title} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                <div className="p-4">
                  <h3 className="h3">{w.title}</h3>
                  <p className="text-muted">{w.summary}</p>
                  <Link href={`/partners/${w.slug}`} className="link">By {w.partner}</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Faqs items={faqs(settings)} />
      <FinalCta />
    </>
  );
}
