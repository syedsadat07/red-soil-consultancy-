// Every fixed choice list in one place. Safe to import from client code.
// The per-service booking questions live in booking.ts.

export const SERVICES = [
  { id: "home-interiors", label: "Home Interiors", short: "Modular kitchens, wardrobes and full-home interiors.", href: "/home-interiors" },
  { id: "home-renovation", label: "Home Renovation", short: "Kitchen, bathroom, painting, civil and electrical work.", href: "/home-renovation" },
  { id: "buy-property", label: "Buy a Property", short: "Homes, commercial space or land that fits your brief.", href: "/real-estate#buy" },
  { id: "sell-property", label: "Sell a Property", short: "Help selling a residential, commercial or land asset.", href: "/real-estate#sell" },
] as const;

export type ServiceId = (typeof SERVICES)[number]["id"];
export const SERVICE_IDS = SERVICES.map((s) => s.id) as [ServiceId, ...ServiceId[]];
export const serviceLabel = (id: string | null | undefined) => SERVICES.find((s) => s.id === id)?.label ?? id ?? "Not provided";

/** What customers can ask for today. "Sell a Property" is withdrawn; it stays above so older enquiries still read correctly. */
export const OFFERED_SERVICES = SERVICES.filter(
  (s): s is Exclude<(typeof SERVICES)[number], { id: "sell-property" }> => s.id !== "sell-property",
);
export type OfferedServiceId = (typeof OFFERED_SERVICES)[number]["id"];
export const OFFERED_SERVICE_IDS = OFFERED_SERVICES.map((s) => s.id) as [OfferedServiceId, ...OfferedServiceId[]];

/** Older answers, kept so leads taken before the per-service forms still validate and display. */
export const LEGACY_PROPERTY_TYPES = ["1 BHK", "2 BHK", "3 BHK", "4 BHK / Villa", "Commercial Property", "Plot / Land"] as const;
export const LEGACY_BUDGETS = ["Below ₹3 Lakhs", "₹3–5 Lakhs", "₹5–10 Lakhs", "₹10–20 Lakhs", "₹20–30 Lakhs", "Above ₹30 Lakhs", "Not decided"] as const;

/** What each service's customer can ask for. The same words are the partner "services", so the two can be matched. */
export const INTERIOR_SCOPES = ["Complete Home Interiors", "Modular Kitchen", "Wardrobes", "Living Room", "Bedroom Interiors", "False Ceiling", "TV Unit", "Lighting", "Furniture", "Other"] as const;
export const RENOVATION_SCOPES = ["Kitchen Renovation", "Bathroom Renovation", "Complete Home Renovation", "Painting", "Electrical Work", "Plumbing Work", "Flooring & Tiling", "Civil Work", "False Ceiling", "Waterproofing", "Other"] as const;

export const STYLES = ["Modern", "Contemporary", "Minimalist", "Traditional", "Luxury", "Not Sure"] as const;
export const LIFESTYLE = ["Children at home", "Elderly residents", "Pets", "Accessibility needs", "Lots of storage", "Low maintenance", "Vastu preference", "Sustainable materials"] as const;
export const BUDGET_FLEX = ["Fixed", "Somewhat flexible", "Open to guidance"] as const;

export const TIME_PREFERENCES = ["Morning (10am–12pm)", "Afternoon (12–4pm)", "Evening (4–7pm)"] as const;

export const CONSENT_VERSION = "2026-12-v2";
export const CONSENT_TEXT =
  "I agree that Red Soil may contact me about this enquiry and may send my project brief, without my name, phone number or email, to suitable partner studios. My contact details go to a studio only when I choose to share them. I have read the Privacy Policy.";

