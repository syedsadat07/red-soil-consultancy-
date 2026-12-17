import Link from "next/link";
import { PartnerCard } from "@/components/PartnerCard";
import { RoomPicker } from "@/components/RoomPicker";
import { Faqs, FinalCta, Process, Strengths } from "@/components/Sections";
import { Hero, ServicesGrid } from "@/components/StaticHero";
import { faqs } from "@/lib/faqs";
import { publicPartners } from "@/lib/partners";
import { getSettings } from "@/lib/settings";
import { WaterButton } from "@/components/ui/water-ripple-button";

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
          <h2 id="partners-title" className="h2">Interior partners</h2>
          {featured.length ? (
            <>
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
            <div className="mt-6 grid gap-8 lg:grid-cols-2">
              <div>
                <p className="lead">We're onboarding our first partner brands. A brand appears here only after a signed agreement and permission to show it. More partners coming soon.</p>
                <WaterButton href="/free-consultation?service=home-interiors" className="btn btn-primary mt-6" data-cta="partners-empty">Ask us to find a designer</WaterButton>
              </div>
              <div className="card p-6">
                <h3 className="h3">What you'll be able to compare</h3>
                <dl className="mt-3 divide-y divide-line">
                  {[["Services", "Full home, modular kitchen, wardrobes and more"], ["Specialities", "Design styles each brand has confirmed"], ["Price range", "Indicative, with the pricing basis stated"], ["Coverage", "Areas and cities served"], ["Portfolio", "Approved project photos"]].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[8rem_1fr] gap-3 py-2.5"><dt className="font-semibold">{k}</dt><dd className="text-muted">{v}</dd></div>
                  ))}
                </dl>
              </div>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="studios-title" className="wrap py-14">
        <div className="card flex flex-col gap-5 p-7 md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <h2 id="studios-title" className="h3">Are you an interior design studio?</h2>
            <p className="mt-2 max-w-2xl text-muted">Receive structured briefs that fit your locality, services and budget range, and reply with clear itemised proposals.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <WaterButton href="/for-designers" className="btn btn-primary">Apply to list your studio</WaterButton>
            <WaterButton href="/designer/login" className="btn btn-secondary">Partner login</WaterButton>
          </div>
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
