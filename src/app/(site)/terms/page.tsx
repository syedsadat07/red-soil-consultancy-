import type { Metadata } from "next";
import Link from "next/link";
import { LegalDraft } from "@/components/LegalDraft";
import { Breadcrumbs } from "@/components/StructuredData";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

const PAGE = {
  title: "Terms & Conditions",
  description: "The terms on which Red Soil connects you with home interiors, renovation and real estate providers.",
  path: "/terms",
};
export const metadata: Metadata = pageMeta(PAGE);

export default async function Terms() {
  const s = await getSettings();
  const contact = (
    <>
      {s.email ? <a className="link" href={`mailto:${s.email}`}>{s.email}</a> : <Link className="link" href="/contact">our Contact page</Link>}
      {s.phone && <> or <a className="link" href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a></>}
    </>
  );
  return (
    <article className="wrap section prose-page">
      <Breadcrumbs trail={[["Terms & Conditions", PAGE.path]]} />
      <h1 className="h1">Terms &amp; Conditions</h1>
      <p className="text-muted">Last updated 20 December 2026</p>
      <LegalDraft reviewed={s.legalReviewed} />

      <div className="card mt-6 max-w-3xl p-5">
        <h2 className="!mt-0 !text-xl">In short</h2>
        <ul>
          <li>Red Soil introduces you to providers. We do not carry out the work, and your contract is with the provider you choose.</li>
          <li>You pay Red Soil no consultancy fee. Our commercial relationships with partners are disclosed.</li>
          <li>Prices and timelines on this site are indicative. A consultation is confirmed only when we confirm it.</li>
          <li>Always check scope, payment milestones, warranties and, for property, titles and approvals, before you commit.</li>
        </ul>
      </div>

      <h2>1. About these terms</h2>
      <p>
        These terms apply when you use this website and the services offered through it by {s.businessName} (“Red Soil”, “we”, “us”). By using the site, sending an enquiry or booking a consultation, you agree to them. If you do not agree, please do not use the site. Our <Link className="link" href="/privacy">Privacy Policy</Link> explains how we handle your personal details and forms part of these terms.
      </p>

      <h2>2. What Red Soil does</h2>
      <p>
        Red Soil is an introduction and coordination service for home interiors, home renovation, and buying property. You tell us what you need, we help you find suitable partners, and we help arrange consultations, site visits and next steps.
      </p>
      <p>
        Red Soil is not itself an interior designer, contractor or builder, and does not carry out interior or construction work. Unless we tell you otherwise in writing, we are not your real estate broker, agent, valuer, lawyer, architect, engineer or financial adviser, and nothing on this site is professional advice of that kind.
      </p>

      <h2>3. Who can use the service</h2>
      <p>You must be at least 18 years old and able to enter a binding contract under Indian law. If you are enquiring for a company or on behalf of someone else, you confirm that you are allowed to do so.</p>

      <h2>4. Fees and our commercial relationships</h2>
      <p>{s.disclosure}</p>
      <p>Anything you buy from a provider is agreed and paid for under your own contract with that provider. Please do not pay a provider through Red Soil unless we have told you in writing that we are collecting that payment.</p>

      <h2>5. Enquiries and consultations</h2>
      <ul>
        <li>Sending an enquiry does not create any obligation for you to choose a partner, and none for us to find one in every location or for every budget.</li>
        <li>Choosing a date and time is a request. A consultation is confirmed only when our team confirms it with you. We may suggest another time if the one you chose is not available.</li>
        <li>Please tell us as early as you can if you need to change or cancel a consultation, so that the time can be offered to someone else. There is no charge for a consultation with Red Soil.</li>
        <li>We serve Bengaluru first. We will tell you honestly if we cannot help in your area.</li>
      </ul>

      <h2>6. Partners and your contract with them</h2>
      <p>
        Partners are independent businesses. They are responsible for their quotations, designs, workmanship, materials, timelines, warranties, insurance, licences and compliance with the law. When we describe a partner as verified, we mean that we have recorded certain checks, which are shown on the partner’s listing. It is not a guarantee of quality, price or outcome.
      </p>
      <p>
        Partners are listed alphabetically and the list is not a ranking. Paid placement is always labelled Sponsored and is not an independent recommendation. Before you agree to anything, read the provider’s scope of work, quotation, payment milestones, cancellation terms and warranty, and get them in writing.
      </p>

      <h2>7. Real estate</h2>
      <p>
        Property listings, descriptions, prices and availability come from owners and property professionals and can change without notice. We do not value property or give legal opinions. Before any transaction, check the title, ownership documents, approvals, encumbrances, taxes and registration, including the project’s RERA registration where it applies, with a qualified professional. Do not pay any token or advance on the strength of anything on this site alone.
      </p>

      <h2>8. Your responsibilities</h2>
      <p>You agree to:</p>
      <ul>
        <li>give accurate and current details about yourself and your requirement;</li>
        <li>use the site only for lawful purposes and not to send spam, false enquiries or abusive messages;</li>
        <li>not try to disrupt or gain unauthorised access to the site, its data or other users’ project pages, and not use automated tools to scrape or overload it;</li>
        <li>upload only files you have the right to share, such as your own floor plans, photographs and quotations, and nothing unlawful or harmful; and</li>
        <li>keep your private project page link to yourself, because anyone who has it can see your project.</li>
      </ul>

      <h2>9. Files and information you give us</h2>
      <p>You keep ownership of what you send us. You allow Red Soil to store it and to share it with partners you have agreed to be connected with, for the purpose of responding to your project. We may remove content that breaks these terms.</p>

      <h2>10. Prices, timelines and site content</h2>
      <p>
        Price ranges, timelines and examples shown on this site are indicative and are not an offer. A final quotation depends on scope, materials, measurements and site conditions, and comes from the provider. Photographs on this site are illustrative and may show work or spaces that are not those of our partners.
      </p>

      <h2>11. Our content</h2>
      <p>The Red Soil name, logo, text, design and software on this site belong to us or our licensors and are protected by law. You may view the site and print pages for your own personal use, but you may not copy, sell or reuse our content for other purposes without our written permission.</p>

      <h2>12. Links to other websites</h2>
      <p>The site may link to websites that we do not run. We are not responsible for their content or practices.</p>

      <h2>13. No warranty</h2>
      <p>
        We work to keep the site accurate and available, but it is provided “as is”. We do not promise that it will always be available, error-free or free of harmful components, or that any introduction will lead to a project, a particular price or a particular result.
      </p>

      <h2>14. Limit of our responsibility</h2>
      <p>
        To the fullest extent the law allows, Red Soil is not responsible for loss or damage arising from work, goods or services supplied by a partner or any other third party, from your decision to use them, or from information you rely on from the site. Our total responsibility to you for any claim connected with the service is limited to the amount you have paid to Red Soil for it, which is usually nothing. Nothing in these terms limits any right you have under the Consumer Protection Act, 2019 or any other law that cannot be limited, or our responsibility for fraud or for death or personal injury caused by our negligence.
      </p>

      <h2>15. Suspending or ending access</h2>
      <p>We may suspend or stop your use of the site or service if you break these terms or misuse the site. You can stop using it at any time, and you can ask us to delete your details as described in the Privacy Policy.</p>

      <h2>16. Complaints</h2>
      <p>
        If something goes wrong with a connection we made, tell us at {contact} with your reference number. We will look into it, help raise it with the provider and keep you updated. We cannot decide a dispute between you and a provider, and we are not a party to your contract with them.
      </p>

      <h2>17. Changes to these terms</h2>
      <p>We may change these terms from time to time. The date at the top shows when they last changed. Using the site after a change means you accept the updated terms.</p>

      <h2>18. Governing law and courts</h2>
      <p>These terms are governed by the laws of India. Subject to any right you have as a consumer to go to another forum, the courts at Bengaluru, Karnataka have exclusive jurisdiction over any dispute about them.</p>

      <h2>19. Contact</h2>
      <p>
        {s.businessName}{s.address && <>, <span className="whitespace-pre-line">{s.address}</span></>}. Email or call {contact}.
      </p>
    </article>
  );
}