/** The enquiry lifecycle, in the order a typical enquiry moves through it. */
export const LEAD_STATUSES = [
  "New Enquiry",
  "Contact Pending",
  "Contacted",
  "Not Reachable",
  "Requirement Verified",
  "Partner Matching",
  "Partner Shortlisted",
  "Awaiting Customer Approval",
  "Partner Assigned",
  "Consultation Scheduled",
  "Consultation Completed",
  "Proposal Shared",
  "Negotiation",
  "Converted",
  "Lost",
  "Cancelled",
  "Invalid Enquiry",
  "Closed",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

/** Finished enquiries: they leave follow-up lists and the "open lead" duplicate check. */
export const CLOSED_STATUSES = ["Lost", "Cancelled", "Invalid Enquiry", "Closed"] as const;
/** Statuses reached before anyone has tried to reach the customer. */
export const NOT_YET_CONTACTED = ["New Enquiry", "Contact Pending", "Invalid Enquiry"] as const;
/** Statuses that mean the requirement has been checked with the customer. */
export const QUALIFIED_STATUSES = [
  "Requirement Verified", "Partner Matching", "Partner Shortlisted", "Awaiting Customer Approval", "Partner Assigned",
  "Consultation Scheduled", "Consultation Completed", "Proposal Shared", "Negotiation", "Converted",
] as const;
export const CONVERTED_STATUS = "Converted";
/** A reason is recorded when an enquiry ends in one of these. */
export const REASON_STATUSES = ["Lost", "Cancelled"] as const;
/** For fixed SQL lists. Only ever pass the constants above. */
export const sqlList = (values: readonly string[]) => values.map((v) => `'${v.replace(/'/g, "''")}'`).join(", ");

export const LOST_REASONS = [
  "Unreachable",
  "Out of coverage",
  "Budget mismatch",
  "Duplicate",
  "Customer postponed",
  "Customer not interested",
  "Cancelled by customer",
  "Chose another provider",
  "Unqualified",
  "Other",
] as const;

export const LEAD_SOURCES = [
  "Website enquiry",
  "Free consultation booking",
  "WhatsApp",
  "Phone call",
  "Meta / Facebook / Instagram",
  "Google",
  "Email",
  "Referral",
  "Offline event",
] as const;

export const ACTIVITY_TYPES = ["Note", "Call", "Message", "Site visit", "Customer feedback", "Issue / complaint"] as const;

export const APPOINTMENT_STATUSES = [
  "Requested",
  "Confirmed",
  "Reschedule Requested",
  "Rescheduled",
  "Completed",
  "Cancelled",
  "No Show",
] as const;

export const ROLES = {
  super_admin: "Super Admin",
  lead_executive: "Admin / Lead Executive",
  content_manager: "Content / Partner Manager",
  designer: "Partner studio (portal only)",
} as const;
export type Role = keyof typeof ROLES;

export const SPECIALITIES = ["Modern", "Minimal", "Contemporary", "Traditional", "Luxury", "Budget-friendly"] as const;
export const PARTNER_SERVICES: readonly string[] = [
  ...new Set([
    ...INTERIOR_SCOPES, ...RENOVATION_SCOPES,
    "Buyer representation", "Property listings", "Site visits and inspections",
  ]),
].filter((s) => s !== "Other");
export const PROJECT_TYPES = ["Apartment", "Villa", "Independent house", "Commercial"] as const;
export const PRICE_BASES = ["per square foot", "per room", "per project"] as const;
export const AGREEMENT_STATUSES = ["Not started", "In discussion", "Signed", "Ended"] as const;
export const VERIFICATION_CHECKS = [
  { id: "identity", label: "Identity and business details" },
  { id: "references", label: "References" },
  { id: "capability", label: "Service capability" },
  { id: "coverage", label: "Coverage and capacity" },
  { id: "credentials", label: "Credentials, where applicable" },
  { id: "agreement", label: "Agreement reviewed" },
] as const;
export const MAX_COMPARE = 4;
export const PARTNER_STATUSES = ["Pending Verification", "Verified", "Active", "Inactive", "Suspended"] as const;
/** Only partners in these statuses can be matched to a customer. */
export const MATCHABLE_PARTNER_STATUSES = ["Verified", "Active"] as const;
export const PARTNER_AVAILABILITY = ["Available", "Limited availability", "Not available"] as const;
export const CONSULT_MODES = ["Phone or video call", "Studio visit", "Home visit"] as const;
export const CONSULT_WINDOWS = ["Morning (10am–12pm)", "Afternoon (12–4pm)", "Evening (4–7pm)"] as const;

export const MOBILE_RE = /^[6-9]\d{9}$/;
/** Accepts "+91 98765 43210", "098765-43210" etc. and returns 10 digits. */
export function normaliseMobile(input: string) {
  let d = input.replace(/[\s\-().]/g, "").replace(/^\+91/, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
}
