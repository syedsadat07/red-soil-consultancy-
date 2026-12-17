import Link from "next/link";
import { priceRange } from "@/lib/format";
import type { PublicPartner } from "@/lib/partners";
import { WaterButton } from "@/components/ui/water-ripple-button";

export function PartnerBadges({ partner: p }: { partner: PublicPartner }) {
  return (
    <span className="flex flex-wrap gap-2 text-sm font-semibold">
      {p.verified && <span className="rounded bg-[#e4eee0] px-2 py-0.5 text-[#2f5a27]">✓ Verified</span>}
      {p.sponsored ? <span className="rounded bg-sand px-2 py-0.5">Sponsored</span> : p.featured && <span className="rounded bg-sand px-2 py-0.5">Featured</span>}
    </span>
  );
}

export function PartnerLogo({ partner: p, className = "h-14 w-14" }: { partner: PublicPartner; className?: string }) {
  return p.logo_media_id ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/media/${p.logo_media_id}`} alt={`${p.brand_name} logo`} className={`${className} shrink-0 rounded-md border border-line bg-card object-contain`} />
  ) : (
    <span aria-hidden="true" className={`${className} grid shrink-0 place-items-center rounded-md bg-ink font-display font-semibold tracking-tight text-2xl text-sand`}>{p.brand_name[0]}</span>
  );
}

export function PartnerCard({ partner: p, children }: { partner: PublicPartner; children?: React.ReactNode }) {
  const price = priceRange(p);
  return (
    <article className="card flex h-full flex-col overflow-hidden">
      {p.cover_media_id && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/media/${p.cover_media_id}`} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
      )}
      <div className="flex grow flex-col gap-3 p-5">
        <div className="flex items-center gap-3">
          <PartnerLogo partner={p} />
          <div>
            <h3 className="h3">{p.brand_name}</h3>
            <PartnerBadges partner={p} />
          </div>
        </div>
        <p className="text-muted">{p.short_description}</p>
        <dl className="grow text-[.95rem]">
          <div><dt className="inline font-semibold">Services: </dt><dd className="inline">{p.services.join(", ") || "Not provided"}</dd></div>
          <div><dt className="inline font-semibold">Styles: </dt><dd className="inline">{p.specialities.join(", ") || "Not provided"}</dd></div>
          <div><dt className="inline font-semibold">Areas: </dt><dd className="inline">{[...p.areas, ...p.cities].join(", ") || "Not provided"}</dd></div>
          <div><dt className="inline font-semibold">Indicative price: </dt><dd className="inline">{price || "Not provided"}</dd></div>
        </dl>
        <div className="flex flex-wrap items-center gap-3">
          <WaterButton href={`/partners/${p.slug}`} className="btn btn-secondary btn-sm">View profile</WaterButton>
          <Link href={`/free-consultation?service=home-interiors&partner=${p.slug}`} className="link">Request consultation</Link>
          {children}
        </div>
      </div>
    </article>
  );
}
