// Floor plans, photos and quotations that customers upload. They are never public:
// whoever may see one gets a link that expires after a few minutes.
import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { one, query } from "./db";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_FILES_PER_LEAD = 12;
/** Documents (title deeds, sale papers) are for Red Soil staff and the customer only; partners never get a link to them. */
export type FileKind = "photo" | "document";
const LINK_MINUTES = 15;

export function sniffUpload(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  return null;
}

/** Stores one upload against a lead. Returns an error in plain words, or null. */
export async function addLeadFile(leadId: number, file: File, kind: FileKind = "photo"): Promise<string | null> {
  if (file.size === 0) return `${file.name} is empty.`;
  if (file.size > MAX_FILE_BYTES) return `${file.name} is larger than 5 MB.`;
  const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM lead_files WHERE lead_id=$1", [leadId]);
  if (n >= MAX_FILES_PER_LEAD) return `A project can have up to ${MAX_FILES_PER_LEAD} files.`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = sniffUpload(bytes);
  if (!mime) return `${file.name} isn't a JPG, PNG, WebP or PDF file.`;
  const [media] = await query<{ id: number }>("INSERT INTO media (mime, data_base64) VALUES ($1,$2) RETURNING id", [mime, bytes.toString("base64")]);
  await query("INSERT INTO lead_files (lead_id, media_id, name, kind) VALUES ($1,$2,$3,$4)", [leadId, media.id, file.name.replace(/[^\w .()-]/g, "_").slice(0, 120), kind]);
  return null;
}

async function secret() {
  const row = await one<{ value: string }>("SELECT value #>> '{}' AS value FROM settings WHERE key = '_fileSecret'");
  if (row?.value) return row.value;
  const fresh = randomBytes(32).toString("hex");
  await query("INSERT INTO settings (key, value) VALUES ('_fileSecret', to_jsonb($1::text)) ON CONFLICT (key) DO NOTHING", [fresh]);
  return (await one<{ value: string }>("SELECT value #>> '{}' AS value FROM settings WHERE key = '_fileSecret'"))!.value;
}

const sign = (key: string, fileId: number, expires: number) => createHmac("sha256", key).update(`${fileId}.${expires}`).digest("base64url");

/** Call only after checking that the viewer may see this lead's files. */
export async function signedFileUrl(fileId: number) {
  const expires = Math.floor(Date.now() / 1000) + LINK_MINUTES * 60;
  return `/files/${fileId}?e=${expires}&s=${sign(await secret(), fileId, expires)}`;
}

export async function verifyFileLink(fileId: number, expires: number, signature: string) {
  if (!Number.isInteger(expires) || expires < Date.now() / 1000) return false;
  const expected = Buffer.from(sign(await secret(), fileId, expires));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export type LeadFile = { id: number; name: string; mime: string; kind: string; url: string; created_at: Date };
/** Pass `documents: true` only for Red Soil staff and the customer. Studios get photos and plans, never documents. */
export async function leadFiles(leadId: number, { documents = false }: { documents?: boolean } = {}): Promise<LeadFile[]> {
  const rows = await query<{ id: number; name: string; mime: string; kind: string; created_at: Date }>(
    `SELECT f.id, f.name, f.kind, m.mime, f.created_at FROM lead_files f JOIN media m ON m.id=f.media_id
     WHERE f.lead_id=$1 ${documents ? "" : "AND f.kind <> 'document'"} ORDER BY f.id`, [leadId]);
  return Promise.all(rows.map(async (r) => ({ ...r, url: await signedFileUrl(r.id) })));
}

// --- the homeowner's private link -----------------------------------------
export const accessHash = (token: string) => createHash("sha256").update(token).digest("hex");
export function newAccessToken() {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: accessHash(token) };
}
