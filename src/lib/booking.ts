// The four booking forms. All services share one seven-step flow (Service, Property, Location,
// Budget, Preferences, Consultation, Your details); the questions in steps 2 to 5 and the
// consultation types change with the service. Plain data and pure functions, so the browser form,
// the server and the admin screens all read the same definitions. Safe to import from client code.
import {
  BUDGET_FLEX, INTERIOR_SCOPES, LEGACY_BUDGETS, LEGACY_PROPERTY_TYPES, LIFESTYLE, RENOVATION_SCOPES, SERVICE_IDS, STYLES, type ServiceId,
} from "./options.ts";

export type Question = {
  key: string;
  label: string;
  kind: "single" | "multi" | "text" | "longtext" | "number" | "date";
  options?: readonly string[];
  required?: boolean;
  hint?: string;
  placeholder?: string;
  maxLength?: number;
};

type Details = Record<string, string | string[]>;

/** Answers that have their own column on the lead. Everything else lives in `details`. */
const ROOT_ARRAYS = ["scope", "styles", "lifestyle"] as const;
const ROOT_TEXT = ["propertyType", "projectStatus", "areaSqft"] as const;

export type AnswerSource = {
  propertyType?: string; projectStatus?: string; areaSqft?: string;
  scope?: string[]; styles?: string[]; lifestyle?: string[];
  details?: Details;
};

export type Upload = { kind: "photo" | "document"; label: string; hint: string; max: number };

export type ServiceConfig = {
  property: { heading: string; questions: Question[] };
  location: { heading: string; localityLabel: string; multi: boolean; pinRequired: boolean; address: "none" | "optional" | "required"; altLocation: boolean };
  budget: { heading: string; label: string; bands: readonly string[]; extra: Question[] };
  prefs: { heading: string; questions: Question[] };
  uploads: Upload[];
  consultTypes: readonly string[];
};

// ----- shared pieces -------------------------------------------------------------------------

const AREA_HOME = ["Below 1,000 sq.ft.", "1,000–1,500 sq.ft.", "1,500–2,000 sq.ft.", "2,000–3,000 sq.ft.", "Above 3,000 sq.ft."] as const;
const AREA_RENO = ["Below 500 sq.ft.", "500–1,000 sq.ft.", "1,000–1,500 sq.ft.", "1,500–2,500 sq.ft.", "Above 2,500 sq.ft."] as const;
const PROPERTY_KINDS = ["Apartment / Flat", "Independent House", "Villa", "Residential Plot", "Commercial Property", "Agricultural Land"] as const;

export const BUDGET_BANDS = {
  interiors: ["Below ₹3 Lakhs", "₹3–5 Lakhs", "₹5–8 Lakhs", "₹8–12 Lakhs", "₹12–20 Lakhs", "₹20 Lakhs+"],
  renovation: ["Below ₹1 Lakh", "₹1–3 Lakhs", "₹3–5 Lakhs", "₹5–10 Lakhs", "₹10–20 Lakhs", "₹20 Lakhs+"],
  property: ["Below ₹30 Lakhs", "₹30–50 Lakhs", "₹50–75 Lakhs", "₹75 Lakhs–₹1 Crore", "₹1–2 Crores", "Above ₹2 Crores"],
} as const;
export const CUSTOM_BUDGET = "Custom";

const requirements = (label: string, hint?: string): Question => ({ key: "requirements", label, kind: "longtext", maxLength: 1000, hint });

