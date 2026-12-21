"use client";

import { useSyncExternalStore } from "react";
import { isSlow, subscribeSlow } from "@/lib/api/slow";

/** "Waking up the server…" while any API request has been pending > 3 s (design §17). */
export function SlowServerBanner() {
  const slow = useSyncExternalStore(subscribeSlow, isSlow, () => false);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-3 z-70 flex justify-center px-4"
    >
      {slow && (
        <p className="flex items-center gap-2.5 rounded-full bg-forest/88 px-5 py-2.5 text-sm text-white shadow-[0_10px_30px_rgba(0,0,0,.25)] backdrop-blur-[14px]">
          <span
            aria-hidden
            className="size-2 animate-pulse rounded-full bg-lime"
          />
          Waking up the server… The first request after a quiet spell can take
          up to a minute.
        </p>
      )}
    </div>
  );
}
