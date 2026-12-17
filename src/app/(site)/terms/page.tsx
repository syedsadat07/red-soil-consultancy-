import type { Metadata } from "next";
import { LegalDraft } from "@/components/LegalDraft";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Terms & Conditions", alternates: { canonical: "/terms" } };

export default async function Terms() {
  const s = await getSettings();
  return (
    <article className="wrap section prose-page">
      <h1 className="h1">Terms &amp; Conditions</h1>
      <LegalDraft reviewed={s.legalReviewed} />
      <h2>What the service is</h2>
      <p>{s.businessName} helps you discover and connect with providers of home interiors, renovation and real estate services. It does not itself carry out interior or construction work.</p>
      <h2>Fees</h2>
      <p>{s.disclosure} Anything you buy from a provider is agreed and paid for under your contract with that provider.</p>
      <h2>Your responsibilities</h2>
      <ul><li>Give accurate details about yourself and your requirement.</li><li>Review each provider's scope, quotation, payment milestones and warranty before you agree.</li><li>Verify property titles, approvals and legal terms with qualified professionals.</li></ul>
      <h2>Partner responsibilities</h2>
      <p>Providers are responsible for their quotations, workmanship, timelines, warranties and compliance with the law.</p>
      <h2>Limitations</h2>
      <p>Price ranges and timelines on this site are indicative and not an offer. A consultation request is not confirmed until our team confirms it. Service is not available in every location.</p>
      <h2>Complaints</h2>
      <p>If something goes wrong with a connection we made, tell us with your reference number and we will help raise it with the provider.</p>
    </article>
  );
}