export const SERVICE_CONFIG: Record<ServiceId, ServiceConfig> = {
  "home-interiors": {
    property: {
      heading: "Tell us about the property",
      questions: [
        { key: "propertyType", label: "What type of property do you have?", kind: "single", required: true, options: ["Apartment / Flat", "Independent House", "Villa", "Duplex House", "Other"] },
        { key: "projectStatus", label: "What is the current property status?", kind: "single", required: true, options: ["Ready to Move In", "Under Construction", "Planning to Purchase", "Already Occupied"] },
        { key: "bedrooms", label: "How many bedrooms?", kind: "single", required: true, options: ["1 BHK", "2 BHK", "3 BHK", "4 BHK", "5+ BHK"] },
        { key: "areaBand", label: "What is the approximate property area?", kind: "single", required: true, options: AREA_HOME },
      ],
    },
    location: { heading: "Where is the home?", localityLabel: "Area or locality", multi: false, pinRequired: true, address: "optional", altLocation: false },
    budget: { heading: "What is your expected interior budget?", label: "Expected interior budget", bands: BUDGET_BANDS.interiors, extra: [] },
    prefs: {
      heading: "What are you looking for?",
      questions: [
        { key: "scope", label: "What interior services are you looking for?", kind: "multi", required: true, options: INTERIOR_SCOPES },
        { key: "styles", label: "Preferred interior style", kind: "single", options: STYLES },
        { key: "lifestyle", label: "Anything we should plan around?", kind: "multi", options: LIFESTYLE },
        requirements("Additional requirements"),
      ],
    },
    uploads: [{ kind: "photo", label: "Do you have a reference design? Upload images", hint: "JPG, PNG, WebP or PDF, up to 5 MB each.", max: 8 }],
    consultTypes: ["Phone Call", "Video Consultation", "In-Person Meeting", "Site Visit"],
  },

  "home-renovation": {
    property: {
      heading: "Tell us about the property",
      questions: [
        { key: "propertyType", label: "What type of property?", kind: "single", required: true, options: ["Apartment / Flat", "Independent House", "Villa", "Commercial Property", "Other"] },
        { key: "projectStatus", label: "What is the current condition?", kind: "single", required: true, options: ["New Property", "Partially Renovated", "Needs Complete Renovation", "Old Property"] },
        { key: "areaBand", label: "Approximate property size", kind: "single", required: true, options: AREA_RENO },
        { key: "occupied", label: "Is the property currently occupied?", kind: "single", required: true, options: ["Yes", "No"] },
      ],
    },
    location: { heading: "Where is the property?", localityLabel: "Area or locality", multi: false, pinRequired: true, address: "optional", altLocation: false },
    budget: { heading: "What is your renovation budget?", label: "Renovation budget", bands: BUDGET_BANDS.renovation, extra: [] },
    prefs: {
      heading: "What work do you need?",
      questions: [
        { key: "scope", label: "What renovation work do you require?", kind: "multi", required: true, options: RENOVATION_SCOPES },
        { key: "startDate", label: "Expected project starting date", kind: "date" },
        requirements("Describe your renovation requirements"),
      ],
    },
    uploads: [{ kind: "photo", label: "Existing property photos", hint: "JPG, PNG, WebP or PDF, up to 5 MB each.", max: 8 }],
    consultTypes: ["Phone Call", "Video Consultation", "Site Inspection", "In-Person Meeting"],
  },

  "buy-property": {
    property: {
      heading: "What are you looking to buy?",
      questions: [
        { key: "propertyType", label: "What type of property are you looking to purchase?", kind: "single", required: true, options: PROPERTY_KINDS },
        { key: "purpose", label: "What is your purpose?", kind: "single", required: true, options: ["Personal Use", "Investment", "Business Use"] },
        { key: "configuration", label: "Preferred configuration", kind: "single", required: true, options: ["1 BHK", "2 BHK", "3 BHK", "4 BHK", "Not Applicable"] },
        { key: "projectStatus", label: "Preferred property condition", kind: "single", required: true, options: ["Ready to Move", "Under Construction", "Resale Property", "Any"] },
      ],
    },
    location: { heading: "Where would you like to purchase?", localityLabel: "Preferred areas or localities", multi: true, pinRequired: false, address: "none", altLocation: true },
    budget: {
      heading: "What is your purchasing budget?",
      label: "Purchasing budget",
      bands: BUDGET_BANDS.property,
      extra: [{ key: "financing", label: "How will you finance the purchase?", kind: "single", required: true, options: ["Self-Funded", "Home Loan", "Loan Pre-Approved", "Not Decided"] }],
    },
    prefs: {
      heading: "What matters to you?",
      questions: [
        { key: "preferredSize", label: "Preferred property size", kind: "text", maxLength: 60, placeholder: "e.g. 1,200 to 1,500 sq.ft." },
        { key: "floor", label: "Preferred floor", kind: "text", maxLength: 40, placeholder: "e.g. Higher floors" },
        { key: "furnishing", label: "Furnishing", kind: "single", options: ["Furnished", "Semi-Furnished", "Unfurnished"] },
        { key: "parking", label: "Parking requirement", kind: "single", options: ["Required", "Not Required"] },
        { key: "gated", label: "Gated community preference", kind: "single", options: ["Preferred", "Not Required"] },
        { key: "possession", label: "Possession timeline", kind: "single", options: ["Immediately", "Within 3 Months", "Within 6 Months", "Within 1 Year", "Flexible"] },
        requirements("Other requirements"),
      ],
    },
    uploads: [],
    consultTypes: ["Phone Consultation", "Video Consultation", "Property Visit", "Meet a Property Consultant"],
  },

  "sell-property": {
    property: {
      heading: "Tell us about the property",
      questions: [
        { key: "propertyType", label: "What type of property do you want to sell?", kind: "single", required: true, options: PROPERTY_KINDS },
        { key: "projectStatus", label: "What is the current property status?", kind: "single", required: true, options: ["Ready to Move", "Under Construction", "Currently Rented", "Owner Occupied", "Vacant"] },
        { key: "areaSqft", label: "What is the approximate property size?", kind: "number", required: true, hint: "Area in sq.ft.", placeholder: "e.g. 1250" },
        { key: "age", label: "How old is the property?", kind: "single", required: true, options: ["Less than 1 Year", "1–5 Years", "5–10 Years", "10–20 Years", "Above 20 Years", "Not Applicable"] },
        { key: "ownership", label: "Are you the property owner?", kind: "single", required: true, options: ["Yes", "No", "Authorized Representative"] },
      ],
    },
    location: { heading: "Where is the property?", localityLabel: "Area or locality", multi: false, pinRequired: true, address: "required", altLocation: false },
    budget: { heading: "What is your expected selling price?", label: "Expected selling price", bands: BUDGET_BANDS.property, extra: [] },
    prefs: {
      heading: "About the sale",
      questions: [
        { key: "reason", label: "Reason for selling", kind: "text", maxLength: 120 },
        { key: "timeline", label: "Expected selling timeline", kind: "single", required: true, options: ["Immediately", "Within 1 Month", "Within 3 Months", "Within 6 Months", "Flexible"] },
        { key: "loanFree", label: "Is the property loan-free?", kind: "single", required: true, options: ["Yes", "No", "Loan Active"] },
        requirements("Additional information"),
      ],
    },
    uploads: [
      { kind: "photo", label: "Property photographs", hint: "JPG, PNG or WebP, up to 5 MB each.", max: 8 },
      { kind: "document", label: "Property documents", hint: "PDF or image, up to 5 MB each. Only Red Soil staff can open these. They are never sent to partners.", max: 4 },
    ],
    consultTypes: ["Phone Consultation", "Video Consultation", "Property Inspection", "Meet a Property Consultant"],
  },
};

