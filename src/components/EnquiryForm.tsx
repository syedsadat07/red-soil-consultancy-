"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CUSTOM_BUDGET, MAX_LOCALITIES, SERVICE_CONFIG, answer, answerPatch, budgetText, formatRupees, localitiesOf, type Prefill, type Question, type Upload,
} from "@/lib/booking";
import { day } from "@/lib/format";
import { BUDGET_FLEX, CONSENT_TEXT, OFFERED_SERVICES, TIME_PREFERENCES, serviceLabel, type ServiceId } from "@/lib/options";
import { STEPS, stepErrors, type Enquiry, type FieldErrors } from "@/lib/validation";
import { readAttribution, track } from "./Attribution";
import { BookingCalendar } from "./BookingCalendar";
import { WaterButton } from "@/components/ui/water-ripple-button";

type Values = Omit<Enquiry, "service"> & { service: ServiceId | "" };
type Files = Record<Upload["kind"], File[]>;

type Props = {
  initialService: ServiceId | ""; initialScope: string[]; prefill?: Prefill; book: boolean; partner: string;
  slotBooking: boolean; minDate: string; maxDate: string; whatsapp: string; responseTime: string;
  workingDays: number[]; blockedDates: string;
};

const svg = (d: React.ReactNode) => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const SERVICE_ICON: Record<ServiceId, React.ReactNode> = {
  "home-interiors": svg(<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2m12-2v2" />),
  "home-renovation": svg(<path d="M5 4h12v5H5zM17 6.5h3V12h-9v3M11 15h2v6h-2z" />),
  "buy-property": svg(<path d="M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6" />),
  "sell-property": svg(<><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9m-3 3 3 3m-6 0 2 2" /></>),
};
const TIME_ICON = [
  svg(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>),
  svg(<path d="M5 17a7 7 0 0 1 14 0M12 5v2M4 12h2m12 0h2M3 17h18M7 21h10" />),
  svg(<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />),
];
const clock12 = (t: string) => {
  const h = Number(t.slice(0, 2)), m = t.slice(3, 5);
  return `${((h + 11) % 12) + 1}:${m} ${h < 12 ? "AM" : "PM"}`;
};
const ago = (iso: string) => day(new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));

const EMPTY: Values = {
  service: "", propertyType: "", projectStatus: "", scope: [], locality: "", city: "Bengaluru", pin: "", budget: "", budgetFlex: "", areaSqft: "",
  styles: [], lifestyle: [], details: {}, consultType: "",
  wantsAppointment: true, date: "", time: "", timePreference: "", name: "", mobile: "", email: "", message: "", consent: false,
};
const NO_FILES: Files = { photo: [], document: [] };
const STORE = "rs_enquiry_draft"; // contact details and the property address are deliberately not stored
const newKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export function EnquiryForm(props: Props) {
  const [v, setV] = useState<Values>(() => {
    const { propertyType = "", budget = "", localities = [] } = props.prefill ?? {};
    return {
      ...EMPTY, service: props.initialService, scope: props.initialScope, wantsAppointment: true,
      propertyType, budget, locality: localities.join(", "), details: (localities.length ? { localities } : {}) as Values["details"],
    };
  });
  const [step, setStep] = useState(props.initialService ? 1 : 0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ ref: string; appointment: boolean; link: string; uploaded: string; submittedAt: string } | null>(null);
  const [files, setFiles] = useState<Files>(NO_FILES);
  const [slots, setSlots] = useState<{ open: boolean; list: string[] } | null>(null);
  const [company, setCompany] = useState("");
  const [typing, setTyping] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(0);
  const key = useRef("");
  const started = useRef(false);
  const moved = useRef(false);

  useEffect(() => {
    startedAt.current = Date.now();
    key.current = newKey();
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as Partial<Values> | null;
      if (saved) {
        if (!OFFERED_SERVICES.some((s) => s.id === saved.service)) delete saved.service; // a draft may name a service no longer offered
        setV((now) => {
          if (now.service && saved.service !== now.service) return { ...now, locality: now.locality || (saved.locality ?? ""), city: saved.city ?? now.city, pin: saved.pin ?? "" };
          // The link the visitor just followed is newer than the draft: its single answers win, and its rooms or areas join those already chosen.
          const localities = [...new Set([...localitiesOf(now), ...localitiesOf(saved)])].slice(0, MAX_LOCALITIES);
          return {
            ...now, ...saved,
            scope: [...new Set([...now.scope, ...(saved.scope ?? [])])],
            propertyType: now.propertyType || (saved.propertyType ?? ""),
            budget: now.budget || (saved.budget ?? ""),
            locality: localities.length ? localities.join(", ") : saved.locality ?? "",
            details: { ...saved.details, ...(localities.length && { localities }) },
            wantsAppointment: props.book || saved.wantsAppointment !== false,
          };
        });
      }
    } catch { /* ignore a damaged draft */ }
  }, [props.book]);

  useEffect(() => {
    if (!started.current) return;
    const { name, mobile, email, message, consent, ...draft } = v;
    const { address, ...details } = draft.details;
    sessionStorage.setItem(STORE, JSON.stringify({ ...draft, details }));
  }, [v]);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step, done]);

  useEffect(() => {
    if (!props.slotBooking || !v.date) return setSlots(null);
    let live = true;
    fetch(`/api/slots?date=${v.date}`)
      .then((r) => r.json())
      .then((d) => live && setSlots({ open: d.open, list: d.slots }))
      .catch(() => live && setSlots({ open: false, list: [] }));
    return () => { live = false; };
  }, [v.date, props.slotBooking]);

  const begin = () => { if (!started.current) { started.current = true; track("form_start"); } };
  const clearError = (name: string) => setErrors(({ [name]: _, ...rest }) => rest);
  const set = <K extends keyof Values>(name: K, value: Values[K]) => {
    begin();
    setV((now) => ({ ...now, [name]: value }));
    clearError(name as string);
  };
  const setDetail = (name: string, value: string | string[]) => {
    begin();
    setV((now) => ({ ...now, details: { ...now.details, [name]: value } }));
    clearError(name);
  };
  const setAnswer = (q: Question, value: string | string[]) => {
    begin();
    setV((now) => ({ ...now, ...(answerPatch(now, q, value) as Partial<Values>) }));
    clearError(q.key);
  };
  const chooseService = (service: ServiceId) => {
    begin();
    clearError("service");
    if (service === v.service) return;
    // Each service asks its own questions, so earlier answers to another service's questions are cleared.
    setV((now) => ({
      ...now, service, propertyType: "", projectStatus: "", scope: [], styles: [], lifestyle: [], areaSqft: "", budget: "", budgetFlex: "",
      details: {}, consultType: "", locality: SERVICE_CONFIG[service].location.multi ? "" : now.locality,
    }));
    setFiles(NO_FILES);
  };

  const go = (next: number) => { moved.current = true; setFormError(""); setStep(next); };

  const focusFirst = (e: FieldErrors) => {
    const first = Object.keys(e)[0];
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
  };

  async function upload(token: string) {
    const parts: string[] = [];
    for (const kind of ["photo", "document"] as const) {
      const chosen = files[kind];
      if (!chosen.length) continue;
      const body = new FormData();
      body.set("token", token);
      body.set("kind", kind);
      chosen.forEach((file) => body.append("files", file));
      try {
        const up = await (await fetch("/api/project-files", { method: "POST", body })).json();
        parts.push(up.ok ? `${chosen.length} ${kind === "document" ? "document" : "file"}${chosen.length > 1 ? "s" : ""} uploaded.` : up.message);
      } catch {
        parts.push("Your files didn't upload. You can add them again from your project page.");
      }
    }
    return parts.join(" ");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    const found = stepErrors(step, v as Partial<Enquiry>);
    setErrors(found);
    if (Object.keys(found).length) return focusFirst(found);
    if (step < STEPS.length - 1) return go(step + 1);

    // Check earlier steps too, in case a restored draft is incomplete.
    for (let i = 0; i < STEPS.length; i++) {
      const problems = stepErrors(i, v as Partial<Enquiry>);
      if (Object.keys(problems).length) { setErrors(problems); go(i); return focusFirst(problems); }
    }
    setSending(true);
    setFormError("");
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...v, consultType: v.wantsAppointment ? v.consultType : "", ...readAttribution(), partner: props.partner, key: key.current, company, elapsedMs: Date.now() - startedAt.current }),
      });
      const data = await res.json();
      if (!data.ok) {
        setErrors(data.errors ?? {});
        setFormError(data.message || "Your enquiry wasn't sent. Please try again.");
        if (data.errors?.date || data.errors?.time) go(5);
        return;
      }
      track(data.appointment ? "appointment_submit" : "form_submit", { service: v.service });
      sessionStorage.removeItem(STORE);
      moved.current = true;
      // Files go up once the enquiry exists, so a failed upload never loses it.
      const uploaded = data.token ? await upload(data.token) : "";
      setDone({ ref: data.ref, appointment: data.appointment, link: data.token ? `/my/${data.token}` : "", uploaded, submittedAt: data.submittedAt });
    } catch {
      setFormError("We couldn't reach the server. Check your connection and send again; your answers are still here.");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="booking-card booking-done p-6 md:p-10" role="status">
        <span className="booking-done__check" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </span>
        <h2 ref={heading} tabIndex={-1} className="h2 mt-5 outline-none">Your request has been successfully submitted!</h2>
        <p className="mt-3 text-muted">Thank you for choosing Red Soil, {v.name.split(" ")[0]}. Our team will review your requirements and contact you on <strong className="text-ink">{v.mobile}</strong>{props.responseTime && ` ${props.responseTime}`} to confirm the details.</p>

        <div className="booking-ticket mt-6">
          <div>
            <p className="booking-ticket__label">Enquiry ID</p>
            <p className="booking-ticket__value">{done.ref}</p>
          </div>
          <div>
            <p className="booking-ticket__label">Service</p>
            <p className="booking-ticket__value">{v.service ? serviceLabel(v.service) : ""}</p>
          </div>
          <div>
            <p className="booking-ticket__label">Name</p>
            <p className="booking-ticket__value">{v.name}</p>
          </div>
          {done.appointment && (
            <div>
              <p className="booking-ticket__label">Preferred consultation (not yet confirmed)</p>
              <p className="booking-ticket__value">{[v.consultType, `${day(v.date)}, ${v.time ? clock12(v.time) : v.timePreference}`].filter(Boolean).join(" · ")}</p>
            </div>
          )}
          <div>
            <p className="booking-ticket__label">Submitted on</p>
            <p className="booking-ticket__value">{ago(done.submittedAt)}</p>
          </div>
        </div>
        {done.appointment && <p className="mt-3 text-sm text-muted">We'll confirm this time with you, or suggest another that suits.</p>}
        {done.uploaded && <p className="mt-3">{done.uploaded}</p>}

        {done.link && (
          <div className="mt-6 rounded-2xl border border-line bg-ivory p-5">
            <p className="font-semibold">Your private project page</p>
            <p className="mt-1 text-muted">Follow your enquiry, compare partner proposals and request meetings there. Bookmark it: anyone with this link can see your project.</p>
            <WaterButton href={done.link} className="btn btn-primary btn-sm mt-3">Open my project page</WaterButton>
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {props.whatsapp && (
            <WaterButton className="btn btn-primary" target="_blank" rel="noreferrer" href={`https://wa.me/${props.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello Red Soil, my enquiry ID is ${done.ref}.`)}`}>Message us on WhatsApp</WaterButton>
          )}
          <WaterButton href="/" className="btn btn-secondary">Back to home</WaterButton>
        </div>
      </div>
    );
  }

  const cfg = v.service ? SERVICE_CONFIG[v.service] : null;
  const err = (name: string) => errors[name] && <p id={`${name}-error`} className="error">{errors[name]}</p>;
  const aria = (name: string) => ({ name, "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `${name}-error` : undefined });
  const optional = (is: boolean) => is && <span className="font-normal text-muted"> (optional)</span>;

  const radios = (name: string, legend: React.ReactNode, options: readonly string[], value: string, onPick: (o: string) => void, cols?: string, clear?: () => void) => (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className={`grid grid-cols-2 gap-2.5 ${cols ?? (options.length > 4 ? "sm:grid-cols-3" : "sm:grid-cols-2")}`}>
        {options.map((o) => (
          <label key={o} className="choice">
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onPick(o)} aria-describedby={errors[name] ? `${name}-error` : undefined} />
            {o}
          </label>
        ))}
      </div>
      {clear && value && <button type="button" className="link mt-2 cursor-pointer text-sm" onClick={clear}>Clear this answer</button>}
      {err(name)}
    </fieldset>
  );

  const ask = (q: Question) => {
    const value = answer(v, q);
    const legend = <>{q.label}{optional(!q.required)}</>;
    if (q.kind === "single") {
      return <div key={q.key}>{radios(q.key, legend, q.options ?? [], value as string, (o) => setAnswer(q, o), undefined, q.required ? undefined : () => setAnswer(q, ""))}</div>;
    }
    if (q.kind === "multi") {
      const picked = value as string[];
      return (
        <fieldset key={q.key}>
          <legend className="label">{q.label}<span className="font-normal text-muted">{q.required ? " (pick any that apply)" : " (optional, pick any)"}</span></legend>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {q.options?.map((o) => (
              <label key={o} className="choice">
                <input type="checkbox" name={q.key} value={o} checked={picked.includes(o)} onChange={() => setAnswer(q, picked.includes(o) ? picked.filter((x) => x !== o) : [...picked, o])} />
                {o}
              </label>
            ))}
          </div>
          {err(q.key)}
        </fieldset>
      );
    }
    const common = { id: q.key, className: "field", value: value as string, ...aria(q.key) };
    return (
      <div key={q.key}>
        <label className="label" htmlFor={q.key}>{legend}</label>
        {q.hint && <p className="-mt-1 mb-1.5 text-sm text-muted">{q.hint}</p>}
        {q.kind === "longtext" ? (
          <textarea {...common} rows={3} maxLength={q.maxLength ?? 1000} onChange={(e) => setAnswer(q, e.target.value)} />
        ) : (
          <input {...common} type={q.kind === "date" ? "date" : "text"} inputMode={q.kind === "number" ? "numeric" : undefined} placeholder={q.placeholder}
            maxLength={q.kind === "number" ? 6 : q.maxLength ?? 120} onChange={(e) => setAnswer(q, q.kind === "number" ? e.target.value.replace(/\D/g, "") : e.target.value)} />
        )}
        {err(q.key)}
      </div>
    );
  };

  const textField = (name: "locality" | "city" | "pin" | "name" | "mobile" | "email", label: string, more: React.InputHTMLAttributes<HTMLInputElement>, isOptional = false) => (
    <div>
      <label className="label" htmlFor={name}>{label}{optional(isOptional)}</label>
      <input id={name} className="field" value={v[name]} onChange={(e) => set(name, e.target.value)} {...aria(name)} {...more} />
      {err(name)}
    </div>
  );
  const detailField = (name: string, label: string, more: React.InputHTMLAttributes<HTMLInputElement>, isOptional = true) => (
    <div>
      <label className="label" htmlFor={name}>{label}{optional(isOptional)}</label>
      <input id={name} className="field" value={String(v.details[name] ?? "")} onChange={(e) => setDetail(name, e.target.value)} {...aria(name)} {...more} />
      {err(name)}
    </div>
  );

  const places = localitiesOf(v);
  const setPlaces = (list: string[]) => { setDetail("localities", list); set("locality", list.join(", ")); };
  const addPlaces = (raw: string) => {
    const incoming = raw.split(",").map((x) => x.trim().slice(0, 40)).filter(Boolean);
    if (!incoming.length) return;
    setPlaces([...new Set([...places, ...incoming])].slice(0, MAX_LOCALITIES));
    setTyping("");
  };

  const fileList = (u: Upload) => {
    const chosen = files[u.kind];
    const id = `files-${u.kind}`;
    return (
      <div key={u.kind}>
        <label className="label" htmlFor={id}>{u.label}{optional(true)}</label>
        <input id={id} type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="field"
          onChange={(e) => setFiles((now) => ({ ...now, [u.kind]: [...(e.target.files ?? [])].slice(0, u.max) }))} />
        <p className="mt-1 text-sm text-muted">{u.hint}</p>
        {chosen.length > 0 && (
          <ul className="mt-2 text-sm">
            {chosen.map((file, i) => (
              <li key={file.name + i} className="flex items-center gap-3">
                {file.name} ({Math.ceil(file.size / 1024)} KB)
                <button type="button" className="link cursor-pointer" onClick={() => setFiles((now) => ({ ...now, [u.kind]: now[u.kind].filter((_, j) => j !== i) }))}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  const fileCount = files.photo.length + files.document.length;
  const propertySummary = cfg
    ? [...cfg.property.questions.map((q) => { const a = answer(v, q); return q.key === "areaSqft" && a ? `${a} sq ft` : a; }).flat()].filter(Boolean).join(", ")
    : "";

  return (
    <form onSubmit={submit} noValidate className="booking-card p-5 md:p-8">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold uppercase tracking-[.16em] text-clay">Step {step + 1} of {STEPS.length}</p>
        {step > 0 && v.service && <p className="rounded-full bg-sand px-3 py-1 text-sm font-medium">{serviceLabel(v.service)}</p>}
      </div>
      <ol className="booking-steps mt-4" aria-label="Form progress">
        {STEPS.map((name, i) => (
          <li key={name} data-state={i < step ? "done" : i === step ? "now" : "next"} aria-current={i === step ? "step" : undefined}>
            {i < step ? (
              <button type="button" onClick={() => { setErrors({}); go(i); }} aria-label={`Go back to ${name}`}>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
              </button>
            ) : <span>{i + 1}</span>}
            <em>{name}</em>
          </li>
        ))}
      </ol>

      <h2 ref={heading} tabIndex={-1} className="mt-7 text-2xl outline-none md:text-[1.9rem]">
        {[
          "What service are you looking for?",
          cfg?.property.heading ?? "About the property",
          cfg?.location.heading ?? "Where is it?",
          cfg?.budget.heading ?? "What is your budget?",
          cfg?.prefs.heading ?? "Your preferences",
          "How would you like to consult?",
          "How can we reach you?",
        ][step]}
      </h2>

      <div key={step} className="step-in mt-5 grid gap-5">
        {step === 0 && (
          <fieldset>
            <legend className="sr-only">Service</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {OFFERED_SERVICES.map((s) => (
                <label key={s.id} className="choice choice-tile">
                  <input type="radio" name="service" value={s.id} checked={v.service === s.id} onChange={() => chooseService(s.id)} />
                  <span className="choice-tile__icon">{SERVICE_ICON[s.id]}</span>
                  <span className="font-semibold">{s.label}</span>
                  <span className="text-sm font-normal text-muted">{s.short}</span>
                </label>
              ))}
            </div>
            {err("service")}
          </fieldset>
        )}

        {step === 1 && cfg && cfg.property.questions.map(ask)}

        {step === 2 && cfg && (
          <>
            {cfg.location.multi ? (
              <div>
                <label className="label" htmlFor="localities">{cfg.location.localityLabel}<span className="font-normal text-muted"> (add up to {MAX_LOCALITIES})</span></label>
                {places.length > 0 && (
                  <ul className="mb-2 flex flex-wrap gap-2" aria-label="Areas you added">
                    {places.map((p) => (
                      <li key={p} className="flex items-center gap-2 rounded-full bg-sand px-3 py-1 text-sm font-medium">
                        {p}
                        <button type="button" className="cursor-pointer font-bold" aria-label={`Remove ${p}`} onClick={() => setPlaces(places.filter((x) => x !== p))}>×</button>
                      </li>
                    ))}
                  </ul>
                )}
                <input
                  id="localities" className="field" value={typing} maxLength={40} placeholder="Type an area, then press Enter or comma" disabled={places.length >= MAX_LOCALITIES}
                  onChange={(e) => (e.target.value.includes(",") ? addPlaces(e.target.value) : setTyping(e.target.value))}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addPlaces(typing); } }}
                  onBlur={() => addPlaces(typing)}
                  {...aria("localities")}
                />
                {err("localities")}
              </div>
            ) : textField("locality", cfg.location.localityLabel, { placeholder: "e.g. Whitefield", autoComplete: "address-level3", maxLength: 80 })}
            {cfg.location.altLocation && detailField("altLocation", "Alternative location", { placeholder: "e.g. Sarjapur Road", maxLength: 120 })}
            <div className="grid gap-5 sm:grid-cols-2">
              {textField("city", "City", { autoComplete: "address-level2", maxLength: 60 })}
              {textField("pin", "PIN code", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 6 }, !cfg.location.pinRequired)}
            </div>
            {cfg.location.address !== "none" && (
              <div>
                <label className="label" htmlFor="address">Complete property address{optional(cfg.location.address === "optional")}</label>
                <textarea id="address" rows={2} maxLength={300} className="field" value={String(v.details.address ?? "")} onChange={(e) => setDetail("address", e.target.value)} {...aria("address")} />
                <p className="mt-1 text-sm text-muted">Only Red Soil staff see the full address. It is never sent to partners.</p>
                {err("address")}
              </div>
            )}
            {v.city.trim() && !/^(bengaluru|bangalore)$/i.test(v.city.trim()) && (
              <p className="rounded-lg border border-line bg-ivory p-4">We're serving Bengaluru first. Send your enquiry anyway and we'll tell you honestly whether we can help in {v.city.trim()}.</p>
            )}
          </>
        )}

        {step === 3 && cfg && (
          <>
            <fieldset>
              <legend className="label">{cfg.budget.label}</legend>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2">
                {[...cfg.budget.bands, CUSTOM_BUDGET].map((o) => (
                  <label key={o} className="choice">
                    <input type="radio" name="budget" value={o} checked={v.budget === o} onChange={() => set("budget", o)} aria-describedby={errors.budget ? "budget-error" : undefined} />
                    {o === CUSTOM_BUDGET ? "Enter my own amount" : o}
                  </label>
                ))}
              </div>
              {err("budget")}
            </fieldset>
            {v.budget === CUSTOM_BUDGET && (
              <div>
                <label className="label" htmlFor="budgetCustom">Amount in rupees</label>
                <input id="budgetCustom" className="field" inputMode="numeric" maxLength={10} placeholder="e.g. 1250000" value={String(v.details.budgetCustom ?? "")}
                  onChange={(e) => setDetail("budgetCustom", e.target.value.replace(/\D/g, ""))} {...aria("budgetCustom")} />
                {Boolean(v.details.budgetCustom) && <p className="mt-1 text-sm text-muted">{formatRupees(String(v.details.budgetCustom))}</p>}
                {err("budgetCustom")}
              </div>
            )}
            {cfg.budget.extra.map(ask)}
            <div>
              <label className="label" htmlFor="budgetFlex">How firm is the budget?{optional(true)}</label>
              <select id="budgetFlex" name="budgetFlex" className="field sm:max-w-xs" value={v.budgetFlex} onChange={(e) => set("budgetFlex", e.target.value)}>
                <option value="">Not sure</option>
                {BUDGET_FLEX.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
          </>
        )}

        {step === 4 && cfg && (
          <>
            {cfg.prefs.questions.map(ask)}
            {cfg.uploads.map(fileList)}
          </>
        )}

        {step === 5 && cfg && (
          <>
            <div className="booking-toggle" role="radiogroup" aria-label="Consultation or call back">
              {([[true, "Book a free consultation", "Pick how, and a day and time that suit you"], [false, "Just call me back", "We'll phone when we can"]] as const).map(([value, label, hint]) => (
                <label key={String(value)} className="booking-toggle__opt">
                  <input type="radio" name="wantsAppointment" checked={v.wantsAppointment === value} onChange={() => set("wantsAppointment", value)} />
                  <span className="font-semibold">{label}</span>
                  <span className="text-sm text-muted">{hint}</span>
                </label>
              ))}
            </div>
            {v.wantsAppointment && radios("consultType", "How would you like to consult?", cfg.consultTypes, v.consultType, (o) => set("consultType", o))}
            {v.wantsAppointment && (
              <div className="booking-picker">
                <div>
                  <p className="label" id="date-label">Choose a day</p>
                  <BookingCalendar
                    value={v.date}
                    min={props.minDate}
                    max={props.maxDate}
                    workingDays={props.slotBooking ? props.workingDays : undefined}
                    blocked={props.slotBooking ? props.blockedDates : ""}
                    invalid={Boolean(errors.date)}
                    describedBy={errors.date ? "date-error" : undefined}
                    onChange={(date) => { set("date", date); if (v.time) set("time", ""); }}
                  />
                  {err("date")}
                </div>
                <div>
                  <p className="label">{props.slotBooking ? "Choose a time" : "Preferred time"}{props.slotBooking && <span className="font-normal text-muted"> (India time)</span>}</p>
                  {props.slotBooking ? (
                    !v.date ? <p className="booking-hint">Pick a day first and the free times appear here.</p>
                    : !slots ? <p className="booking-hint">Loading times…</p>
                    : slots.list.length ? (
                      <fieldset>
                        <legend className="sr-only">Available times</legend>
                        <div className="booking-slots">
                          {slots.list.map((t) => (
                            <label key={t} className="slot">
                              <input type="radio" name="time" value={t} checked={v.time === t} onChange={() => set("time", t)} aria-describedby={errors.time ? "time-error" : undefined} />
                              <span>{clock12(t)}</span>
                            </label>
                          ))}
                        </div>
                        {err("time")}
                      </fieldset>
                    ) : <p className="error">No times are free on that date. Please choose another.</p>
                  ) : (
                    <fieldset>
                      <legend className="sr-only">Preferred time</legend>
                      <div className="grid gap-2.5">
                        {TIME_PREFERENCES.map((o, i) => (
                          <label key={o} className="choice choice-row">
                            <input type="radio" name="timePreference" value={o} checked={v.timePreference === o} onChange={() => set("timePreference", o)} aria-describedby={errors.timePreference ? "timePreference-error" : undefined} />
                            <span className="choice-tile__icon">{TIME_ICON[i]}</span>
                            {o}
                          </label>
                        ))}
                      </div>
                      {err("time")}
                    </fieldset>
                  )}
                  {v.date && (v.time || v.timePreference) && (
                    <div className="booking-summary" aria-live="polite">
                      <p className="booking-ticket__label">Your request</p>
                      <p className="booking-ticket__value">{[v.consultType, `${day(v.date)}, ${v.time ? clock12(v.time) : v.timePreference}`].filter(Boolean).join(" · ")}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
            {v.wantsAppointment && <p className="text-sm text-muted">This is a request. It's confirmed only when our team confirms it with you. The consultation is free.</p>}
          </>
        )}

        {step === 6 && cfg && (
          <>
            <dl className="grid gap-x-6 rounded-2xl bg-ivory p-4 text-[.95rem] sm:grid-cols-2">
              {([
                [0, "Service", v.service ? serviceLabel(v.service) : ""],
                [1, "Property", propertySummary],
                [2, "Location", [cfg.location.multi ? places.join(", ") : v.locality, v.city, v.pin].filter(Boolean).join(", ")],
                [3, "Budget", budgetText(v.budget, v.details)],
                [4, "Preferences", [v.scope.join(", "), v.styles.join(", "), fileCount ? `${fileCount} file${fileCount > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")],
                [5, "Consultation", v.wantsAppointment ? [v.consultType, `${v.date ? day(v.date) : ""} ${v.time ? clock12(v.time) : v.timePreference}`.trim()].filter(Boolean).join(" · ") : "Call me back"],
              ] as const).map(([at, label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-2 py-1">
                  <div><dt className="inline font-semibold">{label}: </dt><dd className="inline">{value || "Not given"}</dd></div>
                  <button type="button" className="link cursor-pointer text-sm" onClick={() => go(at)} aria-label={`Edit ${label.toLowerCase()}`}>Edit</button>
                </div>
              ))}
            </dl>
            {textField("name", "Full name", { autoComplete: "name", maxLength: 80 })}
            <div className="grid gap-5 sm:grid-cols-2">
              {textField("mobile", "Mobile number", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "98765 43210", maxLength: 20 })}
              {textField("email", "Email", { type: "email", autoComplete: "email", maxLength: 120 }, true)}
            </div>
            <div>
              <label className="label" htmlFor="message">Additional message{optional(true)}</label>
              <textarea id="message" name="message" className="field" rows={3} maxLength={1500} value={v.message} onChange={(e) => set("message", e.target.value)} />
            </div>
            <div aria-hidden="true" className="absolute -left-[9999px]">
              <label>Company<input tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} /></label>
            </div>
            <div>
              <label className="flex cursor-pointer gap-3">
                <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-clay" checked={v.consent} onChange={(e) => set("consent", e.target.checked)} {...aria("consent")} />
                <span>{CONSENT_TEXT}</span>
              </label>
              <Link href="/privacy" target="_blank" className="link ml-8 text-sm">Read the Privacy Policy</Link>
              {err("consent")}
            </div>
          </>
        )}
      </div>

      {formError && <p role="alert" className="error mt-4">{formError}</p>}

      <div className="mt-8 flex justify-between gap-3 border-t border-line pt-6">
        {step > 0 ? <WaterButton type="button" className="btn btn-secondary" onClick={() => { setErrors({}); go(step - 1); }}>Back</WaterButton> : <span />}
        <WaterButton type="submit" className="btn btn-primary min-w-36" disabled={sending}>
          {step < STEPS.length - 1 ? "Continue" : sending ? "Sending…" : "Submit enquiry"}
        </WaterButton>
      </div>
    </form>
  );
}
