// Postgres everywhere: a hosted database when DATABASE_URL is set (e.g. Supabase),
// otherwise an embedded one stored in DATA_DIR. The SQL is identical for both.
import "server-only";
import { createHash } from "node:crypto";
import { SCHEMA } from "./schema";
import { seed } from "./seed";

export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}
interface Root extends Db {
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}

async function connect(): Promise<Root> {
  let root: Root;
  if (process.env.DATABASE_URL) {
    const { default: postgres } = await import("postgres");
    const sql = postgres(process.env.DATABASE_URL, {
      // Both are required by the Supabase transaction pooler (port 6543): no prepared statements, and
      // one query at a time per connection. Pipelined queries hang there or get each other's rows.
      prepare: false,
      max_pipeline: 1,
      max: process.env.VERCEL ? 3 : 5,
      idle_timeout: process.env.VERCEL ? 10 : 30,
      connect_timeout: 15,
    });
    // The schema runs only when it has changed, not on every cold start. Its hash is kept as a comment on
    // the leads table; the lock makes servers that start together take turns.
    const version = createHash("sha256").update(SCHEMA).digest("hex");
    const [current] = await sql.unsafe("SELECT obj_description(to_regclass('public.leads'), 'pg_class') AS version");
    if (current?.version !== version) {
      await sql.unsafe(`BEGIN; SELECT pg_advisory_xact_lock(727001); ${SCHEMA}; COMMENT ON TABLE leads IS '${version}'; COMMIT;`);
    }
    root = {
      query: async <T>(q: string, p: unknown[] = []) => (await sql.unsafe(q, p as never[])) as unknown as T[],
      tx: <T>(fn: (db: Db) => Promise<T>) =>
        sql.begin((t) => fn({ query: async <R>(q: string, p: unknown[] = []) => (await t.unsafe(q, p as never[])) as unknown as R[] })) as Promise<T>,
    };
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const { mkdir } = await import("node:fs/promises");
    const path = await import("node:path");
    const dir = path.resolve(process.env.DATA_DIR || "data", "db");
    await mkdir(dir, { recursive: true });
    const pg = new PGlite(dir);
    await pg.exec(SCHEMA);
    root = {
      query: async <T>(q: string, p: unknown[] = []) => (await pg.query<T>(q, p)).rows,
      tx: <T>(fn: (db: Db) => Promise<T>) =>
        pg.transaction((t) => fn({ query: async <R>(q: string, p: unknown[] = []) => (await t.query<R>(q, p)).rows })) as Promise<T>,
    };
  }
  await seed(root);
  return root;
}

/**
 * Whether the site has a database. On Vercel the built-in one cannot work (its disk is not kept),
 * so without DATABASE_URL the site runs front end only: the public pages show, with the default
 * business details and no partners, and the enquiry form, admin and partner portal are switched off.
 */
export const DATABASE_READY = !!process.env.DATABASE_URL || !process.env.VERCEL;

const globalDb = globalThis as unknown as { __redsoilDb?: Promise<Root> };

function db(): Promise<Root> {
  if (!DATABASE_READY) return Promise.reject(new Error("No database: set DATABASE_URL to a hosted Postgres to switch on enquiries and the admin."));
  globalDb.__redsoilDb ??= connect().catch((err) => {
    globalDb.__redsoilDb = undefined;
    throw err;
  });
  return globalDb.__redsoilDb;
}

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  return (await db()).query<T>(text, params);
}
export async function one<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  return (await query<T>(text, params))[0] as T | undefined;
}
export async function tx<T>(fn: (db: Db) => Promise<T>) {
  return (await db()).tx(fn);
}
/** Pass JSON values as text so both drivers store them identically. */
export const json = (v: unknown) => JSON.stringify(v ?? null);
