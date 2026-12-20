"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { json, one, query } from "@/lib/db";
import {
  AGREEMENT_STATUSES, PARTNER_AVAILABILITY, PARTNER_SERVICES, PARTNER_STATUSES, PRICE_BASES, PROJECT_TYPES, SERVICE_IDS, SPECIALITIES, VERIFICATION_CHECKS,
} from "@/lib/options";
import { ALL_BUDGETS } from "@/lib/booking";
import { csv, id, isDate, list, oneOf, str, type ActionResult } from "./shared";

const MAX_IMAGE = 1.5 * 1024 * 1024;

function sniff(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Stores an uploaded image. Returns null when no file was chosen. */
async function saveImage(value: FormDataEntryValue | null): Promise<number | null> {
  if (!(value instanceof File) || value.size === 0) return null;
  if (value.size > MAX_IMAGE) throw new Error(`${value.name} is larger than 1.5 MB.`);
  const bytes = Buffer.from(await value.arrayBuffer());
  const mime = sniff(bytes); // trust the file's contents, not its name
  if (!mime) throw new Error(`${value.name} isn't a JPG, PNG or WebP image.`);
  const [row] = await query<{ id: number }>("INSERT INTO media (mime, data_base64) VALUES ($1,$2) RETURNING id", [mime, bytes.toString("base64")]);
  return row.id;
}

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "partner";

export async function savePartner(f: FormData): Promise<ActionResult> {
  const user = await requireUser("partners");
  const partnerId = id(f);
  const current = partnerId
    ? await one<{ published: boolean; logo_media_id: number | null; cover_media_id: number | null }>("SELECT published, logo_media_id, cover_media_id FROM partners WHERE id=$1", [partnerId])
    : undefined;
  if (partnerId && !current) return { error: "That partner no longer exists." };

  const name = str(f, "brandName", 80);
  if (name.length < 2) return { error: "Enter the brand name." };
  const agreement = str(f, "agreementStatus");
  if (!oneOf(agreement, AGREEMENT_STATUSES)) return { error: "Choose the agreement status." };
  const status = str(f, "status");
  const availability = str(f, "availability");
  if (!oneOf(status, PARTNER_STATUSES)) return { error: "Choose the partner's status." };
  if (!oneOf(availability, PARTNER_AVAILABILITY)) return { error: "Choose the partner's availability." };
  const categories = list(f, "categories").filter((c) => (SERVICE_IDS as readonly string[]).includes(c));
  if (!categories.length) return { error: "Choose at least one service category the partner handles." };
  const permission = f.get("displayPermission") === "on";
  const published = f.get("published") === "on";
  if (published && (agreement !== "Signed" || !permission)) {
    return { error: "To publish, the agreement must be Signed and brand-display permission must be ticked." };
  }
  const price = (field: string) => {
    const v = str(f, field).replace(/[,\s₹]/g, "");
    if (!v) return null;
    if (!/^\d{1,9}$/.test(v)) throw new Error("Enter prices as whole rupees.");
    return Number(v);
  };
  const confirmed = str(f, "priceConfirmedOn");
  const basis = str(f, "priceBasis");

  try {
    const min = price("priceMin");
    const max = price("priceMax");
    if (min != null && max != null && min > max) return { error: "The lowest price is higher than the highest." };
    if ((min != null || max != null) && !oneOf(basis, PRICE_BASES)) return { error: "State the pricing basis for the price range." };
    for (const url of ["website", "social"]) {
      if (str(f, url) && !str(f, url).startsWith("https://")) return { error: "Website and social links must start with https://" };
    }
    const logo = (await saveImage(f.get("logo"))) ?? current?.logo_media_id ?? null;
    const cover = (await saveImage(f.get("cover"))) ?? current?.cover_media_id ?? null;
    const pick = (field: string, allowed: readonly string[]) => list(f, field).filter((x) => allowed.includes(x));

    const values = [
      name, str(f, "shortDescription", 200), str(f, "description", 3000),
      json(pick("services", PARTNER_SERVICES)), json(pick("specialities", SPECIALITIES)), json(pick("projectTypes", PROJECT_TYPES)),
      json(pick("budgetBands", ALL_BUDGETS)), json(csv(f, "areas")), json(csv(f, "cities")),
      min, max, oneOf(basis, PRICE_BASES) ? basis : "", isDate(confirmed) ? confirmed : "",
      str(f, "consultationMethods"), str(f, "website"), str(f, "social"),
      str(f, "contactPerson"), str(f, "contactPhone"), str(f, "contactEmail"), str(f, "internalNotes", 3000),
      json(pick("verification", VERIFICATION_CHECKS.map((c) => c.id))), agreement, permission,
      f.get("featured") === "on", f.get("sponsored") === "on", published, logo, cover,
      json(categories), status, availability, str(f, "experience", 120),
    ];
    const columns = [
      "brand_name", "short_description", "description", "services", "specialities", "project_types", "budget_bands", "areas", "cities",
      "price_min", "price_max", "price_basis", "price_confirmed_on", "consultation_methods", "website", "social",
      "contact_person", "contact_phone", "contact_email", "internal_notes", "verification", "agreement_status", "display_permission",
      "featured", "sponsored", "published", "logo_media_id", "cover_media_id",
      "categories", "status", "availability", "experience",
    ];
    const isJson = new Set(["services", "specialities", "project_types", "budget_bands", "areas", "cities", "verification", "categories"]);
    const ph = (column: string, i: number) => `$${i + 1}${isJson.has(column) ? "::text::jsonb" : ""}`;

    if (partnerId) {
      await query(
        `UPDATE partners SET ${columns.map((c, i) => `${c} = ${ph(c, i)}`).join(", ")}, updated_at = now() WHERE id = $${columns.length + 1}`,
        [...values, partnerId]);
      const action = published !== current!.published ? (published ? "partner published" : "partner unpublished") : "partner updated";
      await audit(user, action, "partner", partnerId, name);
    } else {
      let slug = slugify(name);
      if (await one("SELECT 1 FROM partners WHERE slug = $1", [slug])) slug = `${slug}-${Date.now().toString(36)}`;
      const [row] = await query<{ id: number }>(
        `INSERT INTO partners (${columns.join(", ")}, slug) VALUES (${columns.map(ph).join(", ")}, $${columns.length + 1}) RETURNING id`,
        [...values, slug]);
      await audit(user, "partner created", "partner", row.id, name);
      revalidatePath("/", "layout");
      redirect(`/admin/partners/${row.id}`);
    }
  } catch (err) {
    if (err instanceof Error && /1\.5 MB|JPG, PNG|whole rupees/.test(err.message)) return { error: err.message };
    throw err; // includes the redirect above
  }
  revalidatePath("/", "layout");
  return { ok: published ? "Saved. This profile is live." : "Saved. This profile is not public." };
}

export async function addProject(f: FormData): Promise<ActionResult> {
  const user = await requireUser("partners");
  const partnerId = id(f);
  const title = str(f, "title", 100);
  if (!(await one("SELECT 1 FROM partners WHERE id=$1", [partnerId]))) return { error: "Save the partner first." };
  if (!title) return { error: "Give the project a title." };
  if (f.get("approved") !== "on") return { error: "Confirm the partner has permitted publishing this photo." };
  try {
    const media = await saveImage(f.get("photo"));
    if (!media) return { error: "Choose a photo." };
    await query("INSERT INTO portfolio (partner_id, media_id, title, summary) VALUES ($1,$2,$3,$4)", [partnerId, media, title, str(f, "summary", 300)]);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Upload failed." };
  }
  await audit(user, "project photo added", "partner", partnerId, title);
  revalidatePath("/", "layout");
  return { ok: "Project added." };
}

export async function removeProject(f: FormData): Promise<ActionResult> {
  const user = await requireUser("partners");
  const [row] = await query<{ partner_id: number; media_id: number; title: string }>("DELETE FROM portfolio WHERE id=$1 RETURNING partner_id, media_id, title", [id(f, "projectId")]);
  if (row) {
    await query("DELETE FROM media WHERE id=$1", [row.media_id]);
    await audit(user, "project photo removed", "partner", row.partner_id, row.title);
  }
  revalidatePath("/", "layout");
  return { ok: "Project removed." };
}

export async function setArchived(f: FormData): Promise<ActionResult> {
  const user = await requireUser("partners");
  const archived = str(f, "archived") === "true";
  const partnerId = id(f);
  await query("UPDATE partners SET archived=$2, published = published AND NOT $2, updated_at=now() WHERE id=$1", [partnerId, archived]);
  await audit(user, archived ? "partner archived" : "partner restored", "partner", partnerId);
  revalidatePath("/", "layout");
  return { ok: archived ? "Archived and unpublished." : "Restored. Publish it again when ready." };
}