export const SERVICE_STEPS = ["Service", "Property", "Location", "Budget", "Preferences", "Consultation", "Your details"] as const;

// ----- lookups used by other screens ---------------------------------------------------------

/** The scope options a service offers, for links like /free-consultation?service=...&scope=... */
export const scopeOptions = (service: ServiceId): readonly string[] =>
  SERVICE_CONFIG[service].prefs.questions.find((q) => q.key === "scope")?.options ?? [];

export type Prefill = { propertyType: string; budget: string; localities: string[] };

/** Answers carried in a link such as /free-consultation?service=buy-property&type=Villa&area=Hebbal&budget=...
 *  Only answers the service offers are kept; anything else in the address is ignored. */
export function prefillFrom(service: ServiceId, q: { type?: string; area?: string; budget?: string }): Prefill {
  const cfg = SERVICE_CONFIG[service];
  const types = cfg.property.questions.find((x) => x.key === "propertyType")?.options ?? [];
  const areas = (q.area ?? "").split(",").map((x) => x.trim().slice(0, 40)).filter(Boolean);
  return {
    propertyType: q.type && types.includes(q.type) ? q.type : "",
    budget: q.budget && cfg.budget.bands.includes(q.budget) ? q.budget : "",
    localities: cfg.location.multi ? [...new Set(areas)].slice(0, MAX_LOCALITIES) : [],
  };
}

const unique = (list: readonly string[]) => [...new Set(list)];
/** Every property type and budget ever accepted, for screens that edit or filter across services. */
export const ALL_PROPERTY_TYPES = unique([
  ...SERVICE_IDS.flatMap((s) => SERVICE_CONFIG[s].property.questions.find((q) => q.key === "propertyType")?.options ?? []),
  ...LEGACY_PROPERTY_TYPES,
]);
export const ALL_BUDGETS = unique([...Object.values(BUDGET_BANDS).flat(), ...LEGACY_BUDGETS]);
/** Budgets grouped by the service they belong to, for filters. */
export const BUDGET_GROUPS: [ServiceId, readonly string[]][] = [
  ["home-interiors", BUDGET_BANDS.interiors], ["home-renovation", BUDGET_BANDS.renovation],
  ["buy-property", BUDGET_BANDS.property],
];

