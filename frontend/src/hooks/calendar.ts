"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";
import type { CalendarDate, CalendarMonth } from "@/types/api";

/** `month` = 'YYYY-MM'; undefined = current Dhaka month (server default). */
export function useCalendarMonth(month?: string) {
  return useQuery({
    queryKey: qk.calendar.month(month),
    queryFn: () => api<CalendarMonth>("/calendar", { query: { month } }),
    placeholderData: keepPreviousData,
  });
}

export function useCalendarDay(date: string | null) {
  return useQuery({
    queryKey: qk.calendar.day(date ?? ""),
    queryFn: () => api<CalendarDate>(`/calendar/${date}`),
    enabled: !!date,
  });
}
