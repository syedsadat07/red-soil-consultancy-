// Consultation dates and times, always worked out in India time.
import "server-only";
import { query } from "./db";
import type { Settings } from "./settings";

const IST = "Asia/Kolkata";
export const todayIST = () => new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(new Date());
export const timeIST = () => new Intl.DateTimeFormat("en-GB", { timeZone: IST, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function isWorkingDate(date: string, s: Settings) {
  if (date < todayIST() || date > addDays(todayIST(), 60)) return false;
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return s.workingDays.includes(day) && !s.blockedDates.split(/[\s,]+/).includes(date);
}

export async function availableSlots(date: string, s: Settings): Promise<string[]> {
  if (!s.slotBooking || !isWorkingDate(date, s)) return [];
  const taken = await query<{ time: string; n: number }>(
    "SELECT time, count(*)::int AS n FROM appointments WHERE date = $1 AND time <> '' AND status NOT IN ('Cancelled') GROUP BY time",
    [date],
  );
  const full = new Set(taken.filter((t) => t.n >= s.slotCapacity).map((t) => t.time));
  const step = Math.max(15, s.slotMinutes);
  const out: string[] = [];
  const earliest = date === todayIST() ? minutes(timeIST()) + 60 : 0;
  for (let m = minutes(s.dayStart); m + step <= minutes(s.dayEnd); m += step) {
    if (m >= earliest && !full.has(clock(m))) out.push(clock(m));
  }
  return out;
}
