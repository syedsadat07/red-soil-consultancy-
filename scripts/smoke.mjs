// Quick health check against a running server:  npm run smoke -- http://localhost:3000
// Add --write to also submit a test enquiry (use a test database for that).
const base = (process.argv.find((a) => a.startsWith("http")) ?? "http://localhost:3000").replace(/\/$/, "");
let failed = 0;
const check = (name, ok, extra = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${name} ${extra}`);
};

for (const path of ["/", "/home-interiors", "/home-renovation", "/real-estate", "/partners", "/how-it-works", "/about", "/free-consultation", "/contact", "/privacy", "/terms", "/for-designers", "/sitemap.xml", "/robots.txt", "/admin/login", "/designer/login"]) {
  const res = await fetch(base + path);
  check(`GET ${path}`, res.status === 200, res.status);
}
const guarded = await fetch(base + "/admin/leads", { redirect: "manual" });
check("admin needs sign-in", guarded.status >= 300 && guarded.status < 400 || (await guarded.text()).includes("/admin/login"), guarded.status);

const post = (body) => fetch(base + "/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const common = { key: `smoke-${Date.now()}`, elapsedMs: 9000 };
check("empty enquiry is rejected", (await post({ ...common, service: "buy-property" })).status === 422);
check("honeypot is rejected", (await post({ ...common, company: "x", service: "buy-property" })).status === 400);

if (process.argv.includes("--write")) {
  const good = {
    ...common, service: "home-interiors", propertyType: "Apartment / Flat", projectStatus: "Planning to Purchase", scope: ["Wardrobes"],
    details: { bedrooms: "2 BHK", areaBand: "1,000–1,500 sq.ft." },
    locality: "Whitefield", city: "Bengaluru", pin: "560066", budget: "₹3–5 Lakhs", wantsAppointment: false,
    name: "Smoke Test", mobile: "9000000001", consent: true, utm: { utm_source: "google" },
  };
  const first = await (await post(good)).json();
  check("enquiry is saved", first.ok, first.ref ?? JSON.stringify(first));
  const again = await (await post(good)).json();
  check("repeat submit returns the same reference", again.ref === first.ref);
}
process.exit(failed ? 1 : 0);
