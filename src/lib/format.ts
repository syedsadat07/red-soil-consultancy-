// Safe to import from client code.
const inr = new Intl.NumberFormat("en-IN");

export function priceRange(p: { price_min: number | null; price_max: number | null; price_basis: string }) {
  if (p.price_min == null && p.price_max == null) return "";
  const a = p.price_min != null ? `₹${inr.format(p.price_min)}` : "";
  const b = p.price_max != null ? `₹${inr.format(p.price_max)}` : "";
  const range = a && b ? `${a} – ${b}` : a ? `From ${a}` : `Up to ${b}`;
  return `${range}${p.price_basis ? ` ${p.price_basis}` : ""}`;
}

export const dateTime = (d: Date | string | null) =>
  d ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(d)) : "";

export const day = (d: string | Date | null) => {
  if (!d) return "";
  const date = typeof d === "string" && d.length === 10 ? new Date(`${d}T12:00:00+05:30`) : new Date(d);
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(date);
};
