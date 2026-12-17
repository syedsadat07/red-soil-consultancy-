"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { day } from "@/lib/format";
import { BUDGET_FLEX, BUDGETS, CONSENT_TEXT, LIFESTYLE, STYLES, SERVICES, SERVICE_FORM, TIME_PREFERENCES, serviceLabel, type ServiceId } from "@/lib/options";
import { STEPS, stepErrors, type Enquiry, type FieldErrors } from "@/lib/validation";
import { readAttribution, track } from "./Attribution";
import { WaterButton } from "@/components/ui/water-ripple-button";

type Values = Omit<Enquiry, "service"> & { service: ServiceId | "" };

type Props = {
  initialService: ServiceId | ""; initialScope: string[]; book: boolean; partner: string;
  slotBooking: boolean; minDate: string; maxDate: string; whatsapp: string; responseTime: string;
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
      <div className="card p-7 md:p-10" role="status">
        <h2 ref={heading} tabIndex={-1} className="h2">Thank you, {v.name.split(" ")[0]}</h2>
        <p className="mt-4">Your reference number is <strong className="rounded bg-ivory px-2 py-1 text-lg">{done.ref}</strong></p>
        {done.uploaded && <p className="mt-3">{done.uploaded}</p>}
        {done.link && (
          <div className="mt-5 rounded-lg border border-line bg-ivory p-4">
            <p className="font-semibold">Your private project page</p>
            <p className="mt-1 text-muted">Follow your brief, compare studio proposals and request meetings there. Bookmark it: anyone with this link can see your project.</p>
            <WaterButton href={done.link} className="btn btn-primary btn-sm mt-3">Open my project page</WaterButton>
          </div>
        )}
        <p className="mt-4">Our team will contact you on {v.mobile}{props.responseTime && ` ${props.responseTime}`}.</p>
        {done.appointment && (
          <p className="mt-3 rounded-lg border border-line bg-ivory p-4">
            <strong>Consultation requested, not yet confirmed:</strong> {day(v.date)}, {v.time || v.timePreference}. We'll confirm or suggest another time.
          </p>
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
    <form onSubmit={submit} noValidate className="card p-5 md:p-8">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
        {step > 0 && v.service && <p className="text-sm text-muted">{serviceLabel(v.service)}</p>}
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-ivory" role="progressbar" aria-label="Form progress" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1}>
        <div className="h-full bg-soil" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>

      <h2 ref={heading} tabIndex={-1} className="mt-6 text-2xl outline-none">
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
                <label key={s.id} className="choice flex-col !items-start">
                  <input type="radio" name="service" value={s.id} checked={v.service === s.id} onChange={() => chooseService(s.id)} />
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
            <div className="grid gap-2.5 sm:grid-cols-2">
              {[[true, "Yes, book a consultation"], [false, "No, just call me back"]].map(([value, label]) => (
                <label key={String(value)} className="choice">
                  <input type="radio" name="wantsAppointment" checked={v.wantsAppointment === value} onChange={() => set("wantsAppointment", value as boolean)} />
                  {label as string}
                </label>
              ))}
            </div>
            {v.wantsAppointment && (
              <>
                {textField("date", "Preferred date", { type: "date", min: props.minDate, max: props.maxDate })}
                {props.slotBooking ? (
                  !v.date ? <p className="text-muted">Choose a date to see the free times.</p>
                  : !slots ? <p className="text-muted">Loading times…</p>
                  : slots.list.length ? choices("time", "Available times (India time)", slots.list, "sm:grid-cols-4")
                  : <p className="error">No times are free on that date. Please choose another.</p>
                ) : (
                  choices("timePreference", "Preferred time", TIME_PREFERENCES, "sm:grid-cols-3")
                )}
                <p className="text-muted">This is a request. It's confirmed only when our team confirms it with you.</p>
              </>
            )}
          </>
        )}

        {step === 6 && (
          <>
            <dl className="grid gap-x-6 rounded-lg bg-ivory p-4 text-[.95rem] sm:grid-cols-2">
              {([
                [0, "Service", v.service ? serviceLabel(v.service) : ""],
                [1, "Property", [v.propertyType, v.projectStatus].filter(Boolean).join(", ")],
                [2, "Location", [v.locality, v.city, v.pin].filter(Boolean).join(", ")],
                [3, "Budget", v.budget],
                [4, "Preferences", [v.styles.join(", "), v.areaSqft && `${v.areaSqft} sq ft`, files.length ? `${files.length} file${files.length > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")],
                [5, "Consultation", v.wantsAppointment ? `${v.date ? day(v.date) : ""} ${v.time || v.timePreference}` : "Call me back"],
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

      <div className="mt-7 flex justify-between gap-3">
        {step > 0 ? <WaterButton type="button" className="btn btn-secondary" onClick={() => { setErrors({}); go(step - 1); }}>Back</WaterButton> : <span />}
        <WaterButton type="submit" className="btn btn-primary min-w-36" disabled={sending}>
          {step < STEPS.length - 1 ? "Continue" : sending ? "Sending…" : "Send enquiry"}
        </WaterButton>
      </div>
    </form>
  );
}
