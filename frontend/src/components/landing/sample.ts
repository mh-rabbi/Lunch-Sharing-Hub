// Illustrative sample data for the landing page only (not real accounts).
// Never reuse the prototype's demo login IDs here.
import type { CalendarDay } from "@/types/api";

export const P = (enrollId: string, name: string) => ({ enrollId, name });

export const SAMPLE_MEALS = [
  {
    owner: P("1007", "Sadia Islam"),
    listed: "9:42 AM",
    booker: P("1032", "Imran Hossain"),
  },
  { owner: P("1011", "Mehedi Hasan"), listed: "10:05 AM", booker: null },
  { owner: P("1034", "Shafin Reza"), listed: "10:18 AM", booker: null },
  {
    owner: P("1029", "Tasnim Akter"),
    listed: "10:31 AM",
    booker: P("1040", "Arif Khan"),
  },
];

/** November 2026 activity, same shape as GET /calendar?month= (Fri/Sat off). */
export const SAMPLE_MONTH = "2026-11";
export const SAMPLE_DAYS: CalendarDay[] = Array.from({ length: 30 }, (_, i) => {
  const d = i + 1;
  const weekday = new Date(Date.UTC(2026, 10, d)).getUTCDay();
  const any = weekday !== 5 && weekday !== 6 && (d * 7 + 10) % 5 !== 0;
  const booked = any && (d * 3 + 10) % 4 !== 0;
  return {
    date: `2026-11-${String(d).padStart(2, "0")}`,
    shared: any ? 5 : 0,
    booked: booked ? 4 : 0,
    available: any ? (booked ? 1 : 5) : 0,
    cancelled: 0,
    hasShared: any,
    hasBooked: booked,
  };
});
