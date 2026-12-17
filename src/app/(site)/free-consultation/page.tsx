import type { Metadata } from "next";
import { EnquiryForm } from "@/components/EnquiryForm";
import { SERVICE_FORM, SERVICE_IDS, type ServiceId } from "@/lib/options";
import { publicPartners } from "@/lib/partners";
import { getSettings } from "@/lib/settings";
import { addDays, todayIST } from "@/lib/slots";

export const metadata: Metadata = {
  title: "Start your project",
  description: "Tell Red Soil about your interiors, renovation or property requirement.",
  alternates: { canonical: "/free-consultation" },
};

type Search = Promise<Record<string, string | string[] | undefined>>;
const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function FreeConsultation({ searchParams }: { searchParams: Search }) {
  const [q, s] = await Promise.all([searchParams, getSettings()]);
  const service = SERVICE_IDS.includes(str(q.service) as ServiceId) ? (str(q.service) as ServiceId) : "";
  const scope = service && SERVICE_FORM[service].scopes?.includes(str(q.scope)) ? [str(q.scope)] : [];
  const partner = str(q.partner) ? (await publicPartners()).find((p) => p.slug === str(q.partner)) : undefined;

  return (
    <div className="bg-ivory">
      <div className="wrap grid gap-8 py-10 lg:grid-cols-[1fr_1.6fr] lg:py-14">
        <div>
          <h1 className="h1">Start your project</h1>
          <p className="lead mt-3">Share a few details about your requirement. Our team will understand your needs and help you find the right connection.</p>
          {partner && (
            <p className="card mt-5 p-4">You're asking about <strong>{partner.brand_name}</strong>. We'll confirm with you before sharing any details with them.</p>
          )}
          <p className="mt-5 hidden max-w-sm text-muted lg:block">You're under no obligation to choose a partner. Your details are shared with a partner only after you agree.</p>
        </div>
        <EnquiryForm
          initialService={service}
          initialScope={scope}
          book={str(q.book) === "1"}
          partner={partner?.slug ?? ""}
          slotBooking={s.slotBooking}
          minDate={todayIST()}
          maxDate={addDays(todayIST(), 60)}
          whatsapp={s.whatsapp}
          responseTime={s.responseTime}
        />
      </div>
    </div>
  );
}
