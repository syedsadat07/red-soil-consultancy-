import type { Metadata } from "next";
import Link from "next/link";
import { LegalDraft } from "@/components/LegalDraft";
import { Breadcrumbs } from "@/components/StructuredData";
import { CONSENT_VERSION } from "@/lib/options";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

const PAGE = {
  title: "Privacy Policy",
  description: "How Red Soil collects, uses, shares and protects your personal details, and the choices and rights you have.",
  path: "/privacy",
};
export const metadata: Metadata = pageMeta(PAGE);

export default async function Privacy() {
  const s = await getSettings();
  const contact = (
    <>
      {s.email ? <a className="link" href={`mailto:${s.email}`}>{s.email}</a> : "the contact details on our Contact page"}
      {s.phone && <> or <a className="link" href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a></>}
    </>
  );
  return (
    <article className="wrap section prose-page">
      <Breadcrumbs trail={[["Privacy Policy", PAGE.path]]} />
      <h1 className="h1">Privacy Policy</h1>
      <p className="text-muted">Last updated 20 December 2026 · Consent version {CONSENT_VERSION}</p>
      <LegalDraft reviewed={s.legalReviewed} />

      <div className="card mt-6 max-w-3xl p-5">
        <h2 className="!mt-0 !text-xl">In short</h2>
        <ul>
          <li>We ask only for what we need to understand your requirement and contact you.</li>
          <li>Your details go to a partner only after you agree to be connected with that partner.</li>
          <li>We never sell your personal details.</li>
          <li>You can see, correct or delete your details, or withdraw your consent, whenever you like.</li>
        </ul>
      </div>

      <h2>1. Who we are</h2>
      <p>
        This website is run by {s.businessName} (“Red Soil”, “we”, “us”). When you send us an enquiry, we decide why and how your personal details are used. Under India’s Digital Personal Data Protection Act, 2023 (the “DPDP Act”), that makes us the data fiduciary for those details, and you the data principal.
      </p>

      <h2>2. What this policy covers</h2>
      <p>
        This policy covers this website, the enquiry and consultation forms, your private project page, and the calls, messages and emails we exchange with you about your enquiry. It does not cover other websites that we link to, including the websites of our partners.
      </p>

      <h2>3. What we collect</h2>
      <h3 className="mt-4 font-semibold">Details you give us</h3>
      <ul>
        <li>Your name, mobile number and, if you give it, your email address.</li>
        <li>Your requirement: the service you want (interiors, renovation or buying a property), property type, what needs doing, project status, area or locality, city, PIN code, approximate size, budget and how firm it is, styles you like, and anything you want a designer or professional to plan around.</li>
        <li>Your preferred consultation date and time, or that you would rather have a call back.</li>
        <li>Anything you write in the message box.</li>
        <li>Files you choose to upload, such as floor plans, photographs or an existing quotation.</li>
        <li>Your consent: the wording you accepted, its version and the time you accepted it.</li>
      </ul>
      <h3 className="mt-4 font-semibold">Details collected as you use the site</h3>
      <ul>
        <li>How you reached us: campaign tags in the link you followed, the website that referred you and the first page you visited.</li>
        <li>Basic technical details that every web server receives, such as your IP address, browser type and the pages requested. We use these to keep the site running and secure, and to spot spam and misuse. We also use signals such as how quickly a form is filled and the number of requests from one address to block automated abuse.</li>
        <li>Unfinished form answers, which stay in your browser for the current visit so that you do not lose them. Your name, mobile number, email and message are deliberately not saved there.</li>
      </ul>
      <h3 className="mt-4 font-semibold">Details from other people</h3>
      <p>If a partner or one of our team records something about your project, such as a meeting outcome or a quotation, it is added to your project record.</p>

      <h2>4. Why we use your details</h2>
      <ul>
        <li>To contact you about your enquiry, confirm or reschedule a consultation, and understand your requirement.</li>
        <li>To shortlist suitable partners and, once you agree, introduce you to them and share your brief.</li>
        <li>To give you a private project page where you can follow your brief, compare proposals and request meetings.</li>
        <li>To follow up after meetings and handle any complaint or question you raise.</li>
        <li>To understand which of our campaigns and pages bring enquiries, so that we can improve the service.</li>
        <li>To keep the site safe, prevent fraud and spam, and meet our legal obligations.</li>
      </ul>
      <p>We rely on your consent for the above. You give it when you tick the consent box on the enquiry form. Where the law allows us to use details without consent, for example to comply with a legal obligation, we do so only to that extent.</p>

      <h2>5. Who sees your details</h2>
      <ul>
        <li><strong>Red Soil staff</strong> who need them to handle your enquiry.</li>
        <li><strong>Partners</strong> (design studios, renovation providers and property professionals) receive your name, contact details and project brief only after you have agreed to be connected with that partner. A partner you are connected with may contact you and use your details to respond to your project. Partners are responsible for how they handle details after you are connected.</li>
        <li><strong>Service providers</strong> that work for us, such as those that host this website, store its data, send or deliver messages and emails, or help us measure how the site is used. They may use your details only to provide their service to us.</li>
        <li><strong>Authorities and advisers</strong> where we are required by law, court order or a lawful request, or need advice to protect our rights.</li>
        <li><strong>A successor</strong>, if our business is merged, sold or reorganised, on terms that keep your details protected.</li>
      </ul>
      <p>We do not sell your personal details.</p>

      <h2>6. Our commercial relationships</h2>
      <p>{s.disclosure}</p>

      <h2>7. Cookies and similar storage</h2>
      <p>
        The site stores a few things in your browser: the campaign source that brought you here, and your unfinished form answers for the current visit. These are held in session storage and disappear when you close the tab.
        {s.ga4Id
          ? " We also use Google Analytics, which sets cookies to measure how the site is used, such as which pages are visited and which buttons are pressed. This information is collected in a form that does not name you. You can block these cookies in your browser settings, and the site will still work."
          : " We do not currently use advertising or analytics cookies."}
      </p>

      <h2>8. How long we keep your details</h2>
      <p>
        We keep your details for as long as we need them to handle your enquiry, support any project you go ahead with, deal with queries or complaints, and meet legal, accounting and dispute-resolution requirements. After that we delete them or remove anything that identifies you. If you withdraw consent or ask us to erase your details, we will do so unless the law requires us to keep something, and we will tell you if that is the case.
      </p>

      <h2>9. Keeping your details safe</h2>
      <p>
        We use reasonable security safeguards. Access to enquiries is limited to people who need it, uploaded files are served through links that expire, and your project page can be opened only with its private link. No system is completely secure, so please keep your project page link to yourself: anyone who has it can see your project. If you think a link has been shared by mistake, tell us and we will replace it.
      </p>

      <h2>10. Where your details are processed</h2>
      <p>Some of our service providers may store or process details on servers outside India. Where that happens, we use providers that apply appropriate safeguards, and we do not transfer details to any country the Government of India has restricted.</p>

      <h2>11. Your rights</h2>
      <p>Under the DPDP Act, you may:</p>
      <ul>
        <li>ask for a summary of the personal details we hold about you and how they are used;</li>
        <li>ask us to correct inaccurate or incomplete details, or to update them;</li>
        <li>ask us to erase your details when they are no longer needed for the purpose you gave them;</li>
        <li>withdraw your consent at any time, which is as easy as it was to give. Withdrawing does not affect what we did before you withdrew;</li>
        <li>complain to us about how your details are handled; and</li>
        <li>nominate another person to exercise these rights for you if you die or become unable to do so.</li>
      </ul>
      <p>
        To use any of these rights, contact us at {contact}, and quote your reference number if you have one. We may need to confirm that you are the person the details belong to before we act. We aim to answer within 30 days. If you are not satisfied with our reply, you may complain to the Data Protection Board of India once it is operating.
      </p>

      <h2>12. Children</h2>
      <p>This site is for adults. We do not knowingly collect details from anyone under 18. If you believe a child has sent us details without a parent’s or guardian’s consent, contact us and we will delete them.</p>

      <h2>13. Links to other sites</h2>
      <p>This site may link to partner websites and social media pages. We do not control them and are not responsible for their privacy practices. Please read their policies before you share details.</p>

      <h2>14. Changes to this policy</h2>
      <p>
        We may update this policy as our service or the law changes. The date at the top shows when it last changed. If a change affects how we use details you have already given, we will ask for your consent again where the law requires it.
      </p>

      <h2>15. Contact and grievances</h2>
      <p>
        Questions, requests and complaints about your personal details go to our grievance contact at {contact}.
        {s.address && <> You can also write to us at: <span className="whitespace-pre-line">{s.address}</span></>}
      </p>
      <p>
        Read our <Link className="link" href="/terms">Terms &amp; Conditions</Link>, or <Link className="link" href="/contact">contact us</Link>.
      </p>
    </article>
  );
}
