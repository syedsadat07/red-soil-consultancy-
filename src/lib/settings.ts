// Business details that are not confirmed yet live here and are edited in
// Admin → Settings. Empty values are simply not shown on the website.
import "server-only";
import { cache } from "react";
import { DATABASE_READY, json, query } from "./db";

export const DEFAULT_SETTINGS = {
  businessName: "Red Soil",
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  instagram: "",
  facebook: "",
  linkedin: "",
  serviceAreas: "",
  responseTime: "",
  disclosure:
    "Red Soil does not charge customers a consultancy fee. Some partners may pay Red Soil a referral commission or a fee for featured placement. Paid placement is always labelled Sponsored and is not an independent recommendation.",
  notifyEmail: "",
  ga4Id: "",
  legalReviewed: false,
  slotBooking: false,
  workingDays: [1, 2, 3, 4, 5, 6] as number[],
  dayStart: "10:00",
  dayEnd: "18:00",
  slotMinutes: 45,
  slotCapacity: 1,
  blockedDates: "",
};
export type Settings = typeof DEFAULT_SETTINGS;

export const getSettings = cache(async (): Promise<Settings> => {
  if (!DATABASE_READY) return DEFAULT_SETTINGS;
  const rows = await query<{ key: string; value: unknown }>("SELECT key, value FROM settings");
  const stored = Object.fromEntries(rows.filter((r) => !r.key.startsWith("_")).map((r) => [r.key, r.value]));
  return { ...DEFAULT_SETTINGS, ...stored } as Settings;
});

export async function saveSettings(values: Partial<Settings>) {
  for (const [key, value] of Object.entries(values)) {
    await query("INSERT INTO settings (key, value) VALUES ($1, $2::text::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [key, json(value)]);
  }
}
