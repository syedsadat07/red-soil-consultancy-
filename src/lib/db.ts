// Postgres everywhere: a hosted database when DATABASE_URL is set (e.g. Supabase),
// otherwise an embedded one stored in DATA_DIR. The SQL is identical for both.
import "server-only";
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
    const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 5 });
    await sql.unsafe(SCHEMA);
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

const globalDb = globalThis as unknown as { __redsoilDb?: Promise<Root> };

function db(): Promise<Root> {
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
