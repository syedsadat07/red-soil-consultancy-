// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { lineAmount, priceLines, rupees, toBasisPoints, toHundredths, totals } from "./quote-math.ts";

test("parses amounts into hundredths", () => {
  assert.equal(toHundredths("1,250.5"), 125050n);
  assert.equal(toHundredths("₹ 40"), 4000n);
  assert.equal(toHundredths("0.07"), 7n);
  assert.equal(toHundredths("1.234"), null);
  assert.equal(toHundredths("-5"), null);
  assert.equal(toHundredths("abc"), null);
});

test("line amount rounds to the paisa", () => {
  assert.equal(lineAmount(12_550n, 185_000n), 23_217_500n); // 125.5 sq ft × ₹1,850
  assert.equal(lineAmount(33n, 101n), 33n); // 0.33 × ₹1.01 = ₹0.3333
  assert.equal(lineAmount(50n, 1n), 1n); // half a paisa rounds up
});

test("totals apply discount before tax", () => {
  const t = totals([{ amountPaise: 1_000_000n }, { amountPaise: 500_000n }], 100_000n, 1800);
  assert.deepEqual(t, { subtotal: 1_500_000n, discount: 100_000n, tax: 252_000n, total: 1_652_000n });
});

test("discount cannot exceed the subtotal", () => {
  assert.equal(totals([{ amountPaise: 1000n }], 5000n, 0).total, 0n);
});

test("tax rate is a percentage with up to two decimals", () => {
  assert.equal(toBasisPoints("18"), 1800);
  assert.equal(toBasisPoints("12.5"), 1250);
  assert.equal(toBasisPoints(""), 0);
  assert.equal(toBasisPoints("101"), null);
});

test("price lines skips blank rows and reports bad ones", () => {
  const r = priceLines([
    { section: "Kitchen", description: "Base units", quantity: "12", unit: "rft", material: "BWP ply", rate: "2400" },
    { section: "", description: "", quantity: "", unit: "", material: "", rate: "" },
    { section: "Kitchen", description: "", quantity: "x", unit: "", material: "", rate: "10" },
  ]);
  assert.equal(r.lines.length, 1);
  assert.equal(r.lines[0].amountPaise, 2_880_000n);
  assert.equal(r.errors.length, 2);
});

test("formats rupees in Indian grouping", () => {
  assert.equal(rupees(128_600_000n), "₹12,86,000");
  assert.equal(rupees(1050n), "₹10.5");
});
