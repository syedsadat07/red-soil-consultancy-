// Sections of the Real Estate page. Every link opens the enquiry form with that answer already filled in;
// the property types and budgets come from the form itself, so the two can never disagree.
// The layouts that need more than utility classes are in globals.css under "Real Estate page".
import Form from "next/form";
import Link from "next/link";
import { Photo, type PhotoName } from "@/components/Photos";
import { WaterButton } from "@/components/ui/water-ripple-button";
import { BUDGET_BANDS, SERVICE_CONFIG } from "@/lib/booking";

const TYPES = SERVICE_CONFIG["buy-property"].property.questions.find((q) => q.key === "propertyType")?.options ?? [];
const enquire = (type: string) => `/free-consultation?${new URLSearchParams({ service: "buy-property", type })}#book`;

/** How each property type reads in the middle of a sentence. */
const IN_WORDS: Record<string, string> = {
  "Apartment / Flat": "an apartment or flat",
  "Independent House": "an independent house",
  Villa: "a villa",
  "Residential Plot": "a residential plot",
  "Commercial Property": "a commercial property",
  "Agricultural Land": "agricultural land",
};

// Suggestions while typing a preferred area; any other area can be typed too.
const AREAS = ["Whitefield", "Sarjapur Road", "Electronic City", "Bannerghatta Road", "Kanakapura Road", "Hebbal", "Yelahanka", "Devanahalli"];

export function PropertyHero({ title, intro }: { title: string; intro: string }) {
  return (
    <section id="buy" className="relative isolate flex overflow-hidden bg-night text-white lg:min-h-[min(52rem,calc(100svh-4.75rem-1px))]">
      <div className="absolute inset-0 -z-10">
        <Photo name="skyline" eager drift className="h-full !rounded-none" sizes="100vw" focus="60% 45%" alt="" />
      </div>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-night/70 via-night/30 via-30% to-night/75" />
      <div className="wrap flex flex-col justify-between gap-9 pb-8 pt-8 md:gap-28 md:pt-14 lg:pb-12">
        <div className="hero-rise [text-shadow:0_1px_14px_rgb(0_0_0/.45)]">
          <h1 className="h1 max-w-4xl">{title}</h1>
          <p className="mt-4 max-w-xl text-lg text-white/90">{intro}</p>
        </div>
        <Form action="/free-consultation#book" className="booking-card p-5 text-ink md:p-8" aria-label="Start a property enquiry">
          <input type="hidden" name="service" value="buy-property" />
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-12">
            <p className="brief">
              I&rsquo;m looking for{" "}
              <select name="type" className="brief__field" defaultValue="" aria-label="Property type">
                <option value="">any kind of property</option>
                {TYPES.map((t) => <option key={t} value={t}>{IN_WORDS[t] ?? t}</option>)}
              </select>{" "}
              around{" "}
              <input name="area" className="brief__field" list="brief-areas" maxLength={40} placeholder="any area" autoComplete="off" aria-label="Preferred area" />
              . My budget is{" "}
              <select name="budget" className="brief__field" defaultValue="" aria-label="Budget">
                <option value="">not decided yet</option>
                {BUDGET_BANDS.property.map((b) => <option key={b} value={b}>{b.replace(/^(Below|Above)/, (w) => w.toLowerCase())}</option>)}
              </select>
              .
            </p>
            <datalist id="brief-areas">{AREAS.map((name) => <option key={name} value={name} />)}</datalist>
            <WaterButton type="submit" className="btn btn-primary w-full lg:w-auto lg:px-8" data-cta="realestate-finder">Start my enquiry</WaterButton>
          </div>
          <p className="mt-5 border-t border-line pt-4 text-sm text-muted">Change the underlined words, and we carry them into a short form. No consultancy fee, and no obligation to choose.</p>
        </Form>
      </div>
    </section>
  );
}

const KINDS: { name: PhotoName; type: string; title: string; text: string }[] = [
  { name: "villaWhite", type: "Villa", title: "Villas", text: "Space and privacy, often inside a managed community." },
  { name: "apartmentsRed", type: "Apartment / Flat", title: "Apartments", text: "From a first 1 BHK to a family 4 BHK, with shared upkeep." },
  { name: "modernHome", type: "Independent House", title: "Independent houses", text: "Your own front door, with no floors shared." },
  { name: "plots", type: "Residential Plot", title: "Residential plots", text: "Buy the land now and build when you are ready." },
  { name: "apartments", type: "Commercial Property", title: "Commercial space", text: "A place for your business, or one to let out." },
  { name: "farmland", type: "Agricultural Land", title: "Agricultural land", text: "Open land outside the city. Check the buying rules first." },
];

export function PropertyKinds() {
  return (
    <section className="wrap section" aria-labelledby="kinds">
      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:gap-12">
        <h2 id="kinds" className="h2 max-w-xl">What kind of place do you have in mind?</h2>
        <p className="lead">Pick one and the enquiry opens with it already chosen.</p>
      </div>
      <ul className="kinds mt-10">
        {KINDS.map((k, i) => (
          <li key={k.type}>
            <Link href={enquire(k.type)} className="photo-link relative block" data-cta="realestate-type">
              <Photo name={k.name} index={i} alt="" sizes="(min-width: 1024px) 45rem, (min-width: 768px) 33vw, 50vw" />
              <span className="kinds__side" aria-hidden="true">{k.title}</span>
              <span className="kinds__open">
                <span className="kinds__title">{k.title}</span>
                <span className="kinds__text">{k.text}</span>
                <span className="kinds__go">Start an enquiry</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BuyerNote() {
  return (
    <section className="bg-night text-white dark:bg-sand" aria-labelledby="note">
      <div className="mx-auto max-w-[76rem] lg:grid lg:grid-cols-[22rem_1fr] lg:items-center lg:gap-14 lg:px-5 lg:py-16">
        <Photo name="keys" className="h-64 !rounded-none sm:h-80 lg:h-60 lg:!rounded-[1.25rem]" sizes="(min-width: 1024px) 22rem, 100vw" />
        <div className="px-5 py-12 lg:p-0">
          <h2 id="note" className="h2 max-w-xl">Check the details before you pay</h2>
          <p className="mt-4 max-w-2xl text-white/85">Red Soil does not provide property valuations, legal opinions or financial advice. Please verify titles, approvals and terms with qualified professionals before any transaction.</p>
        </div>
      </div>
    </section>
  );
}

const ROUTE = [
  ["Tell us what you want", "Fill in one short form, then we call to confirm the details."],
  ["Meet the right people", "We connect you with property professionals who suit your area and budget."],
  ["See suitable places", "We help line up visits so you see suitable places, not every place."],
  ["Settle in", "Once the deal is done, we can connect you with interiors partners for the move-in."],
] as const;

export function BuyingRoute() {
  return (
    <section className="wrap section" aria-labelledby="route">
      <h2 id="route" className="h2 max-w-2xl">From first call to moving in</h2>
      <div className="mt-10 grid grid-cols-[1.7fr_1fr] gap-3 md:gap-4">
        <Photo name="viewing" className="h-52 sm:h-80 lg:h-[26rem]" sizes="(min-width: 1280px) 46rem, 62vw" />
        <Photo name="couple" index={1} className="h-52 sm:h-80 lg:h-[26rem]" sizes="(min-width: 1280px) 27rem, 38vw" />
      </div>
      <ol className="route mt-10">
        {ROUTE.map(([title, text], i) => (
          <li key={title}>
            <span className="route__stop" aria-hidden="true">{i + 1}</span>
            <h3 className="h3 pt-1.5 lg:pt-0">{title}</h3>
            <p className="mt-1 text-muted">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
