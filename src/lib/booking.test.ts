// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { SERVICE_CONFIG, answerPatch, budgetText, detailFacts, normaliseAnswers, prefillFrom, scopeOptions, stepErrors } from "./booking.ts";
import { SERVICE_IDS } from "./options.ts";
import { budgetRange, ineligible, rankPartners, type MatchPartner } from "./matching.ts";

const base = { propertyType: "", projectStatus: "", areaSqft: "", scope: [], styles: [], lifestyle: [], details: {}, locality: "", city: "Bengaluru", pin: "", budget: "", budgetFlex: "" };

test("every service has the seven steps' questions and a consultation type list", () => {
  for (const id of SERVICE_IDS) {
    const cfg = SERVICE_CONFIG[id];
    assert.ok(cfg.property.questions.length >= 4, id);
    assert.equal(cfg.consultTypes.length, 4, id);
    assert.ok(cfg.budget.bands.length >= 6, id);
  }
});

test("renovation scope fits the 12 answer limit and interiors offers its ten choices", () => {
  assert.equal(scopeOptions("home-renovation").length, 11);
  assert.equal(scopeOptions("home-interiors").length, 10);
  assert.deepEqual(scopeOptions("buy-property"), []);
});

test("a link can fill in the property type, areas and budget, but only with answers the service offers", () => {
  assert.deepEqual(prefillFrom("buy-property", { type: "Villa", area: " Hebbal, Yelahanka,,Hebbal", budget: "₹1–2 Crores" }), { propertyType: "Villa", budget: "₹1–2 Crores", localities: ["Hebbal", "Yelahanka"] });
  assert.deepEqual(prefillFrom("buy-property", { type: "Castle", area: "", budget: "₹3–5 Lakhs" }), { propertyType: "", budget: "", localities: [] });
  assert.deepEqual(prefillFrom("home-interiors", { type: "Villa", area: "Hebbal" }).localities, [], "one-address services take no list of areas");
});

test("step 2 asks the questions of the chosen service", () => {
  assert.deepEqual(Object.keys(stepErrors(1, { ...base, service: "home-interiors" })).sort(), ["areaBand", "bedrooms", "projectStatus", "propertyType"]);
  assert.deepEqual(Object.keys(stepErrors(1, { ...base, service: "sell-property" })).sort(), ["age", "areaSqft", "ownership", "projectStatus", "propertyType"]);
  const ok = { ...base, service: "home-renovation" as const, propertyType: "Villa", projectStatus: "Old Property", details: { areaBand: "Below 500 sq.ft.", occupied: "No" } };
  assert.deepEqual(stepErrors(1, ok), {});
  assert.ok(stepErrors(1, { ...ok, propertyType: "2 BHK" }).propertyType, "an option from another service is refused");
});

test("PIN is optional for buyers, required elsewhere; sellers must give the address", () => {
  const where = { ...base, locality: "Whitefield" };
  assert.ok(stepErrors(2, { ...where, service: "home-interiors" }).pin);
  assert.ok(stepErrors(2, { ...where, service: "sell-property" }).address);
  assert.deepEqual(stepErrors(2, { ...base, service: "buy-property", details: { localities: ["Whitefield", "Marathahalli"] } }), {});
  assert.ok(stepErrors(2, { ...base, service: "buy-property", pin: "12" }).pin);
});

test("custom budget needs an amount; a listed band must belong to the service", () => {
  const v = { ...base, service: "home-interiors" as const };
  assert.ok(stepErrors(3, v).budget);
  assert.deepEqual(stepErrors(3, { ...v, budget: "₹5–8 Lakhs" }), {});
  assert.ok(stepErrors(3, { ...v, budget: "₹75 Lakhs–₹1 Crore" }).budget, "a property band is not an interiors band");
  assert.ok(stepErrors(3, { ...v, budget: "Custom" }).budgetCustom);
  assert.deepEqual(stepErrors(3, { ...v, budget: "Custom", details: { budgetCustom: "1250000" } }), {});
  assert.ok(stepErrors(3, { ...base, service: "buy-property", budget: "₹30–50 Lakhs" }).financing, "buyers say how they will pay");
});

test("normalising settles the custom budget and the locality list, and drops unknown answers", () => {
  const out = normaliseAnswers({
    ...base, service: "buy-property" as const, budget: "Custom", locality: "ignored",
    details: { budgetCustom: "12,50,000", localities: ["Whitefield", " Whitefield ", "Hebbal"], financing: "Home Loan", sneaky: "x", address: "no such question? it is allowed" },
  });
  assert.equal(out.budget, "Custom: ₹12,50,000");
  assert.equal(out.locality, "Whitefield, Hebbal");
  assert.deepEqual(out.details.localities, ["Whitefield", "Hebbal"]);
  assert.equal(out.details.sneaky, undefined);
  assert.equal(budgetText("₹3–5 Lakhs", {}), "₹3–5 Lakhs");
  const band = normaliseAnswers({ ...base, service: "home-interiors" as const, budget: "₹3–5 Lakhs", locality: "x", details: { budgetCustom: "999999" } });
  assert.equal(band.details.budgetCustom, undefined);
});

