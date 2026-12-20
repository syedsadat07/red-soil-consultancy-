"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { day, priceRange } from "@/lib/format";
import { ALL_BUDGETS } from "@/lib/booking";
import { MAX_COMPARE } from "@/lib/options";
import type { PublicPartner } from "@/lib/partners";
import { track } from "./Attribution";
import { PartnerBadges, PartnerCard, PartnerLogo } from "./PartnerCard";
import { WaterButton } from "@/components/ui/water-ripple-button";

const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));
const none = <span className="text-muted">Not provided</span>;

const ROWS: [string, (p: PublicPartner) => React.ReactNode][] = [
  ["Services", (p) => p.services.join(", ") || none],
  ["Specialities", (p) => p.specialities.join(", ") || none],
  ["Indicative price", (p) => priceRange(p) || none],
  ["Price confirmed", (p) => (p.price_confirmed_on ? day(p.price_confirmed_on) : none)],
  ["Location coverage", (p) => [...p.areas, ...p.cities].join(", ") || none],
  ["Project types", (p) => p.project_types.join(", ") || none],
  ["Portfolio", (p) => (p.portfolio.length ? <Link className="link" href={`/partners/${p.slug}`}>{p.portfolio.length} approved project{p.portfolio.length > 1 ? "s" : ""}</Link> : none)],
  ["Consultation", (p) => p.consultation_methods || none],
];

type Filters = { location: string; budget: string; service: string; speciality: string };

export function PartnerExplorer({ partners, initial }: { partners: PublicPartner[]; initial: Filters }) {
  const [filters, setFiltersState] = useState<Filters>(initial);
  // Filters live in the address, so a filtered list can be shared or bookmarked.
  const setFilters = (next: Filters) => {
    setFiltersState(next);
    const q = new URLSearchParams(Object.entries(next).filter(([, v]) => v));
    history.replaceState(null, "", q.size ? `?${q}` : location.pathname);
  };
  const [picked, setPicked] = useState<number[]>([]);

  const options = useMemo(() => ({
    location: unique(partners.flatMap((p) => [...p.areas, ...p.cities])),
    budget: ALL_BUDGETS.filter((b) => partners.some((p) => p.budget_bands.includes(b))),
    service: unique(partners.flatMap((p) => p.services)),
    speciality: unique(partners.flatMap((p) => p.specialities)),
  }), [partners]);

  const shown = partners.filter((p) =>
    (!filters.location || p.areas.includes(filters.location) || p.cities.includes(filters.location)) &&
    (!filters.budget || p.budget_bands.includes(filters.budget)) &&
    (!filters.service || p.services.includes(filters.service)) &&
    (!filters.speciality || p.specialities.includes(filters.speciality)));
  const chosen = picked.map((id) => partners.find((p) => p.id === id)!).filter(Boolean);

  const toggle = (id: number) => {
    setPicked((now) => (now.includes(id) ? now.filter((x) => x !== id) : now.length < MAX_COMPARE ? [...now, id] : now));
    track("partner_compare_toggle", { partner_id: id });
  };

  return (
    <>
      {/* The selection bar stays with the list and scrolls away at the comparison. */}
      <div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(["location", "budget", "service", "speciality"] as const).map((key) => (
          <label key={key}>
            <span className="label capitalize">{key}</span>
            <select className="field" value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}>
              <option value="">Any {key}</option>
              {options[key].map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        ))}
      </div>

      <p className="mt-5 text-muted" aria-live="polite">
        Showing {shown.length} of {partners.length} partners.{Object.values(filters).some(Boolean) && <> <button type="button" className="link cursor-pointer" onClick={() => setFilters({ location: "", budget: "", service: "", speciality: "" })}>Clear filters</button>.</>} Tick up to {MAX_COMPARE} to compare.{partners.length < 10 && " More partners coming soon."}
      </p>

      {shown.length === 0 && (
        <p className="card mt-5 p-6">
          No partner matches all of these filters. Clear a filter, or <Link href="/free-consultation" className="link">ask us to find one for you</Link>.
        </p>
      )}
      <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <li key={p.id}>
            <PartnerCard partner={p}>
              <label className="flex min-h-10 cursor-pointer items-center gap-2 font-semibold">
                <input type="checkbox" className="h-5 w-5 accent-clay" checked={picked.includes(p.id)} disabled={!picked.includes(p.id) && picked.length >= MAX_COMPARE} onChange={() => toggle(p.id)} />
                Compare
              </label>
            </PartnerCard>
          </li>
        ))}
      </ul>

      {picked.length > 0 && (
        <div className="sticky bottom-20 z-30 xl:bottom-4 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink p-4 text-ivory">
          <p>{picked.length} selected{picked.length < 2 && ": pick one more to compare"}</p>
          <WaterButton href="#compare" className="btn btn-sand btn-sm">View comparison</WaterButton>
        </div>
      )}
      </div>

      <section id="compare" aria-labelledby="compare-title" className="mt-14">
        <h2 id="compare-title" className="h2">Side-by-side comparison</h2>
        <p className="mt-2 max-w-2xl text-muted">Prices are indicative. Final quotations depend on scope, materials, measurements and site conditions.</p>
        {chosen.length < 2 ? (
          <p className="card mt-5 p-6">Tick at least two partners above to compare them.</p>
        ) : (
          <>
            <div className="card mt-5 hidden overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left text-[.98rem]">
                <thead>
                  <tr>
                    <th className="w-40 p-4"><span className="sr-only">Dimension</span></th>
                    {chosen.map((p) => (
                      <th key={p.id} scope="col" className="p-4 align-top">
                        <PartnerLogo partner={p} />
                        <span className="mt-2 block font-display font-semibold tracking-tight text-xl">{p.brand_name}</span>
                        <PartnerBadges partner={p} />
                        <button type="button" className="link mt-1 cursor-pointer text-sm" onClick={() => toggle(p.id)}>Remove</button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(([label, get]) => (
                    <tr key={label} className="border-t border-line">
                      <th scope="row" className="p-4 align-top font-semibold">{label}</th>
                      {chosen.map((p) => <td key={p.id} className="p-4 align-top">{get(p)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5 grid gap-4 md:hidden">
              {chosen.map((p) => (
                <div key={p.id} className="card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="h3">{p.brand_name}</h3>
                    <button type="button" className="link cursor-pointer text-sm" onClick={() => toggle(p.id)}>Remove</button>
                  </div>
                  <dl className="mt-3 divide-y divide-line">
                    {ROWS.map(([label, get]) => <div key={label} className="py-2"><dt className="font-semibold">{label}</dt><dd>{get(p)}</dd></div>)}
                  </dl>
                </div>
              ))}
            </div>
          </>
        )}
        <WaterButton href="/free-consultation?service=home-interiors" className="btn btn-primary mt-6" data-cta="compare-help">Ask Red Soil to help you choose</WaterButton>
      </section>

    </>
  );
}
