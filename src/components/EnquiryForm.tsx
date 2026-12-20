"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { day } from "@/lib/format";
import { BUDGET_FLEX, BUDGETS, CONSENT_TEXT, LIFESTYLE, STYLES, SERVICES, SERVICE_FORM, TIME_PREFERENCES, serviceLabel, type ServiceId } from "@/lib/options";
import { STEPS, stepErrors, type Enquiry, type FieldErrors } from "@/lib/validation";
import { readAttribution, track } from "./Attribution";
import { BookingCalendar } from "./BookingCalendar";
import { WaterButton } from "@/components/ui/water-ripple-button";

type Values = Omit<Enquiry, "service"> & { service: ServiceId | "" };

type Props = {
  initialService: ServiceId | ""; initialScope: string[]; book: boolean; partner: string;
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

const EMPTY: Values = {
  service: "", propertyType: "", projectStatus: "", scope: [], locality: "", city: "Bengaluru", pin: "", budget: "", budgetFlex: "", areaSqft: "", styles: [], lifestyle: [],
  wantsAppointment: false, date: "", time: "", timePreference: "", name: "", mobile: "", email: "", message: "", consent: false,
};
const STORE = "rs_enquiry_draft"; // contact details are deliberately not stored
const newKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export function EnquiryForm(props: Props) {
  const [v, setV] = useState<Values>({ ...EMPTY, service: props.initialService, scope: props.initialScope, wantsAppointment: props.book });
  const [step, setStep] = useState(props.initialService ? 1 : 0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ ref: string; appointment: boolean; link: string; uploaded: string } | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [slots, setSlots] = useState<{ open: boolean; list: string[] } | null>(null);
  const [company, setCompany] = useState("");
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
        if (!SERVICES.some((s) => s.id === saved.service)) delete saved.service; // a draft may name a service no longer offered
        setV((now) => {
          if (now.service && saved.service !== now.service) return { ...now, locality: saved.locality ?? "", city: saved.city ?? now.city, pin: saved.pin ?? "" };
          return { ...now, ...saved, wantsAppointment: props.book || Boolean(saved.wantsAppointment) };
        });
      }
    } catch { /* ignore a damaged draft */ }
  }, [props.book]);

  useEffect(() => {
    if (!started.current) return;
    const { name, mobile, email, message, consent, ...draft } = v;
    sessionStorage.setItem(STORE, JSON.stringify(draft));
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

  const set = <K extends keyof Values>(name: K, value: Values[K]) => {
    if (!started.current) { started.current = true; track("form_start"); }
    setV((now) => ({ ...now, [name]: value }));
    setErrors(({ [name as string]: _, ...rest }) => rest);
  };
  const chooseService = (service: ServiceId) => {
    set("service", service);
    if (service !== v.service) setV((now) => ({ ...now, service, propertyType: "", projectStatus: "", scope: [] }));
  };

  const go = (next: number) => { moved.current = true; setFormError(""); setStep(next); };

  const focusFirst = (e: FieldErrors) => {
    const first = Object.keys(e)[0];
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
  };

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
        body: JSON.stringify({ ...v, ...readAttribution(), partner: props.partner, key: key.current, company, elapsedMs: Date.now() - startedAt.current }),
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
      // Files go up once the project exists, so a failed upload never loses the enquiry.
      let uploaded = "";
      if (files.length && data.token) {
        const body = new FormData();
        body.set("token", data.token);
        files.forEach((file) => body.append("files", file));
        try {
          const up = await (await fetch("/api/project-files", { method: "POST", body })).json();
          uploaded = up.ok ? `${files.length} file${files.length > 1 ? "s" : ""} uploaded.` : up.message;
        } catch {
          uploaded = "Your files didn't upload. You can add them again from your project page.";
        }
      }
      setDone({ ref: data.ref, appointment: data.appointment, link: data.token ? `/my/${data.token}` : "", uploaded });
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
        <h2 ref={heading} tabIndex={-1} className="h2 mt-5 outline-none">{done.appointment ? "Your slot is requested" : "Thank you"}, {v.name.split(" ")[0]}</h2>
        <p className="mt-3 text-muted">Our team will contact you on <strong className="text-ink">{v.mobile}</strong>{props.responseTime && ` ${props.responseTime}`}.</p>

        <div className="booking-ticket mt-6">
          <div>
            <p className="booking-ticket__label">Reference</p>
            <p className="booking-ticket__value">{done.ref}</p>
          </div>
          {done.appointment && (
            <div>
              <p className="booking-ticket__label">Consultation (not yet confirmed)</p>
              <p className="booking-ticket__value">{day(v.date)}, {v.time ? clock12(v.time) : v.timePreference}</p>
            </div>
          )}
          <div>
            <p className="booking-ticket__label">Service</p>
            <p className="booking-ticket__value">{v.service ? serviceLabel(v.service) : ""}</p>
          </div>
        </div>
        {done.appointment && <p className="mt-3 text-sm text-muted">We'll confirm this time with you, or suggest another that suits.</p>}
        {done.uploaded && <p className="mt-3">{done.uploaded}</p>}

        {done.link && (
          <div className="mt-6 rounded-2xl border border-line bg-ivory p-5">
            <p className="font-semibold">Your private project page</p>
            <p className="mt-1 text-muted">Follow your brief, compare studio proposals and request meetings there. Bookmark it: anyone with this link can see your project.</p>
            <WaterButton href={done.link} className="btn btn-primary btn-sm mt-3">Open my project page</WaterButton>
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {props.whatsapp && (
            <WaterButton className="btn btn-primary" target="_blank" rel="noreferrer" href={`https://wa.me/${props.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello Red Soil, my enquiry reference is ${done.ref}.`)}`}>Message us on WhatsApp</WaterButton>
          )}
          <WaterButton href="/" className="btn btn-secondary">Back to home</WaterButton>
        </div>
      </div>
    );
  }

  const cfg = v.service ? SERVICE_FORM[v.service] : null;
  const err = (name: string) => errors[name] && <p id={`${name}-error`} className="error">{errors[name]}</p>;
  const aria = (name: string) => ({ name, "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `${name}-error` : undefined });

  const choices = (name: "propertyType" | "projectStatus" | "budget" | "time" | "timePreference", legend: string, options: readonly string[], cols = "sm:grid-cols-2", optional = false) => (
    <fieldset>
      <legend className="label">{legend}{optional && <span className="font-normal text-muted"> (optional)</span>}</legend>
      <div className={`grid grid-cols-2 gap-2.5 ${cols}`}>
        {options.map((o) => (
          <label key={o} className="choice">
            <input type="radio" name={name} value={o} checked={v[name] === o} onChange={() => set(name, o)} aria-describedby={errors[name] ? `${name}-error` : undefined} />
            {o}
          </label>
        ))}
      </div>
      {err(name)}
    </fieldset>
  );

  const textField = (name: "locality" | "city" | "pin" | "name" | "mobile" | "email" | "date", label: string, more: React.InputHTMLAttributes<HTMLInputElement>, optional = false) => (
    <div>
      <label className="label" htmlFor={name}>{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
      <input id={name} className="field" value={v[name]} onChange={(e) => set(name, e.target.value)} {...aria(name)} {...more} />
      {err(name)}
    </div>
  );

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
          cfg?.propertyQuestion ?? "About the property",
          cfg?.locationQuestion ?? "Where is it?",
          cfg?.budgetQuestion ?? "What is your budget?",
          "Style and preferences",
          "Would you like a consultation time?",
          "How can we reach you?",
        ][step]}
      </h2>

      <div key={step} className="step-in mt-5 grid gap-5">
        {step === 0 && (
          <fieldset>
            <legend className="sr-only">Service</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {SERVICES.map((s) => (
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

        {step === 1 && cfg && (
          <>
            {choices("propertyType", "Property type", cfg.propertyTypes, "sm:grid-cols-3", !cfg.propertyRequired)}
            {cfg.scopes && (
              <fieldset>
                <legend className="label">{cfg.scopeQuestion}<span className="font-normal text-muted"> (optional, pick any)</span></legend>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {cfg.scopes.map((o) => (
                    <label key={o} className="choice">
                      <input type="checkbox" checked={v.scope.includes(o)} onChange={() => set("scope", v.scope.includes(o) ? v.scope.filter((x) => x !== o) : [...v.scope, o])} />
                      {o}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {choices("projectStatus", cfg.statusQuestion, cfg.statuses, "sm:grid-cols-2", !cfg.statusRequired)}
          </>
        )}

        {step === 2 && (
          <>
            {textField("locality", "Area or locality", { placeholder: "e.g. Whitefield", autoComplete: "address-level3", maxLength: 80 })}
            <div className="grid gap-5 sm:grid-cols-2">
              {textField("city", "City", { autoComplete: "address-level2", maxLength: 60 })}
              {textField("pin", "PIN code", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 6 })}
            </div>
            {v.city.trim() && !/^(bengaluru|bangalore)$/i.test(v.city.trim()) && (
              <p className="rounded-lg border border-line bg-ivory p-4">We're serving Bengaluru first. Send your enquiry anyway and we'll tell you honestly whether we can help in {v.city.trim()}.</p>
            )}
          </>
        )}

        {step === 3 && choices("budget", "Expected budget", BUDGETS)}

        {step === 4 && (
          <>
            <fieldset>
              <legend className="label">Styles you like<span className="font-normal text-muted"> (optional, pick any)</span></legend>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {STYLES.map((o) => (
                  <label key={o} className="choice">
                    <input type="checkbox" checked={v.styles.includes(o)} onChange={() => set("styles", v.styles.includes(o) ? v.styles.filter((x) => x !== o) : [...v.styles, o])} />
                    {o}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="label">Anything a designer should plan around?<span className="font-normal text-muted"> (optional)</span></legend>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {LIFESTYLE.map((o) => (
                  <label key={o} className="choice">
                    <input type="checkbox" checked={v.lifestyle.includes(o)} onChange={() => set("lifestyle", v.lifestyle.includes(o) ? v.lifestyle.filter((x) => x !== o) : [...v.lifestyle, o])} />
                    {o}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="areaSqft">Approximate area in sq ft<span className="font-normal text-muted"> (optional)</span></label>
                <input id="areaSqft" className="field" inputMode="numeric" maxLength={6} value={v.areaSqft} onChange={(e) => set("areaSqft", e.target.value)} {...aria("areaSqft")} />
                {err("areaSqft")}
              </div>
              <div>
                <label className="label" htmlFor="budgetFlex">How firm is the budget?<span className="font-normal text-muted"> (optional)</span></label>
                <select id="budgetFlex" name="budgetFlex" className="field" value={v.budgetFlex} onChange={(e) => set("budgetFlex", e.target.value)}>
                  <option value="">Not sure</option>
                  {BUDGET_FLEX.map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="files">Floor plan, photos or an existing quotation<span className="font-normal text-muted"> (optional)</span></label>
              <input id="files" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="field" onChange={(e) => setFiles([...(e.target.files ?? [])].slice(0, 8))} />
              <p className="mt-1 text-sm text-muted">JPG, PNG, WebP or PDF, up to 5 MB each. Only Red Soil and the studios your brief is sent to can open them.</p>
              {files.length > 0 && (
                <ul className="mt-2 text-sm">
                  {files.map((file, i) => (
                    <li key={file.name + i} className="flex items-center gap-3">
                      {file.name} ({Math.ceil(file.size / 1024)} KB)
                      <button type="button" className="link cursor-pointer" onClick={() => setFiles(files.filter((_, j) => j !== i))}>Remove</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <div className="booking-toggle" role="radiogroup" aria-label="Consultation or call back">
              {([[true, "Book a free consultation", "Pick a day and time that suits you"], [false, "Just call me back", "We'll phone when we can"]] as const).map(([value, label, hint]) => (
                <label key={String(value)} className="booking-toggle__opt">
                  <input type="radio" name="wantsAppointment" checked={v.wantsAppointment === value} onChange={() => set("wantsAppointment", value)} />
                  <span className="font-semibold">{label}</span>
                  <span className="text-sm text-muted">{hint}</span>
                </label>
              ))}
            </div>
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
                      {err("timePreference")}
                    </fieldset>
                  )}
                  {v.date && (v.time || v.timePreference) && (
                    <div className="booking-summary" aria-live="polite">
                      <p className="booking-ticket__label">Your request</p>
                      <p className="booking-ticket__value">{day(v.date)}, {v.time ? clock12(v.time) : v.timePreference}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
            {v.wantsAppointment && <p className="text-sm text-muted">This is a request. It's confirmed only when our team confirms it with you. The consultation is free.</p>}
          </>
        )}

        {step === 6 && (
          <>
            <dl className="grid gap-x-6 rounded-2xl bg-ivory p-4 text-[.95rem] sm:grid-cols-2">
              {([
                [0, "Service", v.service ? serviceLabel(v.service) : ""],
                [1, "Property", [v.propertyType, v.projectStatus].filter(Boolean).join(", ")],
                [2, "Location", [v.locality, v.city, v.pin].filter(Boolean).join(", ")],
                [3, "Budget", v.budget],
                [4, "Preferences", [v.styles.join(", "), v.areaSqft && `${v.areaSqft} sq ft`, files.length ? `${files.length} file${files.length > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")],
                [5, "Consultation", v.wantsAppointment ? `${v.date ? day(v.date) : ""} ${v.time ? clock12(v.time) : v.timePreference}` : "Call me back"],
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
              <label className="label" htmlFor="message">Anything else we should know?<span className="font-normal text-muted"> (optional)</span></label>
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
          {step < STEPS.length - 1 ? "Continue" : sending ? "Sending…" : "Send enquiry"}
        </WaterButton>
      </div>
    </form>
  );
}
