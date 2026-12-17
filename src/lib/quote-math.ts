// Quote arithmetic in whole paise, never floating-point rupees.
// Plain TypeScript with no imports, so it runs in the browser, on the server and in tests.

export type QuoteLineInput = { section: string; description: string; quantity: string; unit: string; material: string; rate: string };
export type QuoteLine = { section: string; description: string; quantityCenti: bigint; unit: string; material: string; ratePaise: bigint; amountPaise: bigint };
export type QuoteTotals = { subtotal: bigint; discount: bigint; tax: bigint; total: bigint };

/** "1,250.5" → 125050n. Accepts at most two decimals; returns null when it isn't a plain amount. */
export function toHundredths(input: string): bigint | null {
  const v = input.replace(/[,\s₹]/g, "");
  const m = /^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(v);
  if (!m) return null;
  return BigInt(m[1]) * 100n + BigInt((m[2] ?? "").padEnd(2, "0"));
}

/** Percentage like "18" or "12.5" in basis points (1800, 1250). */
export function toBasisPoints(input: string): number | null {
  const h = toHundredths(input || "0");
  if (h === null || h > 10_000n) return null;
  return Number(h);
}

/** quantity (hundredths) × rate (paise), rounded half up to the paisa. */
export const lineAmount = (quantityCenti: bigint, ratePaise: bigint) => (quantityCenti * ratePaise + 50n) / 100n;

export function priceLines(lines: QuoteLineInput[]): { lines: QuoteLine[]; errors: string[] } {
  const out: QuoteLine[] = [];
  const errors: string[] = [];
  lines.forEach((l, i) => {
    if (!l.description.trim() && !l.rate.trim() && !l.quantity.trim()) return; // blank row
    const quantityCenti = toHundredths(l.quantity || "1");
    const ratePaise = toHundredths(l.rate);
    if (!l.description.trim()) errors.push(`Line ${i + 1}: add a description.`);
    if (quantityCenti === null || quantityCenti === 0n) errors.push(`Line ${i + 1}: quantity must be a number above 0.`);
    if (ratePaise === null) errors.push(`Line ${i + 1}: rate must be an amount in rupees.`);
    if (quantityCenti && ratePaise !== null) {
      out.push({
        section: l.section.trim() || "General", description: l.description.trim(), quantityCenti, unit: l.unit.trim(),
        material: l.material.trim(), ratePaise, amountPaise: lineAmount(quantityCenti, ratePaise),
      });
    }
  });
  return { lines: out, errors };
}

export function totals(lines: { amountPaise: bigint }[], discountPaise: bigint, taxBp: number): QuoteTotals {
  const subtotal = lines.reduce((sum, l) => sum + l.amountPaise, 0n);
  const discount = discountPaise > subtotal ? subtotal : discountPaise;
  const taxable = subtotal - discount;
  const tax = (taxable * BigInt(taxBp) + 5_000n) / 10_000n;
  return { subtotal, discount, tax, total: taxable + tax };
}

const inr = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export function rupees(paise: bigint | number | string) {
  const p = BigInt(paise);
  const whole = p / 100n;
  const frac = Number(p % 100n) / 100;
  return `₹${inr.format(Number(whole) + frac)}`;
}

export const hundredthsText = (v: bigint | number | string) => {
  const h = BigInt(v);
  const frac = h % 100n;
  return frac ? `${h / 100n}.${String(frac).padStart(2, "0").replace(/0$/, "")}` : String(h / 100n);
};
