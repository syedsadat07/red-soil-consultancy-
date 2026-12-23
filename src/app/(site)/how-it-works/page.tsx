import type { Metadata } from "next";
import { Faqs, FinalCta, PageHead, Process } from "@/components/Sections";
import { Breadcrumbs, FaqData } from "@/components/StructuredData";
import { faqs } from "@/lib/faqs";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

const PAGE = {
  title: "How It Works: From First Enquiry to Handover",
  description: "See how Red Soil confirms your requirement, matches you with suitable partners in Bengaluru and supports you from first enquiry to handover.",
  path: "/how-it-works",
};
export const metadata: Metadata = pageMeta(PAGE);

export default async function HowItWorks() {
  const questions = faqs(await getSettings());
  return (
    <>
      <Breadcrumbs trail={[["How It Works", PAGE.path]]} />
      <PageHead title="From first enquiry to handover" intro="Explain your requirement once. You stay in control of who gets your details and whom you hire." />
      <Process heading="The five steps" />
      <section className="bg-ivory">
        <div className="wrap section grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="h3">What Red Soil does</h2>
            <ul className="mt-3 list-disc pl-5"><li>Understands and records your requirement</li><li>Shortlists suitable partners and explains why</li><li>Asks your permission before sharing your details</li><li>Coordinates consultations, visits and follow-ups</li></ul>
          </div>
          <div>
            <h2 className="h3">What your chosen provider does</h2>
            <ul className="mt-3 list-disc pl-5"><li>Measures, designs and quotes</li><li>Sets the scope, payment milestones and warranty with you</li><li>Carries out the work or the property service</li><li>Is responsible for the quality and timing of that work</li></ul>
          </div>
        </div>
      </section>
      <FaqData items={questions} />
      <Faqs items={questions} />
      <FinalCta />
    </>
  );
}
