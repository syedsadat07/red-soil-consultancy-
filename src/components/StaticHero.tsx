// The home page opening: photos sliding behind the headline, then the services.
import Link from "next/link";
import { OFFERED_SERVICES, type OfferedServiceId } from "@/lib/options";
import { HeroSlider } from "./HeroSlider";
import { WaterButton } from "@/components/ui/water-ripple-button";

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[34rem] items-center overflow-hidden bg-night text-white lg:min-h-[calc(100svh-4.75rem-1px)]">
      <div className="hero-rise wrap relative z-10 pb-20 pt-28 text-center [text-shadow:0_1px_3px_rgb(0_0_0/.55),0_2px_24px_rgb(0_0_0/.55)] md:px-20 [&_.btn]:text-shadow-none">
        <h1 className="mx-auto max-w-5xl font-[family-name:var(--font-serif)] text-[clamp(2.6rem,7.5vw,5.75rem)] font-normal leading-[1.08] tracking-normal">Red Soil Consultancy</h1>
        <p className="mx-auto mt-4 max-w-xl text-balance text-base font-semibold text-white sm:text-xl">Your Space. Our Expertise. The Right Connection.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <WaterButton href="/free-consultation" className="btn btn-ghost backdrop-blur-sm" data-cta="hero-primary">Start my project <span aria-hidden="true" className="btn-arrow">→</span></WaterButton>
        </div>
      </div>
      {/* Last in the page order so the headline's links are reached before the photo controls. */}
      <HeroSlider />
    </section>
  );
}

// Free photos from Unsplash (Unsplash License), for inspiration only.
const PHOTOS: Record<OfferedServiceId, { id: string; alt: string; by: string; page: string }> = {
  "home-interiors": { id: "1745429523615-2a82c60bfc02", alt: "A modern living room opening onto a kitchen behind a slatted divider", by: "Poojan Thanekar", page: "a-modern-living-room-with-open-kitchen-and-divider-CBstGVEgTlw" },
  "home-renovation": { id: "1517581177682-a085bb7ffb15", alt: "A room being renovated, with exposed brick, a ladder and a worker", by: "Milivoj Kuhar", page: "man-climbing-on-ladder-inside-room-Te48TPzdcU8" },
  "buy-property": { id: "1741156386380-0236c72eb6f9", alt: "A hand holding house keys in front of the entrance to a new home", by: "Jakub Żerdzicki", page: "holding-house-keys-in-front-of-the-entrance-bqUZEAeWuok" },
};
const photo = (id: string, w: number) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;

export function ServicesGrid() {
  return (
    <section id="services" aria-labelledby="services-title" className="wrap section">
      <h2 id="services-title" className="h2">Home interiors, renovation and property help in Bengaluru</h2>
      <ul className="mt-9 grid gap-5 md:grid-cols-3">
        {OFFERED_SERVICES.map((s) => (
          <li key={s.id} className="card flex flex-col overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo(PHOTOS[s.id].id, 900)}
              srcSet={[480, 720, 900, 1200].map((w) => `${photo(PHOTOS[s.id].id, w)} ${w}w`).join(", ")}
              sizes="(min-width: 768px) 33vw, 100vw"
              alt={PHOTOS[s.id].alt}
              loading="lazy"
              decoding="async"
              className="h-64 w-full object-cover"
            />
            <div className="flex grow flex-col p-5">
              <h3 className="h3">{s.label}</h3>
              <p className="mt-1 grow text-muted">{s.short}</p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <WaterButton href={`/free-consultation?service=${s.id}`} className="btn btn-secondary btn-sm" data-cta={`card-${s.id}`}>Enquire now</WaterButton>
                <Link href={s.href} className="link">Explore service</Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">
        Photos from <a className="underline" href="https://unsplash.com/?utm_source=red_soil&utm_medium=referral" target="_blank" rel="noreferrer">Unsplash</a> by{" "}
        {OFFERED_SERVICES.map((s, i) => (
          <span key={s.id}>
            <a className="underline" href={`https://unsplash.com/photos/${PHOTOS[s.id].page}?utm_source=red_soil&utm_medium=referral`} target="_blank" rel="noreferrer">{PHOTOS[s.id].by}</a>
            {i < OFFERED_SERVICES.length - 1 ? ", " : ". "}
          </span>
        ))}
        For inspiration; not Red Soil or partner projects.
      </p>
    </section>
  );
}
