// All campus times are in IST (UTC+05:30) regardless of where the server runs.
const OFFSET_MIN = Number(process.env.NEXT_PUBLIC_TZ_OFFSET_MIN ?? 330);

function shifted(d: Date) {
  return new Date(d.getTime() + OFFSET_MIN * 60_000);
}

export function dateKey(d: Date = new Date()): string {
  return shifted(d).toISOString().slice(0, 10);
}

export function today(): string {
  return dateKey(new Date());
}

export function addDays(date: string, n: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** minutes since local midnight */
export function minutesOfDay(d: Date = new Date()): number {
  const s = shifted(d);
  return s.getUTCHours() * 60 + s.getUTCMinutes();
}

export function hm(s: string): number {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
}

export function fmtHM(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ap}`;
}

export function fmtSlotTime(s: string) {
  return fmtHM(hm(s));
}

/** ISO timestamp for a local date + minutes-of-day */
export function isoAt(date: string, minutes: number): string {
  const base = new Date(date + "T00:00:00Z").getTime();
  return new Date(base + (minutes - OFFSET_MIN) * 60_000).toISOString();
}

export function localTime(iso: string): string {
  return fmtHM(minutesOfDay(new Date(iso)));
}

export function weekday(date: string): number {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function prettyDate(date: string): string {
  const d = new Date(date + "T00:00:00Z");
  return `${DAY_NAMES[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

export function prettyDateTime(iso: string): string {
  return `${prettyDate(dateKey(new Date(iso)))} • ${localTime(iso)}`;
}

export function hoursSince(iso: string): number {
  return (Date.now() - new Date(iso).getTime()) / 3_600_000;
}

export function relative(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export function monthKey(date: string) {
  return date.slice(0, 7);
}
