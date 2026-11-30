import dayjs, { Dayjs } from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);
dayjs.extend(timezone);

/** All business dates and deadlines use this zone (UTC+6, no DST). */
export const APP_TIMEZONE = 'Asia/Dhaka';

let fixedNow: Date | null = null;

/**
 * TEST ONLY: freeze business time (e.g. '2030-01-15T13:44:59+06:00'); pass null to reset.
 * Disabled in production.
 */
export function setNowForTesting(value: string | Date | null): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('setNowForTesting is not allowed in production');
  }
  fixedNow = value === null ? null : new Date(value);
}

export function dhakaNow(): Dayjs {
  return dayjs(fixedNow ?? undefined).tz(APP_TIMEZONE);
}

/** Today's date in Dhaka as `YYYY-MM-DD`. */
export function dhakaToday(now: Dayjs = dhakaNow()): string {
  return now.format('YYYY-MM-DD');
}

/**
 * True if `now` (Dhaka) is strictly before the `HH:mm` cutoff of the same day.
 * Cutoff is exclusive: 11:59:59 < '12:00' is true, 12:00:00 is false.
 */
export function isBeforeCutoff(
  cutoff: string,
  now: Dayjs = dhakaNow(),
): boolean {
  const [h, m] = cutoff.split(':').map(Number);
  const nowSeconds = now.hour() * 3600 + now.minute() * 60 + now.second();
  return nowSeconds < h * 3600 + m * 60;
}

/** Converts `YYYY-MM-DD` to the Date value Prisma expects for a `@db.Date` column. */
export function toDbDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

/** Instant when the given Dhaka calendar day starts (for timestamp range filters). */
export function dhakaDayStart(date: string): Date {
  return dayjs.tz(`${date} 00:00:00`, APP_TIMEZONE).toDate();
}

/** Formats an instant as Dhaka local `YYYY-MM-DD HH:mm:ss` (for CSV exports). */
export function formatDhaka(value: Date | null | undefined): string {
  return value
    ? dayjs(value).tz(APP_TIMEZONE).format('YYYY-MM-DD HH:mm:ss')
    : '';
}

/** True for a real calendar date in `YYYY-MM-DD` (rejects e.g. 2026-02-30). */
export function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const d = toDbDate(value);
  return !isNaN(d.getTime()) && fromDbDate(d) === value;
}

/** Converts a `@db.Date` value back to `YYYY-MM-DD`. */
export function fromDbDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
