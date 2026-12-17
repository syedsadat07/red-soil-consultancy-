// Every fixed choice list in one place. Safe to import from client code.

export const SERVICES = [
  { id: "home-interiors", label: "Home Interiors", short: "Modular kitchens, wardrobes and full-home interiors.", href: "/home-interiors" },
  { id: "home-renovation", label: "Home Renovation", short: "Kitchen, bathroom, painting, civil and electrical work.", href: "/home-renovation" },
  { id: "buy-property", label: "Buy a Property", short: "Homes, commercial space or land that fits your brief.", href: "/real-estate#buy" },
  { id: "sell-property", label: "Sell a Property", short: "Help selling a residential, commercial or land asset.", href: "/real-estate#sell" },
] as const;

export type ServiceId = (typeof SERVICES)[number]["id"];
export const SERVICE_IDS = SERVICES.map((s) => s.id) as [ServiceId, ...ServiceId[]];
export const serviceLabel = (id: string | null | undefined) => SERVICES.find((s) => s.id === id)?.label ?? id ?? "Not provided";

export const PROPERTY_TYPES = ["1 BHK", "2 BHK", "3 BHK", "4 BHK / Villa", "Commercial Property", "Plot / Land"] as const;

export const BUDGETS = [
  "Below ₹3 Lakhs",
  "₹3–5 Lakhs",
  "₹5–10 Lakhs",
  "₹10–20 Lakhs",
  "₹20–30 Lakhs",
  "Above ₹30 Lakhs",
  "Not decided",
] as const;

export const BUILD_STATUS = ["Ready for execution", "Possession received", "Under construction", "Planning stage"] as const;

/** Follow-up questions that change with the service chosen. */
export const SERVICE_FORM: Record<
  ServiceId,
  {
    propertyQuestion: string;
    propertyTypes: readonly string[];
    propertyRequired: boolean;
    statusQuestion: string;
    statuses: readonly string[];
    statusRequired: boolean;
    scopeQuestion?: string;
    scopes?: readonly string[];
    budgetQuestion: string;
    locationQuestion: string;
  }
> = {
  "home-interiors": {
    propertyQuestion: "What type of property is it?",
    propertyTypes: PROPERTY_TYPES.slice(0, 5),
    propertyRequired: true,
    statusQuestion: "Where is the project right now?",
    statuses: BUILD_STATUS,
    statusRequired: true,
    scopeQuestion: "What do you need designed?",
    scopes: ["Full home", "Modular kitchen", "Wardrobes", "Bedrooms", "Living room"],
    budgetQuestion: "What budget do you have in mind?",
    locationQuestion: "Where is the home?",
  },
  "home-renovation": {
    propertyQuestion: "What type of property is it?",
    propertyTypes: PROPERTY_TYPES.slice(0, 5),
    propertyRequired: true,
    statusQuestion: "Where is the project right now?",
    statuses: BUILD_STATUS,
    statusRequired: true,
    scopeQuestion: "What needs work?",
    scopes: ["Complete renovation", "Kitchen", "Bathroom", "Painting", "Civil work", "Electrical work"],
    budgetQuestion: "What budget do you have in mind?",
    locationQuestion: "Where is the property?",
  },
  "buy-property": {
    propertyQuestion: "What are you looking to buy?",
    propertyTypes: PROPERTY_TYPES,
    propertyRequired: true,
    statusQuestion: "When do you plan to buy?",
    statuses: ["Ready to buy now", "Within 6 months", "Just exploring"],
    statusRequired: false,
    budgetQuestion: "What is your purchase budget?",
    locationQuestion: "Where would you like to buy?",
  },
  "sell-property": {
    propertyQuestion: "What are you selling?",
    propertyTypes: PROPERTY_TYPES,
    propertyRequired: true,
    statusQuestion: "When do you plan to sell?",
    statuses: ["Ready to sell now", "Within 6 months", "Just exploring"],
    statusRequired: false,
    budgetQuestion: "What price do you expect?",
    locationQuestion: "Where is the property?",
  },
};

export const STYLES = ["Modern", "Contemporary", "Minimal", "Traditional", "Luxury", "Industrial", "Scandinavian", "Eclectic", "Not sure yet"] as const;
export const LIFESTYLE = ["Children at home", "Elderly residents", "Pets", "Accessibility needs", "Lots of storage", "Low maintenance", "Vastu preference", "Sustainable materials"] as const;
export const BUDGET_FLEX = ["Fixed", "Somewhat flexible", "Open to guidance"] as const;

export const TIME_PREFERENCES = ["Morning (10am–12pm)", "Afternoon (12–4pm)", "Evening (4–7pm)"] as const;

export const CONSENT_VERSION = "2026-12-v2";
export const CONSENT_TEXT =
  "I agree that Red Soil may contact me about this enquiry and may send my project brief, without my name, phone number or email, to suitable partner studios. My contact details go to a studio only when I choose to share them. I have read the Privacy Policy.";

export const LEAD_STATUSES = [
  "New",
  "Attempted Contact",
  "Contacted",
  "Qualified",
  "Partner Shortlisted",
  "Customer Approved",
  "Visit Scheduled",
  "Proposal Received",
  "Won",
  "Lost",
  "Handover",
  "Closed",
] as const;

export const LOST_REASONS = [
  "Unreachable",
  "Out of coverage",
  "Budget mismatch",
  "Duplicate",
  "Customer postponed",
  "Customer not interested",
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
export const PARTNER_SERVICES = [
  "Full home interiors",
  "Modular kitchen",
  "Wardrobes",
  "Bedrooms",
  "Living room",
  "Renovation",
  "Painting",
  "Civil and electrical",
  "Real estate assistance",
] as const;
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
