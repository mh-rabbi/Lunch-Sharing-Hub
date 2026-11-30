import dayjs from 'dayjs';
import {
  APP_TIMEZONE,
  dhakaToday,
  fromDbDate,
  isBeforeCutoff,
  toDbDate,
} from './time.util';

// Builds a Dhaka-local time from a UTC instant (Dhaka = UTC+6).
const dhaka = (utcIso: string) => dayjs(utcIso).tz(APP_TIMEZONE);

describe('time.util', () => {
  describe('isBeforeCutoff (cancellation 12:00)', () => {
    it('allows 11:59:59', () => {
      expect(isBeforeCutoff('12:00', dhaka('2026-11-30T05:59:59Z'))).toBe(true);
    });
    it('rejects 12:00:00 exactly', () => {
      expect(isBeforeCutoff('12:00', dhaka('2026-11-30T06:00:00Z'))).toBe(
        false,
      );
    });
  });

  describe('isBeforeCutoff (listing 13:45)', () => {
    it('allows 13:44:59', () => {
      expect(isBeforeCutoff('13:45', dhaka('2026-11-30T07:44:59Z'))).toBe(true);
    });
    it('rejects 13:45:00', () => {
      expect(isBeforeCutoff('13:45', dhaka('2026-11-30T07:45:00Z'))).toBe(
        false,
      );
    });
  });

  it('dhakaToday rolls over at Dhaka midnight, not UTC midnight', () => {
    expect(dhakaToday(dhaka('2026-11-30T17:59:59Z'))).toBe('2026-11-30');
    expect(dhakaToday(dhaka('2026-11-30T18:00:00Z'))).toBe('2026-12-01');
  });

  it('toDbDate / fromDbDate round-trip', () => {
    expect(fromDbDate(toDbDate('2026-11-30'))).toBe('2026-11-30');
  });
});
