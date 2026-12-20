// Suggests partners for an enquiry. Pure functions, so they can be tested without a database.
import { MATCHABLE_PARTNER_STATUSES } from "./options.ts";

const LAKH = 100_000;
const CRORE = 10_000_000;

/** The rupee range a budget answer stands for, or null when it names no amount ("Not decided"). */
export function budgetRange(label: string): { min: number; max: number } | null {
  const text = label.replace(/,/g, "");
  const custom = /^Custom: ₹(\d+)$/.exec(text);
  if (custom) return { min: Number(custom[1]), max: Number(custom[1]) };
  const found = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(lakhs?|crores?)?/gi)];
  if (!found.length) return null;
  // "₹3–5 Lakhs": the first number shares the last number's unit.
  let unit: number | null = null;
  const amounts = [...found].reverse().map((m) => {
    if (m[2]) unit = /^c/i.test(m[2]) ? CRORE : LAKH;
    return unit == null ? null : Number(m[1]) * unit;
  }).reverse();
  if (amounts.some((a) => a == null)) return null;
  const [first, last] = [amounts[0]!, amounts[amounts.length - 1]!];
  if (/^below/i.test(text)) return { min: 0, max: first };
  if (/^above/i.test(text) || /\+$/.test(text.trim())) return { min: first, max: Infinity };
  return { min: first, max: last };
}

const overlaps = (a: { min: number; max: number }, b: { min: number; max: number }) => a.min <= b.max && b.min <= a.max;

export type MatchLead = { service: string; city: string; locality: string; budget: string; scope: string[] };
export type MatchPartner = {
  id: number; brand_name: string; categories: string[]; services: string[]; cities: string[]; areas: string[];
  budget_bands: string[]; status: string; availability: string; archived: boolean; agreement_status: string;
};
export type Suggestion = { partner: MatchPartner; score: number; reasons: string[]; gaps: string[] };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const cityMatches = (a: string, b: string) => same(a, b) || (/^(bengaluru|bangalore)$/i.test(a.trim()) && /^(bengaluru|bangalore)$/i.test(b.trim()));

/** Why a partner cannot be offered for this enquiry at all, or null when they can. */
export function ineligible(lead: MatchLead, p: MatchPartner): string | null {
  if (p.archived) return "archived";
  if (p.agreement_status !== "Signed") return "no signed agreement";
  if (!(MATCHABLE_PARTNER_STATUSES as readonly string[]).includes(p.status)) return `status is ${p.status}`;
  if (p.availability === "Not available") return "not available";
  if (!p.categories.includes(lead.service)) return "does not serve this service";
  if (p.cities.length && lead.city && !p.cities.some((c) => cityMatches(c, lead.city))) return "does not serve this city";
  return null;
}

/** Partners that can take the enquiry, best fit first, each with the reasons it fits and what is unconfirmed. */
export function rankPartners(lead: MatchLead, partners: MatchPartner[]): Suggestion[] {
  const places = lead.locality.split(",").map((x) => x.trim()).filter(Boolean);
  const wanted = budgetRange(lead.budget);
  const out: Suggestion[] = [];
  for (const partner of partners) {
    if (ineligible(lead, partner)) continue;
    let score = 1;
    const reasons: string[] = ["Serves this service"];
    const gaps: string[] = [];

    if (partner.cities.length) { score += 2; reasons.push(`Serves ${lead.city}`); } else gaps.push("No cities listed");

    const area = places.find((place) => partner.areas.some((a) => same(a, place)));
    if (area) { score += 3; reasons.push(`Covers ${area}`); }
    else if (partner.areas.length) gaps.push(`Doesn't list ${places[0] ?? "this area"}`);
    else gaps.push("No areas listed");

    if (wanted && partner.budget_bands.length) {
      const fit = partner.budget_bands.some((band) => { const r = budgetRange(band); return r && overlaps(r, wanted); });
      if (fit) { score += 2; reasons.push("Takes projects in this budget"); } else gaps.push("Budget outside their usual range");
    } else if (wanted) gaps.push("No budget range listed");

    const shared = lead.scope.filter((s) => partner.services.some((x) => same(x, s)));
    if (shared.length) { score += Math.min(shared.length, 3); reasons.push(`Offers ${shared.slice(0, 3).join(", ")}`); }
    else if (lead.scope.length) gaps.push("None of the requested services listed");

    if (partner.availability === "Limited availability") { score -= 1; gaps.push("Limited availability"); }
    out.push({ partner, score, reasons, gaps });
  }
  return out.sort((a, b) => b.score - a.score || a.partner.brand_name.localeCompare(b.partner.brand_name));
}
