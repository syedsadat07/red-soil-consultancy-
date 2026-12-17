import type { Metadata } from "next";
import { LegalDraft } from "@/components/LegalDraft";
import { CONSENT_VERSION } from "@/lib/options";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default async function Privacy() {
  const s = await getSettings();
  return (
    <article className="wrap section prose-page">
      <h1 className="h1">Privacy Policy</h1>
      <p>Version {CONSENT_VERSION}</p>
      <LegalDraft reviewed={s.legalReviewed} />
      <h2>Who we are</h2>
      <p>{s.businessName} operates this website and decides how the personal details you send through it are used.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Your name, mobile number and, if you give it, email address.</li>
        <li>Your requirement: service, property type, location and PIN code, budget, project status, message and consultation time.</li>
        <li>How you reached us: campaign tags, referring site and the first page you visited.</li>
        <li>Your consent, the wording you accepted and when.</li>
      </ul>
      <h2>Why we use it</h2>
      <p>To contact you about your enquiry, arrange consultations, suggest suitable partners, follow up, and understand which of our campaigns bring enquiries.</p>
      <h2>Who sees it</h2>
      <p>Authorised Red Soil staff. A partner service provider receives your details only after you have agreed to be connected with that partner. Companies that host this website, store its data or deliver our messages process it on our behalf. We do not sell your details.</p>
      <h2>Commercial relationships</h2>
      <p>{s.disclosure}</p>
      <h2>Storage in your browser</h2>
      <p>We keep your campaign source and unfinished form answers in your browser for the current visit.{s.ga4Id && " We also use Google Analytics, which sets cookies to measure how the site is used."}</p>
      <h2>How long we keep it</h2>
      <p>For as long as needed to handle your enquiry and meet our legal and business obligations, after which we delete or anonymise it.</p>
      <h2>Your choices</h2>
      <p>You may ask to see, correct or delete your details, or withdraw consent, by {s.email ? <>writing to <a className="link" href={`mailto:${s.email}`}>{s.email}</a></> : "telling our team member or sending a message through the enquiry form with your reference number"}.</p>
    </article>
  );
}
