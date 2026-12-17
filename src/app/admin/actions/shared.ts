import "server-only";

export type ActionResult = { ok?: string; error?: string };

export const str = (f: FormData, name: string, max = 200) => String(f.get(name) ?? "").trim().slice(0, max);
export const id = (f: FormData, name = "id") => {
  const n = Number(f.get(name));
  return Number.isInteger(n) && n > 0 && n <= 2_000_000_000 ? n : 0;
};
export const list = (f: FormData, name: string) => f.getAll(name).map((v) => String(v).trim()).filter(Boolean);
export const csv = (f: FormData, name: string) =>
  [...new Set(str(f, name, 1000).split(",").map((x) => x.trim()).filter(Boolean))].slice(0, 40);
export const oneOf = <T extends string>(value: string, allowed: readonly T[]): value is T => (allowed as readonly string[]).includes(value);
export const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
export const isTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
