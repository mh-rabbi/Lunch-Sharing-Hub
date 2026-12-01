// Dhaka-time formatting (design §18). Rules:
// - ISO timestamps → formatted in Asia/Dhaka.
// - 'YYYY-MM-DD' date-only strings are already Dhaka dates: parsed as UTC
//   midnight and formatted in UTC so no local-timezone shift can happen.

const TZ = "Asia/Dhaka";

const timeFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  hour: "numeric",
  minute: "2-digit",
});
const dayMonthFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  day: "numeric",
  month: "short",
});
const hourFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  hour: "numeric",
  hourCycle: "h23",
});

/** '2026-11-30T05:20:00Z' → '11:20 AM' */
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));

/** '2026-11-30T05:20:00Z' → '30 Nov, 11:20 AM' */
export const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${dayMonthFmt.format(d)}, ${timeFmt.format(d)}`;
};

function utcDate(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

const longDateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const shortDateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** '2026-11-30' → 'Monday, 30 November 2026' (long) or '30 Nov 2026' (short) */
export function formatDateOnly(
  date: string,
  style: "long" | "short" = "short",
): string {
  const d = utcDate(date);
  if (style === "short") return shortDateFmt.format(d);
  // Build from parts so the output is always 'Weekday, D Month YYYY' (ICU versions differ on commas).
  const p = Object.fromEntries(
    longDateFmt.formatToParts(d).map((x) => [x.type, x.value]),
  );
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}

/** Day of week for a date-only string: 0 = Sunday. */
export const weekdayOf = (date: string) => utcDate(date).getUTCDay();

/** '13:45' → '1:45 PM' */
export function formatHHmm(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** 'Good morning' / 'Good afternoon' / 'Good evening' by Dhaka hour. */
export function greeting(now: Date = new Date()): string {
  const h = Number(hourFmt.format(now));
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

/** '2026-11' → 'November 2026' */
export function formatMonth(month: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(utcDate(`${month}-01`));
}

/** ('2026-12', 1) → '2027-01' */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const total = y * 12 + (m - 1) + delta;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** '2026-02' → 28 */
export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

const isoDateFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
/** Today's Dhaka date 'YYYY-MM-DD'. Display only (calendar highlight); never for deadlines. */
export const dhakaToday = (now: Date = new Date()) => isoDateFmt.format(now);
