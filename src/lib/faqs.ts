import type { Faq } from "@/components/Sections";
import type { Settings } from "./settings";

export function faqs(s: Settings): Faq[] {
  // Numbers and addresses saved in Admin → Settings are added to the "connect" answer.
  const direct = [s.whatsapp && `WhatsApp ${s.whatsapp}`, s.phone && `phone ${s.phone}`, s.email && `email ${s.email}`].filter(Boolean).join(", ");

  return [
    ["What does Red Soil do?", "Red Soil is an online consultancy for home interiors, renovation and real estate. Tell us what you need, and we connect you with suitable interior firms, designers and property options."],
    ["What do I get by coming to Red Soil?", "We suggest good interior firms, designers and properties in your region, matched to your requirement, location and budget. You explain your need once, instead of searching and calling around on your own."],
    ["What assurance does Red Soil give?", "We assist you until your site is handed over, including coordination and follow-up. Payments stay transparent: you agree the price and payment stages with your provider and pay under your own contract with them. We also support you in asking for additional discounts."],
    ["Does Red Soil charge any consultation fee?", `No. ${s.disclosure} Work or property you buy through a provider is quoted and paid for separately.`],
    ["How can I connect with Red Soil?", `Send an enquiry through this website, or reach us on WhatsApp, Instagram, Facebook or email.${direct ? ` You can contact us directly: ${direct}.` : ""}`],
    ["What details do I need to fill in?", "Choose your service, then tell us about your property, the work or property you need, your requirements, your area or address, your budget and when you would like to talk. Finish with your name and mobile number. Short questions guide you through each step."],
    ["What happens after I send my enquiry?", "The Red Soil team contacts you to confirm your requirement, then arranges a visit and assists you through it, so you can decide on the right solution."],
    ["How does Red Soil select partner brands?", "Before a partner appears on this site we record a signed agreement and permission to show the brand. A “Verified” badge appears only after we have checked business identity, references, service capability, coverage and the agreement."],
    ["Will my phone number be shared with partners?", "Not unless you agree. We tell you which partners we suggest, and share your details only with the ones you approve."],
    ["Does Red Soil do the renovation or interior work itself?", "No. Red Soil connects you with service providers who carry out the work. The scope, quotation, payments and warranty are agreed with the provider you choose."],  ];
}
