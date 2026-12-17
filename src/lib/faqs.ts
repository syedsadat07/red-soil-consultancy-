import type { Faq } from "@/components/Sections";
import type { Settings } from "./settings";

export function faqs(s: Settings): Faq[] {
  return [
    ["What does Red Soil do?", "Red Soil is a discovery and consultancy service for home interiors, renovation and real estate. You tell us what you need once, and we help you find suitable providers and take the next steps."],
    ["Is Red Soil consultation really free?", `Yes. Red Soil does not charge you a consultancy fee. ${s.disclosure} Work you buy from a partner is quoted and billed separately.`],
    ["How does Red Soil select partner brands?", "Before a partner appears on this site we record a signed agreement and permission to show the brand. A “Verified” badge appears only after we have checked business identity, references, service capability, coverage and the agreement."],
    ["Will my phone number be shared with partners?", "Not unless you agree. We tell you which partners we suggest, and share your details only with the ones you approve."],
    ["Can I compare more than one brand?", "Yes. You can compare up to four published partners side by side on the Our Partners page, or ask our team to help you choose."],
    ["Does Red Soil do the renovation or interior work itself?", "No. Red Soil connects you with service providers who carry out the work. The scope, quotation, payments and warranty are agreed with the provider you choose."],
    ["Does Red Soil support me after I choose a partner?", "Yes, where agreed. We can help with coordination, follow-ups and feedback through to handover."],
    ["Which locations are currently served?", s.serviceAreas
      ? `We are serving these areas: ${s.serviceAreas}. You can still send an enquiry from elsewhere, and we will tell you honestly whether we can help.`
      : "We are launching in Bengaluru. Send us your area and we will tell you honestly whether we have a suitable partner there."],
  ];
}