test("answers land in the right place", () => {
  const style = SERVICE_CONFIG["home-interiors"].prefs.questions.find((q) => q.key === "styles")!;
  assert.deepEqual(answerPatch({}, style, "Luxury"), { styles: ["Luxury"] });
  const bedrooms = SERVICE_CONFIG["home-interiors"].property.questions.find((q) => q.key === "bedrooms")!;
  assert.deepEqual(answerPatch({ details: { a: "1" } }, bedrooms, "3 BHK"), { details: { a: "1", bedrooms: "3 BHK" } });
});

test("partners never see the property address, staff do", () => {
  const details = { ownership: "Yes", address: "12 Hidden Lane, Whitefield" };
  assert.ok(detailFacts("sell-property", details, "staff").some(([, v]) => v.includes("Hidden Lane")));
  assert.ok(detailFacts("sell-property", details, "customer").some(([, v]) => v.includes("Hidden Lane")));
  assert.ok(!detailFacts("sell-property", details, "partner").some(([, v]) => v.includes("Hidden Lane")));
  assert.ok(detailFacts("sell-property", details, "partner").some(([, v]) => v === "Yes"));
});

test("budget answers become rupee ranges", () => {
  assert.deepEqual(budgetRange("Below ₹3 Lakhs"), { min: 0, max: 300_000 });
  assert.deepEqual(budgetRange("Below ₹1 Lakh"), { min: 0, max: 100_000 });
  assert.deepEqual(budgetRange("₹3–5 Lakhs"), { min: 300_000, max: 500_000 });
  assert.deepEqual(budgetRange("₹75 Lakhs–₹1 Crore"), { min: 7_500_000, max: 10_000_000 });
  assert.deepEqual(budgetRange("₹1–2 Crores"), { min: 10_000_000, max: 20_000_000 });
  assert.deepEqual(budgetRange("₹20 Lakhs+"), { min: 2_000_000, max: Infinity });
  assert.deepEqual(budgetRange("Above ₹2 Crores"), { min: 20_000_000, max: Infinity });
  assert.deepEqual(budgetRange("Custom: ₹12,50,000"), { min: 1_250_000, max: 1_250_000 });
  assert.equal(budgetRange("Not decided"), null);
  assert.equal(budgetRange(""), null);
});

const partner = (over: Partial<MatchPartner>): MatchPartner => ({
  id: 1, brand_name: "Alpha", categories: ["home-interiors"], services: ["Modular Kitchen", "Wardrobes"], cities: ["Bengaluru"], areas: ["Whitefield"],
  budget_bands: ["₹8–12 Lakhs"], status: "Active", availability: "Available", archived: false, agreement_status: "Signed", ...over,
});

test("matching: a 3 BHK interiors enquiry in Whitefield at ₹8–12 Lakhs finds the partners who serve it", () => {
  const lead = { service: "home-interiors", city: "Bengaluru", locality: "Whitefield", budget: "₹8–12 Lakhs", scope: ["Modular Kitchen"] };
  const ranked = rankPartners(lead, [
    partner({ id: 1, brand_name: "Alpha" }),
    partner({ id: 2, brand_name: "Other area", areas: ["Hebbal"] }),
    partner({ id: 3, brand_name: "Wrong service", categories: ["buy-property"] }),
    partner({ id: 4, brand_name: "Pending", status: "Pending Verification" }),
    partner({ id: 5, brand_name: "Unavailable", availability: "Not available" }),
    partner({ id: 6, brand_name: "Other city", cities: ["Mysuru"] }),
    partner({ id: 7, brand_name: "No agreement", agreement_status: "In discussion" }),
    partner({ id: 8, brand_name: "Archived", archived: true }),
    partner({ id: 9, brand_name: "Too pricey", areas: ["Whitefield"], budget_bands: ["₹20 Lakhs+"] }),
  ]);
  assert.deepEqual(ranked.map((r) => r.partner.brand_name), ["Alpha", "Too pricey", "Other area"]);
  assert.ok(ranked[0].reasons.includes("Covers Whitefield"));
  assert.ok(ranked[1].gaps.includes("Budget outside their usual range"));
  assert.equal(ineligible(lead, partner({ status: "Suspended" })), "status is Suspended");
});

test("matching: a buyer who listed several localities matches on any of them", () => {
  const lead = { service: "buy-property", city: "Bengaluru", locality: "Hebbal, Whitefield", budget: "₹50–75 Lakhs", scope: [] };
  const [top] = rankPartners(lead, [partner({ categories: ["buy-property"], areas: ["whitefield"], budget_bands: ["₹50–75 Lakhs"] })]);
  assert.ok(top.reasons.includes("Covers Whitefield"));
});
