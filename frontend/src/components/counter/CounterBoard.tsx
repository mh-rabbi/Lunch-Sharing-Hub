"use client";

import { Maximize } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Card";
import { useCounterBoard, useSettings } from "@/hooks/public";
import { isApiError } from "@/lib/api/client";
import { formatDateOnly, formatTime } from "@/lib/time";

/** Live Dhaka clock (updates every second). */
function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return (
    <div
      className="font-mono text-[32px] leading-none"
      aria-label="Current time"
    >
      {now ? formatTime(now.toISOString()) : " "}
    </div>
  );
}

function FullscreenButton() {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  if (full) return null;
  return (
    <button
      type="button"
      onClick={() =>
        document.documentElement.requestFullscreen?.().catch(() => {})
      }
      className="flex min-h-10 items-center gap-2 rounded-full border border-white/22 px-4 text-sm text-on-dark-muted hover:text-white"
    >
      <Maximize aria-hidden className="size-4" /> Full screen
    </button>
  );
}

function InvalidLink() {
  return (
    <div className="grid min-h-dvh place-items-center bg-counter bloom-dark px-6 text-center text-on-dark">
      <div>
        <Logo label="LunchShare counter" className="justify-center" />
        <h1 className="mt-8 text-[clamp(28px,4vw,48px)] font-extrabold">
          This counter link isn&apos;t valid
        </h1>
        <p className="mt-3 text-on-dark-muted">
          Ask an admin for the current counter link.
        </p>
      </div>
    </div>
  );
}

/**
 * Read-only lunch counter board (design §15). Key comes from ?key= and is sent
 * as the x-counter-key header. Serve against the OWNER Enroll ID.
 */
export function CounterBoard() {
  const key = useSearchParams().get("key");
  const settings = useSettings();
  const interval = settings.data?.dashboardPollingInterval ?? 5000;
  const board = useCounterBoard(key, interval);

  if (!key || isApiError(board.error, "INVALID_COUNTER_KEY"))
    return <InvalidLink />;

  const b = board.data;
  const reconnecting = !!board.error && !!b;

  return (
    <div className="min-h-dvh bg-counter bloom-dark px-[5vw] py-[34px] text-on-dark">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Logo label="LunchShare counter" />
          <h1 className="mt-3.5 text-[clamp(34px,5vw,64px)] font-extrabold">
            Serve by owner ID
          </h1>
          {b && (
            <p className="mt-1 text-on-dark-muted">
              {formatDateOnly(b.date, "long")}
            </p>
          )}
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end md:text-right">
          <Clock />
          <div className="text-on-dark-muted">
            {b
              ? `${b.counts.booked} to serve · ${b.counts.available} unclaimed`
              : " "}
          </div>
          <div className="flex items-center gap-3">
            {reconnecting && (
              <span role="status" className="text-sm text-orange-glow">
                Reconnecting…
              </span>
            )}
            <FullscreenButton />
          </div>
        </div>
      </header>

      <div className="mt-[30px] overflow-x-auto rounded-card glass-dark">
        {board.error && !b ? (
          <p className="p-8 text-[clamp(18px,2.4vw,32px)]">
            Can&apos;t reach the server. Retrying…
          </p>
        ) : (
          <table className="w-full border-collapse text-[clamp(18px,2.4vw,32px)]">
            <caption className="sr-only">
              Today&apos;s shared meals by owner Enroll ID
            </caption>
            <thead>
              <tr>
                {["Owner ID", "Owner", "Booker ID", "Booker", "Status"].map(
                  (h) => (
                    <th
                      key={h}
                      scope="col"
                      className="border-b border-[#1c4a38] px-3 py-2.5 text-left text-base font-medium text-[#8DB5A2] first:pl-6"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {!b ? (
                Array.from({ length: 4 }, (_, i) => (
                  <tr key={i} aria-hidden>
                    <td
                      colSpan={5}
                      className="border-b border-[#123c2d] px-6 py-4"
                    >
                      <Skeleton className="h-6 w-2/3 opacity-30" />
                    </td>
                  </tr>
                ))
              ) : b.meals.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-on-dark-muted">
                    No meals shared today yet.
                  </td>
                </tr>
              ) : (
                b.meals.map((m) => (
                  <tr
                    key={m.ownerEnrollId}
                    className="[&:last-child>td]:border-b-0"
                  >
                    <td className="border-b border-[#123c2d] py-3.5 pr-3 pl-6 font-mono text-[1.5em] leading-none font-extrabold text-lime">
                      {m.ownerEnrollId}
                    </td>
                    <td className="border-b border-[#123c2d] px-3 py-3.5">
                      {m.ownerName}
                    </td>
                    <td className="border-b border-[#123c2d] px-3 py-3.5 font-mono">
                      {m.bookerEnrollId ?? "—"}
                    </td>
                    <td className="border-b border-[#123c2d] px-3 py-3.5">
                      {m.bookerName ?? "—"}
                    </td>
                    <td className="border-b border-[#123c2d] px-3 py-3.5">
                      <Badge
                        tone={m.status === "BOOKED" ? "booked" : "available"}
                        className="text-[0.6em]"
                      >
                        {m.status === "BOOKED" ? "Booked" : "Available"}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
