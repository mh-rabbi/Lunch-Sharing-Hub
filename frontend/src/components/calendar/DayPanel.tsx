"use client";

import { MealTicket, MealTicketSkeleton } from "@/components/brand/MealTicket";
import { StatTile } from "@/components/brand/StatTile";
import { EmptyState } from "@/components/ui/Card";
import { QueryError } from "@/components/ui/QueryError";
import { useCalendarDay } from "@/hooks/calendar";
import { formatDateOnly, formatTime } from "@/lib/time";

/** Selected day: 4 counts, meal tickets, and cancelled bookings (design §14). */
export function DayPanel({
  date,
  myEnrollId,
}: {
  date: string;
  myEnrollId?: string;
}) {
  const day = useCalendarDay(date);

  return (
    <section aria-labelledby="day-title">
      <h2 id="day-title" className="mb-3 text-2xl">
        {formatDateOnly(date, "long")}
      </h2>

      {day.error ? (
        <QueryError error={day.error} onRetry={() => day.refetch()} />
      ) : !day.data ? (
        <div className="grid gap-3" aria-busy="true">
          <MealTicketSkeleton />
          <MealTicketSkeleton />
        </div>
      ) : (
        <>
          <div className="mb-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile compact value={day.data.summary.shared} label="Shared" />
            <StatTile compact value={day.data.summary.booked} label="Booked" />
            <StatTile
              compact
              value={day.data.summary.available}
              label="Available"
            />
            <StatTile
              compact
              value={day.data.summary.cancelled}
              label="Cancelled"
            />
          </div>

          {day.data.meals.length === 0 &&
          day.data.cancelledBookings.length === 0 ? (
            <EmptyState>No meals were shared on this day.</EmptyState>
          ) : (
            <div className="grid gap-3">
              {day.data.meals.map((m) => (
                <MealTicket
                  key={m.id}
                  owner={m.owner}
                  status={m.status === "BOOKED" ? "BOOKED" : "AVAILABLE"}
                  listedAt={m.createdAt}
                  booker={m.booking?.bookedBy}
                  mine={m.owner.enrollId === myEnrollId}
                />
              ))}

              {day.data.cancelledBookings.length > 0 && (
                <>
                  <h3 className="mt-3 text-lg">Cancelled bookings</h3>
                  {day.data.cancelledBookings.map((b) => (
                    <MealTicket
                      key={b.id}
                      owner={b.meal.owner}
                      status="CANCELLED"
                      meta={
                        <>
                          Booker{" "}
                          <span className="font-mono">
                            {b.bookedBy.enrollId}
                          </span>{" "}
                          {b.bookedBy.name}
                          {b.cancelledAt && (
                            <> · cancelled {formatTime(b.cancelledAt)}</>
                          )}
                          {b.cancelledByAdmin && (
                            <>
                              {" "}
                              by admin
                              {b.cancelReason && <> · “{b.cancelReason}”</>}
                            </>
                          )}
                        </>
                      }
                    />
                  ))}
                </>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
