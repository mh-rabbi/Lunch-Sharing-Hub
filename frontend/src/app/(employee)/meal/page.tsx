"use client";

import { ChevronLeft } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { MealTicket, MealTicketSkeleton } from "@/components/brand/MealTicket";
import { StatusBadge } from "@/components/ui/Badge";
import { Card, EmptyState, PageTitle } from "@/components/ui/Card";
import { QueryError } from "@/components/ui/QueryError";
import { useMeal } from "@/hooks/meals";
import { isApiError } from "@/lib/api/client";
import { useMe } from "@/lib/auth/AuthProvider";
import { formatDateOnly, formatDateTime } from "@/lib/time";

/** Meal detail: /meal?id=… (static export can't pre-render dynamic ids). */
export default function MealDetailPage() {
  return (
    <Suspense>
      <MealDetail />
    </Suspense>
  );
}

function MealDetail() {
  const router = useRouter();
  const me = useMe();
  const id = useSearchParams().get("id");
  const meal = useMeal(id);
  const m = meal.data;

  return (
    <>
      <button
        type="button"
        onClick={() => router.back()}
        className="mb-3 flex min-h-10 items-center gap-1 text-sm font-medium text-muted hover:text-ink"
      >
        <ChevronLeft aria-hidden className="size-4" /> Back
      </button>
      <PageTitle>Meal details</PageTitle>

      <div className="mt-5 grid max-w-[640px] gap-4">
        {!id ||
        isApiError(meal.error, "MEAL_NOT_FOUND") ||
        isApiError(meal.error, "BAD_REQUEST") ? (
          <EmptyState>We couldn&apos;t find that meal.</EmptyState>
        ) : meal.error ? (
          <QueryError error={meal.error} onRetry={() => meal.refetch()} />
        ) : !m ? (
          <MealTicketSkeleton />
        ) : (
          <>
            <MealTicket
              owner={m.owner}
              status={m.status === "BOOKED" ? "BOOKED" : "AVAILABLE"}
              listedAt={m.createdAt}
              booker={m.booking?.bookedBy}
              mine={m.owner.enrollId === me.enrollId}
            />

            <Card>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                <dt className="text-muted">Meal date</dt>
                <dd>{formatDateOnly(m.mealDate, "long")}</dd>
                <dt className="text-muted">Listed</dt>
                <dd>{formatDateTime(m.createdAt)}</dd>
                <dt className="text-muted">Listed by</dt>
                <dd>
                  {m.createdBy.enrollId === m.owner.enrollId ? (
                    "Owner"
                  ) : (
                    <>
                      <span className="font-mono">{m.createdBy.enrollId}</span>{" "}
                      {m.createdBy.name} (admin)
                    </>
                  )}
                </dd>
                <dt className="text-muted">Status</dt>
                <dd>
                  <StatusBadge status={m.status} />
                </dd>
              </dl>
            </Card>

            <Card>
              <h2 className="text-xl">Booking history</h2>
              {m.bookings.length === 0 ? (
                <p className="mt-1.5 text-[13px] text-muted">
                  No bookings yet.
                </p>
              ) : (
                <ol className="mt-2">
                  {m.bookings.map((b) => (
                    <li
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2.5 last:border-b-0"
                    >
                      <div>
                        <span className="font-mono font-bold">
                          {b.bookedBy.enrollId}
                        </span>{" "}
                        {b.bookedBy.name}
                        <div className="text-[13px] text-muted">
                          Booked {formatDateTime(b.bookedAt)}
                          {b.cancelledAt && (
                            <> · cancelled {formatDateTime(b.cancelledAt)}</>
                          )}
                        </div>
                      </div>
                      <StatusBadge status={b.status} />
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </>
        )}
      </div>
    </>
  );
}
