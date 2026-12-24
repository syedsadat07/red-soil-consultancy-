// Photo-led sections for the Interiors and Renovation pages. Real Estate has its own in PropertySections.tsx.
import Link from "next/link";
import { Photo, type PhotoName } from "@/components/Photos";
import type { INTERIOR_SCOPES } from "@/lib/options";

const enquire = (service: string, scope?: string) => `/free-consultation?service=${service}${scope ? `&scope=${encodeURIComponent(scope)}` : ""}`;

function Tag({ children }: { children: React.ReactNode }) {
  return <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[.18em] text-clay"><span aria-hidden="true" className="h-px w-8 bg-soil" />{children}</p>;
}

/* ---------- Home interiors ---------- */

// `scope` is the enquiry form's own choice, so the form arrives with it ticked.
const SPACES: { name: PhotoName; title: string; scope: (typeof INTERIOR_SCOPES)[number]; text: string; cls: string }[] = [
  { name: "livingCream", title: "Living rooms", scope: "Living Room", text: "TV units, seating layouts and ceiling work", cls: "col-span-2 row-span-2" },
  { name: "kitchen", title: "Kitchens", scope: "Modular Kitchen", text: "Cabinets and counters made to your cooking", cls: "" },
  { name: "bedroom", title: "Bedrooms", scope: "Bedroom Interiors", text: "Calm beds, side units and study corners", cls: "" },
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
