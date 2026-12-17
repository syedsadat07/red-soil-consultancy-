// The home page opening: photos sliding behind the headline, then the four services.
import Link from "next/link";
import { SERVICES, type ServiceId } from "@/lib/options";
import { HeroSlider } from "./HeroSlider";
import { WaterButton } from "@/components/ui/water-ripple-button";

export function Hero() {
  return (
    <section className="relative isolate -mt-[calc(4.75rem+1px)] flex min-h-[38.75rem] items-center overflow-hidden bg-ink text-white lg:min-h-svh">
      <div className="hero-rise wrap relative z-10 pb-20 pt-28 text-center text-shadow-md md:px-20 [&_.btn]:text-shadow-none">
        <h1 className="mx-auto max-w-5xl font-[family-name:var(--font-serif)] text-[clamp(2.6rem,7.5vw,5.75rem)] font-normal leading-[1.08] tracking-normal">Red Soil Consultancy</h1>
        {/* See-through white; no shadow, which would show through the letters and grey them. */}
        <p className="mx-auto mt-4 max-w-xl text-balance text-base font-medium text-white/70 text-shadow-none sm:text-xl">Your Space. Our Expertise. The Right Connection.</p>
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
const PHOTOS: Record<ServiceId, { id: string; alt: string; by: string; page: string }> = {
  "home-interiors": { id: "1745429523615-2a82c60bfc02", alt: "A modern living room opening onto a kitchen behind a slatted divider", by: "Poojan Thanekar", page: "a-modern-living-room-with-open-kitchen-and-divider-CBstGVEgTlw" },
  "home-renovation": { id: "1517581177682-a085bb7ffb15", alt: "A room being renovated, with exposed brick, a ladder and a worker", by: "Milivoj Kuhar", page: "man-climbing-on-ladder-inside-room-Te48TPzdcU8" },
  "buy-property": { id: "1741156386380-0236c72eb6f9", alt: "A hand holding house keys in front of the entrance to a new home", by: "Jakub Żerdzicki", page: "holding-house-keys-in-front-of-the-entrance-bqUZEAeWuok" },
  "sell-property": { id: "1787390629829-abb32b3025c5", alt: "A bright living room with beige sofas, a wooden coffee table and potted plants", by: "SHHOONYA The Design Studio", page: "living-room-with-beige-sofas-15cXFq_G5IU" },
};
const photo = (id: string, w: number) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;

export function ServicesGrid() {
  return (
    <section id="services" aria-labelledby="services-title" className="wrap section">
      <h2 id="services-title" className="h2">What can we help you with?</h2>
      <ul className="mt-9 grid gap-5 sm:grid-cols-2">
        {SERVICES.map((s) => (
          <li key={s.id} className="card flex flex-col overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo(PHOTOS[s.id].id, 900)}
              srcSet={[480, 720, 900, 1200].map((w) => `${photo(PHOTOS[s.id].id, w)} ${w}w`).join(", ")}
              sizes="(min-width: 640px) 50vw, 100vw"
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
        {SERVICES.map((s, i) => (
          <span key={s.id}>
            <a className="underline" href={`https://unsplash.com/photos/${PHOTOS[s.id].page}?utm_source=red_soil&utm_medium=referral`} target="_blank" rel="noreferrer">{PHOTOS[s.id].by}</a>
            {i < SERVICES.length - 1 ? ", " : ". "}
          </span>
        ))}
        For inspiration; not Red Soil or partner projects.
      </p>
    </section>
  );
}
