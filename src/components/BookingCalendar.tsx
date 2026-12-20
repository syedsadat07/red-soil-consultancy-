"use client";
// A month calendar for choosing the consultation day. Dates are plain YYYY-MM-DD strings,
// worked out in UTC so the day never shifts with the visitor's time zone.
import { useId, useState } from "react";

type Props = {
  value: string;
  min: string;
  max: string;
  onChange: (date: string) => void;
  /** 0 = Sunday. When given, other weekdays cannot be chosen. */
  workingDays?: number[];
  /** dates, separated by spaces or commas, that cannot be chosen */
  blocked?: string;
  invalid?: boolean;
  describedBy?: string;
};

const WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const monthOf = (date: string) => ({ y: Number(date.slice(0, 4)), m: Number(date.slice(5, 7)) - 1 });
const monthName = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const fullName = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function BookingCalendar({ value, min, max, onChange, workingDays, blocked = "", invalid, describedBy }: Props) {
  const [view, setView] = useState(() => monthOf(value || min));
  const heading = useId();
  const off = new Set(blocked.split(/[\s,]+/).filter(Boolean));
  const first = new Date(Date.UTC(view.y, view.m, 1));
  const lead = first.getUTCDay();
  const days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();

  const lo = monthOf(min), hi = monthOf(max);
  const canPrev = view.y > lo.y || (view.y === lo.y && view.m > lo.m);
  const canNext = view.y < hi.y || (view.y === hi.y && view.m < hi.m);
  const shift = (by: number) => setView(({ y, m }) => { const n = new Date(Date.UTC(y, m + by, 1)); return { y: n.getUTCFullYear(), m: n.getUTCMonth() }; });

  const blockedDay = (date: string) => {
    if (date < min || date > max || off.has(date)) return true;
    return Boolean(workingDays) && !workingDays!.includes(new Date(`${date}T00:00:00Z`).getUTCDay());
  };

  return (
    <fieldset name="date" tabIndex={-1} aria-describedby={describedBy} aria-invalid={invalid || undefined} className={`booking-cal ${invalid ? "is-invalid" : ""}`}>
      <legend className="sr-only">Choose a day</legend>
      <div className="booking-cal__head">
        <button type="button" className="booking-cal__nav" onClick={() => shift(-1)} disabled={!canPrev} aria-label="Previous month">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        <p id={heading} className="booking-cal__month" aria-live="polite">{monthName.format(first)}</p>
        <button type="button" className="booking-cal__nav" onClick={() => shift(1)} disabled={!canNext} aria-label="Next month">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
        </button>
      </div>
      <div className="booking-cal__week" aria-hidden="true">{WEEK.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="booking-cal__grid" role="group" aria-labelledby={heading}>
        {Array.from({ length: lead }, (_, i) => <span key={`gap${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = iso(view.y, view.m, i + 1);
          const disabled = blockedDay(date);
          const selected = date === value;
          return (
            <button
              key={date}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              aria-label={fullName.format(new Date(`${date}T00:00:00Z`))}
              data-today={date === min || undefined}
              className="booking-cal__day"
              onClick={() => onChange(date)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