// ----- reading and writing answers -----------------------------------------------------------

export function answer(v: AnswerSource, q: Question): string | string[] {
  if ((ROOT_ARRAYS as readonly string[]).includes(q.key)) {
    const list = (v[q.key as (typeof ROOT_ARRAYS)[number]] ?? []) as string[];
    return q.kind === "single" ? (list[0] ?? "") : list;
  }
  if ((ROOT_TEXT as readonly string[]).includes(q.key)) return v[q.key as (typeof ROOT_TEXT)[number]] ?? "";
  return v.details?.[q.key] ?? (q.kind === "multi" ? [] : "");
}

/** The change to apply to the form values when a question is answered. */
export function answerPatch(v: AnswerSource, q: Question, value: string | string[]): AnswerSource {
  if ((ROOT_ARRAYS as readonly string[]).includes(q.key)) {
    return { [q.key]: q.kind === "single" ? (value ? [value as string] : []) : (value as string[]) };
  }
  if ((ROOT_TEXT as readonly string[]).includes(q.key)) return { [q.key]: value as string };
  return { details: { ...(v.details ?? {}), [q.key]: value } };
}

/** One question's error, or undefined. */
export function checkQuestion(v: AnswerSource, q: Question): string | undefined {
  const value = answer(v, q);
  const empty = Array.isArray(value) ? value.length === 0 : !value.trim();
  if (empty) return q.required ? (q.kind === "single" || q.kind === "multi" ? "Choose an answer to continue." : "Fill this in to continue.") : undefined;
  if (q.kind === "single" || q.kind === "multi") {
    const picked = Array.isArray(value) ? value : [value];
    if (picked.some((p) => !q.options?.includes(p))) return "Choose from the listed options.";
  }
  if (q.kind === "number" && !/^[1-9]\d{1,5}$/.test((value as string).trim())) return "Enter a whole number, for example 1250.";
  if (q.kind === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(value as string)) return "Pick a valid date.";
  if ((q.kind === "text" || q.kind === "longtext") && (value as string).length > (q.maxLength ?? 120)) return `Keep this under ${q.maxLength ?? 120} characters.`;
  return undefined;
}

// ----- the answers that are not plain questions ---------------------------------------------

export const MAX_LOCALITIES = 5;
export const ADDRESS_LABEL = "Complete property address";

export function localitiesOf(v: AnswerSource & { locality?: string }): string[] {
  const list = v.details?.localities;
  return Array.isArray(list) ? list.map((x) => x.trim()).filter(Boolean) : [];
}

export const formatRupees = (digits: string) => `₹${Number(digits).toLocaleString("en-IN")}`;

/** The budget as stored on the lead: a listed band, or "Custom: ₹12,50,000". */
export function budgetText(budget: string, details: Details | undefined) {
  if (budget !== CUSTOM_BUDGET) return budget;
  const digits = String(details?.budgetCustom ?? "").replace(/\D/g, "");
  return digits ? `Custom: ${formatRupees(digits)}` : "";
}

/** Keys of `details` a service may hold. Anything else is dropped before saving. */
function detailKeys(cfg: ServiceConfig) {
  const keys = new Set(["localities", "altLocation", "address", "budgetCustom"]);
  for (const q of [...cfg.property.questions, ...cfg.budget.extra, ...cfg.prefs.questions]) {
    if (!(ROOT_ARRAYS as readonly string[]).includes(q.key) && !(ROOT_TEXT as readonly string[]).includes(q.key)) keys.add(q.key);
  }
  return keys;
}

/** Keeps only the answers this service asks for, and settles the derived fields. Runs on the server. */
export function normaliseAnswers<T extends AnswerSource & { service: ServiceId; budget: string; locality: string }>(v: T): T {
  const cfg = SERVICE_CONFIG[v.service];
  const allowed = detailKeys(cfg);
  const details: Details = {};
  for (const [key, value] of Object.entries(v.details ?? {})) {
    if (!allowed.has(key)) continue;
    const text = Array.isArray(value) ? value.map((x) => x.trim()).filter(Boolean) : value.trim();
    if (Array.isArray(text) ? text.length : text) details[key] = text;
  }
  let locality = v.locality.trim();
  if (cfg.location.multi) {
    const list = [...new Set(localitiesOf({ details }))].slice(0, MAX_LOCALITIES);
    if (list.length) details.localities = list;
    locality = list.join(", ");
  }
  const budget = budgetText(v.budget, details);
  if (v.budget === CUSTOM_BUDGET && details.budgetCustom) details.budgetCustom = String(details.budgetCustom).replace(/\D/g, "");
  if (v.budget !== CUSTOM_BUDGET) delete details.budgetCustom;
  return { ...v, details, locality, budget };
}

