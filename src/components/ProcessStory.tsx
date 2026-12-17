// The five steps, each beside an example of what you would see at that point.
// The samples are placeholders: no real partner, price or customer.
import { STEPS_TEXT } from "./Sections";

type Sample = { title: string; rows: [string, string][]; note: string };

const SAMPLES: Sample[] = [
  { title: "Your requirement", rows: [["Service", "Home Interiors"], ["Home", "3 BHK, Whitefield"], ["Budget", "₹10–20 Lakhs"], ["Status", "Possession received"]], note: "You fill this in once." },
  { title: "Call with Red Soil", rows: [["Rooms discussed", "Kitchen, wardrobes, living room"], ["Timeline", "Confirmed"], ["Expectations", "Noted"]], note: "We check we understood you." },
  { title: "Shortlist", rows: [["Partner A", "Covers your area"], ["Partner B", "Fits your budget"], ["Partner C", "Matches your style"]], note: "Your details are not shared yet." },
  { title: "Meet and compare", rows: [["Partner A", "Home visit, Saturday"], ["Partner B", "Studio visit, Sunday"], ["Shared with", "Only the two you approved"]], note: "Review each proposal side by side." },
  { title: "After you choose", rows: [["Your partner", "Partner B"], ["Follow-ups", "Where agreed"], ["Feedback and issues", "Raise them with us"]], note: "The work is agreed between you and the partner." },
];

function Card({ sample }: { sample: Sample }) {
  return (
    <div className="card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-display text-xl">{sample.title}</p>
        <span className="rounded bg-sand px-2 py-0.5 text-sm font-semibold">Example</span>
      </div>
      <dl className="mt-3 divide-y divide-line">
        {sample.rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 border-l-2 border-soil pl-3 text-muted">{sample.note}</p>
    </div>
  );
}

export function ProcessStory() {
  return (
    <section aria-labelledby="process" className="wrap section">
      <h2 id="process" className="h2">How Red Soil works</h2>
      <ol className="mt-8 grid gap-6">
        {STEPS_TEXT.map(([title, text], i) => (
          <li key={title} className="grid items-start gap-4 border-t border-line pt-6 md:grid-cols-[1fr_1.1fr] md:gap-10">
            <div>
              <h3 className="h3">
                <span className="mr-3 inline-grid h-8 w-8 place-items-center rounded-full bg-ink font-sans text-base font-bold text-paper">{i + 1}</span>
                {title}
              </h3>
              <p className="mt-2 max-w-md text-muted">{text}</p>
            </div>
            <Card sample={SAMPLES[i]} />
          </li>
        ))}
      </ol>
    </section>
  );
}
