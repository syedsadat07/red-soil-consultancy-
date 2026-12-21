// One set of enquiry rules, used by the form in the browser and by the server.
import { z } from "zod";
import { stepErrors as bookingErrors, SERVICE_STEPS, type FieldErrors } from "./booking";
import { LIFESTYLE, MOBILE_RE, OFFERED_SERVICE_IDS, STYLES, normaliseMobile } from "./options";

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`).default("");

export const enquirySchema = z.object({
  service: z.enum(OFFERED_SERVICE_IDS, { error: "Choose a service to continue." }),
  propertyType: text(40),
  projectStatus: text(40),
  scope: z.array(z.string().max(40)).max(12).default([]),
  locality: text(250),
  city: text(60),
  pin: text(10),
  budget: text(60),
  budgetFlex: text(40),
  areaSqft: text(6),
  styles: z.array(z.enum(STYLES)).max(STYLES.length).default([]),
  lifestyle: z.array(z.enum(LIFESTYLE)).max(LIFESTYLE.length).default([]),
  /** Answers that are specific to one service. Unknown keys are dropped before saving. */
  details: z.record(z.string().max(30), z.union([z.string().max(1500), z.array(z.string().max(80)).max(12)])).default({}),
  consultType: text(40),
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
export type { FieldErrors };

export const STEPS = SERVICE_STEPS;

/** Errors for one step of the form (0-based). */
export function stepErrors(step: number, v: Partial<Enquiry>): FieldErrors {
  const e = bookingErrors(step, v);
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