// ----- step by step errors -------------------------------------------------------------------

export type FieldErrors = Record<string, string>;

export function stepErrors(step: number, v: AnswerSource & {
  service?: string; locality?: string; city?: string; pin?: string; budget?: string; budgetFlex?: string;
  wantsAppointment?: boolean; date?: string; time?: string; timePreference?: string; consultType?: string;
}): FieldErrors {
  const e: FieldErrors = {};
  const cfg = SERVICE_IDS.includes(v.service as ServiceId) ? SERVICE_CONFIG[v.service as ServiceId] : undefined;
  if (step === 0 && !cfg) e.service = "Choose a service to continue.";
  if (!cfg) return e;
  const run = (questions: Question[]) => {
    for (const q of questions) {
      const problem = checkQuestion(v, q);
      if (problem) e[q.key] = problem;
    }
  };

  if (step === 1) run(cfg.property.questions);

  if (step === 2) {
    const loc = cfg.location;
    if (loc.multi) {
      if (!localitiesOf(v).length) e.localities = "Add at least one area or locality.";
    } else if (!v.locality?.trim()) e.locality = "Enter your area or locality.";
    if (!v.city?.trim()) e.city = "Enter your city.";
    const pin = v.pin?.trim() ?? "";
    if (pin ? !/^[1-9]\d{5}$/.test(pin) : loc.pinRequired) e.pin = "Enter a 6-digit PIN code.";
    const address = String(v.details?.address ?? "").trim();
    if (loc.address === "required" && !address) e.address = "Enter the complete property address.";
    if (address.length > 300) e.address = "Keep the address under 300 characters.";
    if (String(v.details?.altLocation ?? "").length > 120) e.altLocation = "Keep this under 120 characters.";
  }

  if (step === 3) {
    if (v.budget === CUSTOM_BUDGET) {
      if (!/^[1-9]\d{3,9}$/.test(String(v.details?.budgetCustom ?? "").replace(/\D/g, ""))) e.budgetCustom = "Enter an amount in rupees, for example 1250000.";
    } else if (!cfg.budget.bands.includes(v.budget ?? "")) {
      e.budget = "Choose a range, or enter your own amount.";
    }
    run(cfg.budget.extra);
    if (v.budgetFlex && !(BUDGET_FLEX as readonly string[]).includes(v.budgetFlex)) e.budgetFlex = "Choose one of the listed options.";
  }

  if (step === 4) run(cfg.prefs.questions);

  if (step === 5 && v.wantsAppointment) {
    if (!v.consultType || !cfg.consultTypes.includes(v.consultType)) e.consultType = "Choose how you would like to consult.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date ?? "")) e.date = "Pick a date for your consultation.";
    if (!v.time && !v.timePreference) e.time = "Pick a time that suits you.";
  }
  return e;
}

// ----- showing answers back -----------------------------------------------------------------

/** Labelled answers held in `details`, in the order they were asked. Partners never see the property address. */
export function detailFacts(service: string, details: Details | undefined, viewer: "staff" | "partner" | "customer"): [string, string][] {
  if (!SERVICE_IDS.includes(service as ServiceId) || !details) return [];
  const cfg = SERVICE_CONFIG[service as ServiceId];
  const partnerView = viewer === "partner";
  const out: [string, string][] = [];
  const text = (value: string | string[] | undefined) => (Array.isArray(value) ? value.join(", ") : value ?? "");
  const push = (label: string, value: string | string[] | undefined, staffOnlyAnswer = false) => {
    if (text(value) && !(staffOnlyAnswer && partnerView)) out.push([label, text(value)]);
  };
  const fromDetails = (questions: Question[]) => {
    for (const q of questions) {
      if ((ROOT_ARRAYS as readonly string[]).includes(q.key) || (ROOT_TEXT as readonly string[]).includes(q.key)) continue;
      push(q.label, details[q.key]);
    }
  };
  fromDetails(cfg.property.questions);
  push("Preferred localities", details.localities);
  push("Alternative location", details.altLocation);
  push(ADDRESS_LABEL, details.address, true);
  fromDetails(cfg.budget.extra);
  fromDetails(cfg.prefs.questions);
  return out;
}
