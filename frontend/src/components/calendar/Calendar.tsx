"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { daysInMonth, formatMonth, shiftMonth, weekdayOf } from "@/lib/time";
import type { CalendarDay } from "@/types/api";

const WEEKDAYS = [
  ["S", "Sunday"],
  ["M", "Monday"],
  ["T", "Tuesday"],
  ["W", "Wednesday"],
  ["T", "Thursday"],
  ["F", "Friday"],
  ["S", "Saturday"],
] as const;

function dayLabel(date: string, d?: CalendarDay) {
  if (!d) return date;
  const parts = [`${d.shared} shared`, `${d.booked} booked`];
  if (d.cancelled) parts.push(`${d.cancelled} cancelled`);
  return `${date}: ${parts.join(", ")}`;
}

/**
 * Month grid with orange (shared) / green (booked) dots (design §7, §14).
 * Pass `onMonthChange` for the prev/next header, `onSelect` to make days clickable.
 */
export function Calendar({
  month,
  days,
  selected,
  today,
  onSelect,
  onMonthChange,
  showLegend = true,
  variant = "light",
  className,
}: {
  month: string; // YYYY-MM
  days?: CalendarDay[];
  selected?: string | null;
  today?: string;
  onSelect?: (date: string) => void;
  onMonthChange?: (month: string) => void;
  showLegend?: boolean;
  variant?: "light" | "dark";
  className?: string;
}) {
  const dark = variant === "dark";
  const byDate = new Map(days?.map((d) => [d.date, d]));
  const count = daysInMonth(month);
  const offset = weekdayOf(`${month}-01`);
  const loading = !days;

  return (
    <div className={className}>
      <div className="mb-2.5 flex items-center justify-between">
        {onMonthChange && (
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
            className={cn(
              "grid size-10 place-items-center rounded-full border",
              dark ? "border-white/22" : "border-line",
            )}
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
        )}
        <b aria-live="polite">{formatMonth(month)}</b>
        {onMonthChange && (
          <button
            type="button"
            aria-label="Next month"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
            className={cn(
              "grid size-10 place-items-center rounded-full border",
              dark ? "border-white/22" : "border-line",
            )}
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center" aria-busy={loading}>
        {WEEKDAYS.map(([short, long], i) => (
          <div
            key={i}
            aria-hidden
            title={long}
            className={cn(
              "p-1 text-xs",
              dark ? "text-on-dark-muted" : "text-muted",
            )}
          >
            {short}
          </div>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const n = i + 1;
          const date = `${month}-${String(n).padStart(2, "0")}`;
          const d = byDate.get(date);
          const isSelected = selected === date;
          const cell = cn(
            "flex aspect-square flex-col items-center justify-center gap-[3px] rounded-xl border border-transparent font-medium",
            date === today && (dark ? "border-lime/60" : "border-forest-2"),
            isSelected &&
              "bg-action text-white shadow-[0_6px_16px_-6px_rgba(15,59,44,.6)]",
          );
          const content = (
            <>
              {n}
              <span aria-hidden className="flex h-[7px] gap-[3px]">
                {loading && (
                  <span className="h-[7px] w-[7px] skeleton rounded-full" />
                )}
                {d?.hasShared && (
                  <i className="size-[7px] animate-pop rounded-full bg-orange" />
                )}
                {d?.hasBooked && (
                  <i className="size-[7px] animate-pop rounded-full bg-green" />
                )}
              </span>
            </>
          );
          return (
            <div key={date}>
              {onSelect ? (
                <button
                  type="button"
                  aria-label={dayLabel(date, d)}
                  aria-pressed={isSelected}
                  aria-current={date === today ? "date" : undefined}
                  onClick={() => onSelect(date)}
                  className={cn(
                    cell,
                    "w-full",
                    !isSelected &&
                      (dark ? "hover:bg-white/10" : "hover:bg-glass"),
                  )}
                >
                  {content}
                </button>
              ) : (
                <div aria-label={dayLabel(date, d)} className={cell}>
                  {content}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showLegend && <CalendarLegend dark={dark} />}
    </div>
  );
}

export function CalendarLegend({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={cn(
        "mt-2.5 flex gap-3.5 text-[13px]",
        dark ? "text-on-dark-muted" : "text-muted",
      )}
    >
      <span className="flex items-center gap-1.5">
        <i aria-hidden className="size-[9px] rounded-full bg-orange" />
        Shared
      </span>
      <span className="flex items-center gap-1.5">
        <i aria-hidden className="size-[9px] rounded-full bg-green" />
        Booked
      </span>
    </div>
  );
}
