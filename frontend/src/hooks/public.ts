"use client";

import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";
import type { CounterBoard, Settings } from "@/types/api";

/** Public business settings (deadlines, polling interval). */
export function useSettings() {
  return useQuery({
    queryKey: qk.settings,
    queryFn: () => api<Settings>("/settings", { auth: false }),
    staleTime: 60_000,
  });
}

/** Lunch counter board: counter key only, no JWT. Key goes in a header, not the URL. */
export function useCounterBoard(key: string | null, interval: number) {
  return useQuery({
    queryKey: qk.counter(key ?? ""),
    queryFn: () =>
      api<CounterBoard>("/counter/today", {
        auth: false,
        headers: { "x-counter-key": key ?? "" },
      }),
    enabled: !!key,
    refetchInterval: (q) =>
      q.state.error instanceof ApiError &&
      q.state.error.code === "INVALID_COUNTER_KEY"
        ? false
        : interval,
  });
}
