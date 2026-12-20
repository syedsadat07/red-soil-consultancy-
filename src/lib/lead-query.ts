// The enquiry filters shared by the leads list and its Excel/CSV export.
import "server-only";
import { leadScope } from "./admin";
import type { User } from "./auth";

export type LeadFilters = Record<string, string | undefined>;

const like = (value: string) => `%${value.slice(0, 80).replace(/[\\%_]/g, "\\$&")}%`;

/** A WHERE clause over `leads l` for what this person may see, narrowed by the filters. */
export function leadWhere(user: User, q: LeadFilters) {
  const scope = leadScope(user, 1);
  const where = [scope.sql];
  const params: unknown[] = [...scope.params];
  const add = (sql: (p: string) => string, value: unknown) => { params.push(value); where.push(sql(`$${params.length}`)); };

  if (q.q) add((p) => `(l.name ILIKE ${p} OR l.mobile ILIKE ${p} OR l.ref ILIKE ${p})`, like(q.q));
  if (q.status) add((p) => `l.status = ${p}`, q.status);
  if (q.service) add((p) => `l.service = ${p}`, q.service);
  if (q.source) add((p) => `l.source = ${p}`, q.source);
  if (q.budget) add((p) => `l.budget = ${p}`, q.budget);
  if (q.location) add((p) => `l.locality ILIKE ${p}`, like(q.location));
  if (q.owner === "none") where.push("l.owner_id IS NULL");
  else if (q.owner && /^\d{1,9}$/.test(q.owner)) add((p) => `l.owner_id = ${p}`, Number(q.owner));
  const created = "to_char(l.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')";
  if (q.from) add((p) => `${created} >= ${p}`, q.from);
  if (q.to) add((p) => `${created} <= ${p}`, q.to);
  return { sql: where.join(" AND "), params };
}
