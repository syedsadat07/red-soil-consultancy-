import "server-only";
import { DATABASE_READY, query } from "./db";

export type Partner = {
  id: number; slug: string; brand_name: string; short_description: string; description: string;
  services: string[]; specialities: string[]; project_types: string[]; budget_bands: string[]; areas: string[]; cities: string[];
  price_min: number | null; price_max: number | null; price_basis: string; price_confirmed_on: string;
  consultation_methods: string; website: string; social: string;
  contact_person: string; contact_phone: string; contact_email: string; internal_notes: string;
  verification: string[]; agreement_status: string; display_permission: boolean;
  featured: boolean; sponsored: boolean; published: boolean; archived: boolean;
  logo_media_id: number | null; cover_media_id: number | null; updated_at: Date;
  categories: string[]; status: string; availability: string; experience: string;
};

/** Only the fields that may reach the public website. */
export type PublicPartner = Pick<Partner,
  "id" | "slug" | "brand_name" | "short_description" | "description" | "services" | "specialities" | "project_types" |
  "budget_bands" | "areas" | "cities" | "price_min" | "price_max" | "price_basis" | "price_confirmed_on" |
  "consultation_methods" | "website" | "social" | "featured" | "sponsored" | "logo_media_id" | "cover_media_id"
> & { verified: boolean; portfolio: { id: number; media_id: number; title: string; summary: string }[] };

// A partner is visible only with a signed agreement and permission to show the brand.
export const PUBLIC_WHERE = "published AND NOT archived AND display_permission AND agreement_status = 'Signed'";

export async function publicPartners(): Promise<PublicPartner[]> {
  if (!DATABASE_READY) return [];
  const rows = await query<Partner>(`SELECT * FROM partners WHERE ${PUBLIC_WHERE} ORDER BY brand_name`);
  if (!rows.length) return [];
  const work = await query<{ id: number; partner_id: number; media_id: number; title: string; summary: string }>(
    `SELECT pf.* FROM portfolio pf JOIN partners p ON p.id = pf.partner_id WHERE ${PUBLIC_WHERE} ORDER BY pf.id`,
  );
  return rows.map((p) => ({
    id: p.id, slug: p.slug, brand_name: p.brand_name, short_description: p.short_description, description: p.description,
    services: p.services, specialities: p.specialities, project_types: p.project_types, budget_bands: p.budget_bands,
    areas: p.areas, cities: p.cities, price_min: p.price_min, price_max: p.price_max, price_basis: p.price_basis,
    price_confirmed_on: p.price_confirmed_on, consultation_methods: p.consultation_methods, website: p.website,
    social: p.social, featured: p.featured, sponsored: p.sponsored, logo_media_id: p.logo_media_id,
    cover_media_id: p.cover_media_id,
    verified: ["identity", "references", "capability", "coverage", "agreement"].every((c) => p.verification.includes(c)),
    portfolio: work.filter((w) => w.partner_id === p.id),
  }));
}
