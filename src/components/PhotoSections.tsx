// Photo-led sections for the Interiors, Renovation and Real Estate pages.
import Link from "next/link";
import { Photo, type PhotoName } from "@/components/Photos";

const enquire = (service: string, scope?: string) => `/free-consultation?service=${service}${scope ? `&scope=${encodeURIComponent(scope)}` : ""}`;

function Tag({ children }: { children: React.ReactNode }) {
  return <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[.18em] text-clay"><span aria-hidden="true" className="h-px w-8 bg-soil" />{children}</p>;
}

/* ---------- Home interiors ---------- */

const SPACES: { name: PhotoName; title: string; scope: string; text: string; cls: string }[] = [
  { name: "livingCream", title: "Living rooms", scope: "Living room", text: "TV units, seating layouts and ceiling work", cls: "col-span-2 row-span-2" },
  { name: "kitchen", title: "Kitchens", scope: "Modular kitchen", text: "Cabinets and counters made to your cooking", cls: "" },
  { name: "bedroom", title: "Bedrooms", scope: "Bedrooms", text: "Calm beds, side units and study corners", cls: "" },
  { name: "wardrobe", title: "Wardrobes", scope: "Wardrobes", text: "Storage built to your walls", cls: "col-span-2" },
];

export function InteriorGallery() {
  return (
    <section className="wrap section" aria-labelledby="spaces">
      <Tag>Inspiration</Tag>
      <h2 id="spaces" className="h2 mt-3 max-w-2xl">Spaces we help you bring to life</h2>
      <p className="lead mt-3">Pick the room you are dreaming about and tell us how it should feel. We find the designers who do it best.</p>
      <ul className="mt-10 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] md:auto-rows-[15rem] md:grid-cols-4 md:gap-4">
        {SPACES.map((s, i) => (
          <li key={s.name} className={s.cls}>
            <Link href={enquire("home-interiors", s.scope)} className="photo-link block h-full" aria-label={`Enquire about ${s.title.toLowerCase()}`}>
              <Photo
                name={s.name}
                index={i}
                drift={i === 0}
                className="h-full"
                sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 50vw"}
                caption={<><span className="photo-cap-title">{s.title}</span><span className="photo-cap-text">{s.text}</span></>}
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Home renovation ---------- */

const STAGES: { name: PhotoName; title: string; text: string }[] = [
  { name: "demolition", title: "Strip back", text: "Old finishes come off and the real condition of the walls, floors and wiring is revealed." },
  { name: "plastering", title: "Build and repair", text: "Civil work, plastering and waterproofing put the room back on solid ground." },
  { name: "workers", title: "Fit out", text: "Electrical, plumbing, carpentry and tiling go in, one trade after the next." },
  { name: "finishedKitchen", title: "Finish and hand over", text: "Painting, cleaning and a walk-through so you collect keys to a finished room." },
];

export function RenovationJourney() {
  return (
    <section className="bg-ivory" aria-labelledby="journey">
      <div className="wrap section">
        <Tag>The journey</Tag>
        <h2 id="journey" className="h2 mt-3 max-w-2xl">From bare walls to a finished room</h2>
        <p className="lead mt-3">Every renovation moves through the same four stages. We help you find providers who are strong at each one.</p>
        <ol className="journey mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STAGES.map((s, i) => (
            <li key={s.name}>
              <Photo name={s.name} index={i} className="aspect-[4/5]" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
              <div className="mt-4 flex items-start gap-3">
                <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink font-display text-base text-paper">{i + 1}</span>
                <div>
                  <h3 className="h3">{s.title}</h3>
                  <p className="mt-1 text-muted">{s.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** The photo that sits on top of each kind of renovation. */
export const RENOVATION_PHOTOS: Record<string, PhotoName> = {
  "Complete renovation": "demolition",
  Kitchen: "finishedKitchen",
  Bathroom: "bathroom",
  Painting: "painting",
  "Civil work": "plastering",
  "Electrical work": "electrical",
};

/* ---------- Real estate ---------- */

export function PropertyCollage() {
  return (
    <section className="wrap pt-10 md:pt-14" aria-label="Homes and property">
      <div className="grid gap-3 md:grid-cols-[1.5fr_1fr] md:gap-4">
        <Photo
          name="villa"
          eager
          drift
          index={0}
          className="aspect-[16/11] md:aspect-auto md:min-h-[26rem]"
          sizes="(min-width: 768px) 60vw, 100vw"
          caption={<><span className="photo-cap-title">Villas and independent houses</span><span className="photo-cap-text">Find the one with room to grow</span></>}
        />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-1 md:gap-4">
          <Photo name="apartments" eager index={1} className="aspect-[4/5] md:aspect-[16/10]" sizes="(min-width: 768px) 35vw, 50vw" caption={<span className="photo-cap-title">Apartments</span>} />
          <Photo name="keys" eager index={2} className="aspect-[4/5] md:aspect-[16/10]" sizes="(min-width: 768px) 35vw, 50vw" caption={<span className="photo-cap-title">Keys in hand</span>} />
        </div>
      </div>
    </section>
  );
}

const CARE: { name: PhotoName; title: string; text: string }[] = [
  { name: "apartmentsRed", title: "Apartments and flats", text: "From a first 1 BHK to a family 4 BHK, in towers and gated communities." },
  { name: "villaWhite", title: "Villas and plots", text: "Independent homes and land, with the paperwork questions flagged early." },
  { name: "viewing", title: "Guided viewings", text: "We help line up visits so you see suitable places, not every place." },
  { name: "couple", title: "Settling in", text: "Once the deal is done, we can connect you with interiors partners for the move-in." },
];

export function PropertyCare() {
  return (
    <section aria-labelledby="care">
      <div className="wrap section">
        <Tag>Every kind of property</Tag>
        <h2 id="care" className="h2 mt-3 max-w-2xl">Whatever you are looking for, we start with a conversation</h2>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CARE.map((c, i) => (
            <li key={c.name} className="card card-lift overflow-hidden">
              <Photo name={c.name} index={i} className="aspect-[4/3] !rounded-none" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
              <div className="p-5">
                <h3 className="h3">{c.title}</h3>
                <p className="mt-1 text-muted">{c.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
