import { NextResponse } from "next/server";
import { z } from "zod";
import { DATABASE_READY } from "@/lib/db";
import { createEnquiry } from "@/lib/leads";
import { normaliseMobile } from "@/lib/options";
import { allow, clientIp } from "@/lib/ratelimit";
import { allErrors, enquirySchema } from "@/lib/validation";

const metaSchema = z.object({
  key: z.string().min(8).max(64),
  company: z.string().max(200).default(""), // honeypot: people never see it
  elapsedMs: z.number().default(0),
  utm: z.record(z.string().max(30), z.string().max(200)).default({}),
  landingPage: z.string().max(300).default(""),
  referrer: z.string().max(300).default(""),
  partner: z.string().max(80).default(""),
});

const fail = (status: number, message: string, errors: Record<string, string> = {}) =>
  NextResponse.json({ ok: false, message, errors }, { status });

export async function POST(req: Request) {
  if (!DATABASE_READY) return fail(503, "Online enquiries aren't switched on yet. Please check back soon.");
  const origin = req.headers.get("origin");
  if (origin && URL.parse(origin)?.host !== req.headers.get("host")) return fail(403, "This request came from another site.");

  const raw = await req.text();
  if (raw.length > 20_000) return fail(413, "That message is too long.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "We couldn't read that request.");
  }

  const meta = metaSchema.safeParse(body);
  const parsed = enquirySchema.safeParse(body);
  if (!meta.success || !parsed.success) return fail(400, "Some answers are missing or too long. Check the form and try again.");
  if (meta.data.company || meta.data.elapsedMs < 2500) return fail(400, "We couldn't accept that submission. Please try again in a moment.");

  const errors = allErrors(parsed.data);
  if (Object.keys(errors).length) return fail(422, "Check the highlighted answers.", errors);

  const tooMany = "You've sent several enquiries recently. Please wait a little, or call us instead.";
  if (!allow(`ip:${clientIp(req.headers)}`, 10, 10 * 60_000)) return fail(429, tooMany);
  if (!allow(`mobile:${normaliseMobile(parsed.data.mobile)}`, 4, 60 * 60_000)) return fail(429, tooMany);

  const { key, utm, landingPage, referrer, partner } = meta.data;
  try {
    const result = await createEnquiry(parsed.data, { utm, landingPage, referrer, partner }, key);
    if (!result.ok) return fail(422, "Check the highlighted answers.", result.errors);
    return NextResponse.json(result);
  } catch (err) {
    console.error("enquiry failed", err);
    return fail(500, "Your enquiry wasn't saved. Please try again.");
  }
}
