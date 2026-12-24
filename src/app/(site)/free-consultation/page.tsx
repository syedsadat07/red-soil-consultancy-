import type { Metadata } from "next";
import { ConsultHero } from "@/components/ConsultHero";
import { EnquiryForm } from "@/components/EnquiryForm";
import { Breadcrumbs } from "@/components/StructuredData";
import { prefillFrom, scopeOptions } from "@/lib/booking";
import { OFFERED_SERVICE_IDS, type OfferedServiceId } from "@/lib/options";
import { publicPartners } from "@/lib/partners";
import { getSettings } from "@/lib/settings";
import { addDays, todayIST } from "@/lib/slots";
import { pageMeta } from "@/lib/seo";

const PAGE = {
  title: "Free Home & Property Consultation in Bengaluru",
  description: "Book a free consultation for home interiors, renovation or buying property in Bengaluru. Tell us what you need once. No consultancy fee, no obligation.",
  path: "/free-consultation",
};
export const metadata: Metadata = pageMeta(PAGE);

type Search = Promise<Record<string, string | string[] | undefined>>;
const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function FreeConsultation({ searchParams }: { searchParams: Search }) {
  const [q, s] = await Promise.all([searchParams, getSettings()]);
  const service = OFFERED_SERVICE_IDS.includes(str(q.service) as OfferedServiceId) ? (str(q.service) as OfferedServiceId) : "";
  const scope = service && scopeOptions(service).includes(str(q.scope)) ? [str(q.scope)] : [];
  const prefill = service ? prefillFrom(service, { type: str(q.type), area: str(q.area), budget: str(q.budget) }) : undefined;
  const partner = str(q.partner) ? (await publicPartners()).find((p) => p.slug === str(q.partner)) : undefined;

  return (
    <>
      <Breadcrumbs trail={[["Free Consultation", PAGE.path]]} />
      <ConsultHero responseTime={s.responseTime} />
      <div className="bg-ivory">
      <div id="book" className="wrap grid scroll-mt-6 gap-8 py-10 lg:grid-cols-[1.7fr_1fr] lg:items-start lg:py-16">
        <div className="min-w-0">
          {partner && (
            <p className="card mb-5 p-4">You're asking about <strong>{partner.brand_name}</strong>. We'll confirm with you before sharing any details with them.</p>
          )}
        <EnquiryForm
          initialService={service}
          initialScope={scope}
          prefill={prefill}
          book={str(q.book) === "1"}
          partner={partner?.slug ?? ""}
          slotBooking={s.slotBooking}
          minDate={todayIST()}
          maxDate={addDays(todayIST(), 60)}
          whatsapp={s.whatsapp}
          responseTime={s.responseTime}
          workingDays={s.workingDays}
          blockedDates={s.blockedDates}
        />
        </div>
        <aside className="grid gap-5 lg:sticky lg:top-6" aria-label="About your consultation">
          <div className="booking-card p-6">
            <h2 className="h3">What happens next</h2>
            <ol className="mt-4 grid gap-4">
              {[
                ["We call to confirm", "A short call to check your requirement and your chosen time."],
                ["We shortlist partners", "Matched on service, locality, budget and availability."],
                ["You compare and decide", "Meet them, review proposals and choose, or walk away."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sand text-sm font-bold text-clay">{i + 1}</span>
                  <p><strong className="block font-semibold">{t}</strong><span className="text-muted">{d}</span></p>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-[1.75rem] bg-night p-6 text-white dark:border dark:border-line">
            <h2 className="h3 text-white">Your details stay yours</h2>
            <p className="mt-2 text-white/80">You're under no obligation to choose a partner. Your details are shared with a partner only after you agree.</p>
            {s.whatsapp && <a className="link mt-4 inline-block !text-soil" target="_blank" rel="noreferrer" href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`}>Prefer to chat? Message us on WhatsApp</a>}
          </div>
        </aside>
      </div>
      </div>
    </>
  );
}
