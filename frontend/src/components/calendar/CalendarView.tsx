"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { QueryError } from "@/components/ui/QueryError";
import { useCalendarMonth } from "@/hooks/calendar";
import { dhakaToday } from "@/lib/time";
import { Calendar } from "./Calendar";
import { DayPanel } from "./DayPanel";

const MONTH_RE = /^\d{4}-\d{2}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Month card + daily panel. Month and selected date live in the URL
 * (?month=YYYY-MM&date=YYYY-MM-DD) so views are linkable. Needs <Suspense> above it.
 */
export function CalendarView({ myEnrollId }: { myEnrollId?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const today = dhakaToday();

  const dateParam = params.get("date");
  const date = dateParam && DATE_RE.test(dateParam) ? dateParam : today;
  const monthParam = params.get("month");
  const month =
    monthParam && MONTH_RE.test(monthParam) ? monthParam : date.slice(0, 7);

  const cal = useCalendarMonth(month);

  const go = (next: { month?: string; date?: string }) => {
    const q = new URLSearchParams({
      month: next.month ?? month,
      date: next.date ?? date,
    });
    router.replace(`${pathname}?${q}`, { scroll: false });
  };

  return (
    <div className="mt-5 grid items-start gap-5 md:grid-cols-[1fr_1.1fr]">
      <Card>
        {cal.error ? (
          <QueryError error={cal.error} onRetry={() => cal.refetch()} />
        ) : (
          <Calendar
            month={month}
            days={cal.data?.month === month ? cal.data.days : undefined}
            selected={date}
            today={today}
            onSelect={(d) => go({ date: d, month: d.slice(0, 7) })}
            onMonthChange={(m) => go({ month: m })}
          />
        )}
      </Card>
      <DayPanel date={date} myEnrollId={myEnrollId} />
    </div>
  );
}
