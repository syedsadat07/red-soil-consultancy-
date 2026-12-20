"use server";
// A studio applying to be listed. It becomes a private draft partner for the team to verify.
import { headers } from "next/headers";
import { z } from "zod";
import type { ActionResult } from "@/app/admin/actions/shared";
import { audit } from "@/lib/admin";
import { DATABASE_READY, json, one, query } from "@/lib/db";
import { notify } from "@/lib/notify";
import { MOBILE_RE, PARTNER_SERVICES, SPECIALITIES, normaliseMobile } from "@/lib/options";
import { allow, clientIp } from "@/lib/ratelimit";
import { getSettings } from "@/lib/settings";

const schema = z.object({
  studio: z.string().trim().min(2).max(80),
  owner: z.string().trim().min(2).max(80),
  mobile: z.string().trim().max(20),
  email: z.email().max(120),
  city: z.string().trim().min(2).max(60),
  areas: z.string().trim().max(300),
  years: z.string().trim().max(3),
  minimum: z.string().trim().max(12),
  website: z.string().trim().max(200),
  about: z.string().trim().max(1500),
});

export async function applyAsStudio(f: FormData): Promise<ActionResult> {
  if (!DATABASE_READY) return { error: "Studio applications aren't switched on yet. Please check back soon." };
  if (String(f.get("company") ?? "")) return { error: "We couldn't accept that. Please try again." };
  if (!allow(`studio-apply:${clientIp(await headers())}`, 3, 60 * 60_000)) return { error: "You've applied several times already. We'll be in touch." };
  const parsed = schema.safeParse(Object.fromEntries(["studio", "owner", "mobile", "email", "city", "areas", "years", "minimum", "website", "about"].map((k) => [k, String(f.get(k) ?? "")])));
  if (!parsed.success) return { error: "Check the studio name, your name, city and email." };
  const v = parsed.data;
  const mobile = normaliseMobile(v.mobile);
  if (!MOBILE_RE.test(mobile)) return { error: "Enter a 10-digit Indian mobile number." };
  if (v.website && !v.website.startsWith("https://")) return { error: "The website must start with https://" };
  if (f.get("consent") !== "on") return { error: "Tick the box to agree that we may contact you." };
  const services = f.getAll("services").map(String).filter((s) => (PARTNER_SERVICES as readonly string[]).includes(s));
  const styles = f.getAll("styles").map(String).filter((s) => (SPECIALITIES as readonly string[]).includes(s));
  const minimum = v.minimum.replace(/[,\s₹]/g, "");

  let slug = v.studio.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "studio";
  if (await one("SELECT 1 FROM partners WHERE slug = $1", [slug])) slug = `${slug}-${Date.now().toString(36)}`;
  const notes = `Applied online ${new Date().toISOString().slice(0, 10)}. Years in business: ${v.years || "not given"}. Minimum project: ${minimum ? `₹${minimum}` : "not given"}.\n${v.about}`;
  const [row] = await query<{ id: number }>(
    `INSERT INTO partners (slug, brand_name, short_description, services, specialities, areas, cities, website, contact_person, contact_phone, contact_email, internal_notes, categories, status)
     VALUES ($1,$2,'',$3::text::jsonb,$4::text::jsonb,$5::text::jsonb,$6::text::jsonb,$7,$8,$9,$10,$11,'["home-interiors"]'::jsonb,'Pending Verification') RETURNING id`,
    [slug, v.studio, json(services), json(styles), json(v.areas.split(",").map((a) => a.trim()).filter(Boolean).slice(0, 30)), json([v.city]), v.website, v.owner, mobile, v.email, notes]);
  await audit(null, "studio applied", "partner", row.id, v.studio);
  await notify((await getSettings()).notifyEmail, `New studio application: ${v.studio}`, `${v.owner} applied to list ${v.studio} (${v.city}). Review it under Admin, Partners.`);
  await notify(v.email, "We received your Red Soil studio application", `Hello ${v.owner},\n\nThanks for applying to list ${v.studio}. We'll verify your details, ask for portfolio photos and agree terms before your studio receives briefs.\n\nRed Soil`);
  return { ok: "Thank you. We'll review your studio and contact you about verification and next steps." };
}
