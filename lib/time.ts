// All campus times are in IST (UTC+05:30) regardless of where the server runs.
const OFFSET_MIN = Number(process.env.NEXT_PUBLIC_TZ_OFFSET_MIN ?? 330);

function shifted(d: Date) {
  return new Date(d.getTime() + OFFSET_MIN * 60_000);
}

/** YYYY-MM-DD for a moment, in IST. */
export function dateKey(d: Date = new Date()): string {
  return shifted(d).toISOString().slice(0, 10);
}

/** Today's date in IST as YYYY-MM-DD. */
export function today(): string {
  return dateKey(new Date());
}

/** Date n days after (or before, if negative) a YYYY-MM-DD date. */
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

/** "HH:MM" to minutes after midnight. */
export function hm(s: string): number {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
}

/** Minutes after midnight to "8:30 AM". */
export function fmtHM(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ap}`;
}

/** "HH:MM" to "8:30 AM". */
export function fmtSlotTime(s: string) {
  return fmtHM(hm(s));
}

/** ISO timestamp for a local date + minutes-of-day */
export function isoAt(date: string, minutes: number): string {
  const base = new Date(date + "T00:00:00Z").getTime();
  return new Date(base + (minutes - OFFSET_MIN) * 60_000).toISOString();
}

/** Clock time of an ISO timestamp in IST. */
export function localTime(iso: string): string {
  return fmtHM(minutesOfDay(new Date(iso)));
}

/** Day of week of a YYYY-MM-DD date (0 = Sunday). */
export function weekday(date: string): number {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

/** Short weekday names, Sunday first. */
export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** Short month names. */
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Tue, Dec 9" for a YYYY-MM-DD date. */
export function prettyDate(date: string): string {
  const d = new Date(date + "T00:00:00Z");
  return `${DAY_NAMES[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/** "Tue, Dec 9 • 1:05 PM" for an ISO timestamp. */
export function prettyDateTime(iso: string): string {
  return `${prettyDate(dateKey(new Date(iso)))} • ${localTime(iso)}`;
}

/** Hours elapsed since an ISO timestamp. */
export function hoursSince(iso: string): number {
  return (Date.now() - new Date(iso).getTime()) / 3_600_000;
}

/** "5 min ago", "3 h ago" or a date for older timestamps. */
export function relative(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

/** YYYY-MM of a date. */
export function monthKey(date: string) {
  return date.slice(0, 7);
}
