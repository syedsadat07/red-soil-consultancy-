import "server-only";
import type { User } from "./auth";
import { one, query } from "./db";

export async function audit(user: User | null, action: string, entity: string, entityId: number | null, detail = "") {
  await query("INSERT INTO audit_log (user_id, action, entity, entity_id, detail) VALUES ($1,$2,$3,$4,$5)", [
    user?.id ?? null, action, entity, entityId, detail.slice(0, 1000),
  ]);
}

/**
 * Lead executives see their own leads and the unassigned queue.
 * Returns a WHERE fragment; `n` is the next free parameter number.
 */
export function leadScope(user: User, n: number, alias = "l"): { sql: string; params: unknown[] } {
  return user.role === "super_admin"
    ? { sql: "TRUE", params: [] }
    : { sql: `(${alias}.owner_id = $${n} OR ${alias}.owner_id IS NULL)`, params: [user.id] };
}

export type Lead = {
  id: number; ref: string; name: string; mobile: string; email: string; service: string; property_type: string;
  project_status: string; scope: string[]; locality: string; city: string; pin: string; budget: string; message: string;
  source: string; utm: Record<string, string>; landing_page: string; referrer: string; interested_partner: string;
  status: string; lost_reason: string; owner_id: number | null; owner_name: string | null; next_follow_up: string;
  first_contact_at: Date | null; qualified_at: Date | null; created_at: Date; updated_at: Date;
  area_sqft: number | null; styles: string[]; lifestyle: string[]; budget_flex: string;
  details: Record<string, string | string[]>;
};

export async function getLead(user: User, id: number) {
  if (!Number.isInteger(id) || id < 1 || id > 2_000_000_000) return undefined;
  const scope = leadScope(user, 2);
  return one<Lead>(
    `SELECT l.*, u.name AS owner_name FROM leads l LEFT JOIN users u ON u.id = l.owner_id WHERE l.id = $1 AND ${scope.sql}`,
    [id, ...scope.params],
  );
}

export const staff = () =>
  query<{ id: number; name: string }>("SELECT id, name FROM users WHERE active AND role NOT IN ('content_manager', 'designer') ORDER BY name");
