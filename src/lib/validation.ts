// One set of enquiry rules, used by the form in the browser and by the server.
import { z } from "zod";
import { BUDGET_FLEX, BUDGETS, LIFESTYLE, MOBILE_RE, STYLES, SERVICE_FORM, SERVICE_IDS, normaliseMobile, type ServiceId } from "./options";

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`).default("");

export const enquirySchema = z.object({
  service: z.enum(SERVICE_IDS, { error: "Choose a service to continue." }),
  propertyType: text(40),
  projectStatus: text(40),
  scope: z.array(z.string().max(40)).max(10).default([]),
  locality: text(80),
  city: text(60),
  pin: text(10),
  budget: text(40),
  budgetFlex: text(40),
  areaSqft: text(6),
  styles: z.array(z.enum(STYLES)).max(STYLES.length).default([]),
  lifestyle: z.array(z.enum(LIFESTYLE)).max(LIFESTYLE.length).default([]),
  wantsAppointment: z.boolean().default(false),
  date: text(10),
  time: text(5),
  timePreference: text(40),
  name: text(80),
  mobile: text(20),
  email: text(120),
  message: text(1500),
  consent: z.boolean().default(false),
});

export type EnquiryInput = z.input<typeof enquirySchema>;
export type Enquiry = z.output<typeof enquirySchema>;
export type FieldErrors = Record<string, string>;

export const STEPS = ["Service", "Property", "Location", "Budget", "Preferences", "Consultation", "Your details"] as const;

/** Errors for one step of the form (0-based). */
export function stepErrors(step: number, v: Partial<Enquiry>): FieldErrors {
  const e: FieldErrors = {};
  const cfg = v.service ? SERVICE_FORM[v.service as ServiceId] : undefined;
  if (step === 0 && !cfg) e.service = "Choose a service to continue.";
  if (step === 1 && cfg) {
    if (v.propertyType && !cfg.propertyTypes.includes(v.propertyType)) e.propertyType = "Choose one of the listed property types.";
    else if (cfg.propertyRequired && !v.propertyType) e.propertyType = "Choose a property type.";
    if (v.projectStatus && !cfg.statuses.includes(v.projectStatus)) e.projectStatus = "Choose one of the listed options.";
    else if (cfg.statusRequired && !v.projectStatus) e.projectStatus = "Choose where the project is right now.";
  }
  if (step === 2) {
    if (!v.locality?.trim()) e.locality = "Enter your area or locality.";
    if (!v.city?.trim()) e.city = "Enter your city.";
    if (!/^[1-9]\d{5}$/.test(v.pin?.trim() ?? "")) e.pin = "Enter a 6-digit PIN code.";
  }
  if (step === 3 && !(BUDGETS as readonly string[]).includes(v.budget ?? "")) e.budget = "Choose a budget, or “Not decided”.";
  if (step === 4) {
    if (v.areaSqft && !/^[1-9]\d{1,5}$/.test(v.areaSqft.trim())) e.areaSqft = "Enter the area in square feet, as a whole number.";
    if (v.budgetFlex && !(BUDGET_FLEX as readonly string[]).includes(v.budgetFlex)) e.budgetFlex = "Choose one of the listed options.";
  }
  if (step === 5 && v.wantsAppointment) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date ?? "")) e.date = "Pick a date for your consultation.";
    if (!v.time && !v.timePreference) e.time = "Pick a time that suits you.";
  }
  if (step === 6) {
    if ((v.name?.trim().length ?? 0) < 2) e.name = "Enter your full name.";
    if (!MOBILE_RE.test(normaliseMobile(v.mobile ?? ""))) e.mobile = "Enter a 10-digit Indian mobile number.";
    if (v.email && !z.email().safeParse(v.email.trim()).success) e.email = "Check the email address, or leave it blank.";
    if (!v.consent) e.consent = "Tick the box so we can contact you about this enquiry.";
  }
  return e;
}

export function allErrors(v: Partial<Enquiry>): FieldErrors {
  return STEPS.reduce<FieldErrors>((acc, _, i) => ({ ...acc, ...stepErrors(i, v) }), {});
}
