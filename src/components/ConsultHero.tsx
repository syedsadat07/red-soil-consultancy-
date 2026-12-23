// The top of the free consultation page: a warm photograph, a promise, and the three steps ahead.
import { Photo } from "@/components/Photos";
import { WaterButton } from "@/components/ui/water-ripple-button";

const STEPS = [
  ["Tell us about your project", "Two minutes: what you need, where, and roughly what you have in mind."],
  ["Choose a day and time", "Pick a slot that suits you, or ask for a call back instead."],
  ["Meet the right people", "We confirm with you, then connect you with suitable, verified partners."],
] as const;

const tick = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);

export function ConsultHero({ responseTime }: { responseTime: string }) {
  const perks = ["No consultancy fee", "Verified partners only", "No obligation to choose", ...(responseTime ? [`We reply ${responseTime}`] : [])];
  return (
    <section className="relative isolate overflow-hidden bg-night text-white" aria-labelledby="consult-title">
      <div className="absolute inset-0 -z-10">
        <Photo name="livingWarm" eager drift className="h-full !rounded-none" sizes="100vw" focus="50% 60%" alt="" />
      </div>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-night/95 via-night/75 to-night/25" />
      <div className="wrap grid gap-10 py-14 md:py-20 lg:grid-cols-[1.35fr_1fr] lg:items-center lg:py-24">
        <div className="hero-rise">
          <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[.2em] text-soil"><span aria-hidden="true" className="h-px w-8 bg-soil" />Free consultation</p>
          <h1 id="consult-title" className="mt-4 max-w-3xl font-display text-[clamp(2.4rem,5.6vw,4.4rem)] font-semibold leading-[1.06] tracking-normal text-balance">Your first design conversation is on us</h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">Tell us about your home or property once. We help you find the right people, and book a time to talk it through.</p>
          <ul className="mt-6 flex flex-wrap gap-2.5">
            {perks.map((p) => (
              <li key={p} className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-medium backdrop-blur-sm"><span className="text-soil">{tick}</span>{p}</li>
            ))}
          </ul>
          <div className="mt-8">
            <WaterButton href="#book" className="btn btn-primary" data-cta="consult-hero">Choose your slot <span aria-hidden="true" className="btn-arrow">↓</span></WaterButton>
          </div>
        </div>

        <ol className="rounded-3xl border border-white/20 bg-white/10 p-6 backdrop-blur-md md:p-8" aria-label="How booking works">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="consult-step flex gap-4 py-4 first:pt-0 last:pb-0" style={{ "--i": i } as React.CSSProperties}>
              <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#dcb683] to-[#b8864f] font-display text-base font-semibold text-night">{i + 1}</span>
              <div>
                <h2 className="text-lg font-semibold leading-snug tracking-normal">{title}</h2>
                <p className="mt-1 text-sm text-white/75">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
