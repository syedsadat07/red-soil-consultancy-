import type { Metadata } from "next";
import { FinalCta, PageHead, Strengths } from "@/components/Sections";
import { Breadcrumbs } from "@/components/StructuredData";
import { pageMeta } from "@/lib/seo";

const PAGE = {
  title: "About Us: Home and Property Consultancy in Bengaluru",
  description: "Red Soil is a home improvement and real estate consultancy, starting in Bengaluru, that helps you find the right provider through one point of contact.",
  path: "/about",
};
export const metadata: Metadata = pageMeta(PAGE);

export default function About() {
  return (
    <>
      <Breadcrumbs trail={[["About Red Soil", PAGE.path]]} />
      <PageHead title="One point of contact for your home and property" intro="Red Soil is a home improvement and real estate consultancy, starting in Bengaluru." />
      <div className="wrap section prose-page">
        <h2>Why we exist</h2>
        <p>People planning interiors, a renovation or a property decision often repeat the same details to designer after designer and broker after broker, without knowing whom to trust. We want you to explain it once.</p>
        <h2>Our mission</h2>
        <p>To be the trusted first point of contact before you choose an interior brand, renovate a home or make a property decision.</p>
        <h2>What we hold ourselves to</h2>
        <ul>
          <li>We share your details only with partners you approve.</li>
          <li>We call a partner verified only after recording the checks.</li>
          <li>We label paid placement and tell you about commercial relationships.</li>
          <li>We treat prices as indicative until a provider has quoted your project.</li>
        </ul>
        <h2>Where we work</h2>
        <p>Bengaluru (Bangalore) comes first. We will add areas and cities as we have capable partners and the capacity to support you there.</p>
      </div>
      <Strengths />
      <FinalCta />
    </>
  );
}
