// Reads shared by the homeowner page, the studio portal and the admin.
import "server-only";
import { one, query } from "./db";
import { accessHash } from "./private-files";

export type Quote = {
  id: number; match_id: number; version: number; status: string; title: string; note: string; timeline: string; milestones: string;
  exclusions: string; valid_until: string; discount_paise: string; tax_bp: number; subtotal_paise: string; tax_paise: string;
  total_paise: string; submitted_at: Date | null; created_at: Date;
};
export type QuoteItem = {
  id: number; quote_id: number; position: number; section: string; description: string; quantity_centi: string; unit: string;
  material: string; rate_paise: string; amount_paise: string;
};
export type QuoteWithItems = Quote & { items: QuoteItem[]; sections: { name: string; total: bigint }[] };

export async function withItems(quotes: Quote[]): Promise<QuoteWithItems[]> {
  if (!quotes.length) return [];
  const items = await query<QuoteItem>("SELECT * FROM quote_items WHERE quote_id = ANY($1::int[]) ORDER BY quote_id, position", [quotes.map((q) => q.id)]);
  return quotes.map((q) => {
    const mine = items.filter((i) => i.quote_id === q.id);
    const sections: { name: string; total: bigint }[] = [];
    for (const i of mine) {
      const s = sections.find((x) => x.name === i.section) ?? sections[sections.push({ name: i.section, total: 0n }) - 1];
      s.total += BigInt(i.amount_paise);
    }
    return { ...q, items: mine, sections };
  });
}

/** The newest submitted version for each match. */
export async function latestQuotes(matchIds: number[]) {
  if (!matchIds.length) return [];
  const rows = await query<Quote>(
    `SELECT DISTINCT ON (match_id) * FROM quotes WHERE match_id = ANY($1::int[]) AND status = 'submitted'
     ORDER BY match_id, version DESC`, [matchIds]);
  return withItems(rows);
}

export type HomeLead = {
  id: number; ref: string; name: string; service: string; property_type: string; project_status: string; scope: string[];
  locality: string; city: string; budget: string; budget_flex: string; area_sqft: number | null; styles: string[]; lifestyle: string[];
  message: string; status: string; created_at: Date; details: Record<string, string | string[]>;
};

export const leadByToken = (token: string) =>
  token.length < 20 || token.length > 64 ? Promise.resolve(undefined) : one<HomeLead>("SELECT * FROM leads WHERE access_hash = $1", [accessHash(token)]);

export type StudioMatch = {
  id: number; partner_id: number; brand_name: string; slug: string; published: boolean; verification: string[];
  partner_response: string; studio_note: string; shared_at: Date; contact_shared_at: Date | null; shortlisted: boolean;
  homeowner_status: string; contact_email: string;
};

/** Studios a brief has been sent to. */
export const sentMatches = (leadId: number) =>
  query<StudioMatch>(
    `SELECT m.id, m.partner_id, p.brand_name, p.slug, p.published, p.verification, m.partner_response, m.studio_note, m.shared_at,
            m.contact_shared_at, m.shortlisted, m.homeowner_status, p.contact_email
     FROM partner_matches m JOIN partners p ON p.id = m.partner_id
     WHERE m.lead_id = $1 AND m.shared_at IS NOT NULL ORDER BY m.shared_at`, [leadId]);

export const isVerified = (checks: string[]) => ["identity", "references", "capability", "coverage", "agreement"].every((c) => checks.includes(c));

/** What the homeowner sees as the state of their project. */
export function projectStage(matches: StudioMatch[], quotes: number) {
  const chosen = matches.find((m) => m.homeowner_status === "selected");
  if (chosen) return { step: 4, text: `You chose ${chosen.brand_name}` };
  if (quotes) return { step: 3, text: `${quotes} proposal${quotes > 1 ? "s" : ""} to compare` };
  if (matches.length) return { step: 2, text: `Brief sent to ${matches.length} studio${matches.length > 1 ? "s" : ""}` };
  return { step: 1, text: "We're reviewing your brief" };
}
export const STAGES = ["Brief received", "Reviewed by Red Soil", "Sent to studios", "Proposals in", "Studio chosen"];
