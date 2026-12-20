// Blocks shared by the home page and the service pages.
import Link from "next/link";
import { WaterButton } from "@/components/ui/water-ripple-button";

export const STEPS_TEXT = [
  ["Share your requirement", "Tell us about your service, property, location and budget."],
  ["Speak with Red Soil", "Our team confirms your requirements and expectations."],
  ["Get matched", "We shortlist suitable partners on service capability, locality, budget and availability."],
  ["Meet and compare", "We arrange consultations or site visits and you review partner proposals."],
  ["Move forward with support", "Choose the provider that works for you. We help with coordination and follow-through, where agreed."],
] as const;

export function Strengths() {
  const items = [
    {
      title: "Right Connections",
      text: "We connect you with verified and reputed brands that match your requirements, location and budget.",
      short: "Trusted partner matching",
      mark: <><circle cx="23" cy="32" r="16" /><circle cx="41" cy="32" r="16" /></>,
    },
    {
      title: "Complete Assistance",
      text: "We support you from the first enquiry and consultation through coordination and final handover, where applicable.",
      short: "Support from start to finish",
      mark: <><circle cx="11" cy="50" r="4" /><path d="M15 50h16a9 9 0 0 0 0-18h-8a9 9 0 0 1 0-18h13m7 0 5 5 11-11" /></>,
    },
  ];
  return (
    <section aria-labelledby="strengths" className="bg-ivory">
      <div className="wrap section">
        <h2 id="strengths" className="h2 max-w-2xl">Two things you can count on</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {items.map((item) => (
            <div key={item.title} className="card card-lift flex flex-col p-7 lg:p-10">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-ivory text-clay">
                <svg viewBox="0 0 64 64" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{item.mark}</svg>
              </span>
              <h3 className="mt-6 text-[1.6rem] lg:text-[2rem]">{item.title}</h3>
              <p className="mt-3 grow text-muted">{item.text}</p>
              <p className="mt-6 border-t border-line pt-4 font-semibold text-clay">{item.short}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Process({ heading = "How Red Soil works" }: { heading?: string }) {
  return (
    <section aria-labelledby="process" className="wrap section">
      <h2 id="process" className="h2">{heading}</h2>
      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS_TEXT.map(([title, text], i) => (
          <li key={title} className="card p-6 sm:last:col-span-2 lg:last:col-span-1">
            <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-ivory font-mono text-sm font-semibold text-clay">0{i + 1}</span>
            <h3 className="h3 mt-5">{title}</h3>
            <p className="mt-2 text-muted">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export type Faq = [question: string, answer: string];

export function Faqs({ items, heading = "Questions people ask us" }: { items: Faq[]; heading?: string }) {
  return (
    <section aria-labelledby="faqs" className="wrap section grid gap-8 lg:grid-cols-[1fr_2fr]">
      <h2 id="faqs" className="h2">{heading}</h2>
      <div className="border-t border-line">
        {items.map(([q, a]) => (
          <details key={q} className="group border-b border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold">
              {q}
              <span aria-hidden="true" className="text-2xl text-clay transition-transform duration-[250ms] group-open:rotate-45">+</span>
            </summary>
            <p className="max-w-2xl pb-5 text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function FinalCta({ service }: { service?: string }) {
  return (
    <section className="border-t border-line">
      <div className="wrap section flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
        <h2 className="h2 max-w-2xl">Let's find the right connection for your space or property.</h2>
        <WaterButton href={`/free-consultation${service ? `?service=${service}` : ""}`} className="btn btn-primary shrink-0" data-cta="final">Start my project</WaterButton>
      </div>
    </section>
  );
}

export function PageHead({ title, intro, children, art }: { title: string; intro: string; children?: React.ReactNode; art?: React.ReactNode }) {
  return (
    <section className="border-b border-line bg-ivory">
      <div className={`wrap grid items-center gap-8 py-12 md:py-16 ${art ? "lg:grid-cols-[1.2fr_1fr]" : ""}`}>
        <div>
          <h1 className="h1 max-w-3xl">{title}</h1>
          <p className="lead mt-4">{intro}</p>
          {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
        </div>
        {art}
      </div>
    </section>
  );
}
