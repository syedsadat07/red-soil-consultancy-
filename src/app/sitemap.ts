import type { MetadataRoute } from "next";
import { publicPartners } from "@/lib/partners";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/home-interiors", "/home-renovation", "/real-estate", "/partners", "/how-it-works", "/about", "/free-consultation", "/contact", "/privacy", "/terms", "/for-designers"];
  const partners = await publicPartners();
  return [...pages, ...partners.map((p) => `/partners/${p.slug}`)].map((path) => ({ url: `${SITE_URL}${path}` }));
}
