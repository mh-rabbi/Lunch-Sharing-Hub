"use client";

import Link from "next/link";
import { useState } from "react";
import { MealTicket, MealTicketSkeleton } from "@/components/brand/MealTicket";
import {
  EMPTY_FILTERS,
  HistoryFilters,
  type HistoryFilterValue,
} from "@/components/meals/HistoryFilters";
import { StatusBadge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState, PageTitle } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/DataTable";
import { QueryError } from "@/components/ui/QueryError";
import { useMyBookings } from "@/hooks/meals";
import { formatDateOnly, formatTime } from "@/lib/time";
import type { BookingStatus } from "@/types/api";

const LIMIT = 10;

export default function MyBookingsPage() {
  const [filters, setFilters] = useState<HistoryFilterValue>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const list = useMyBookings({
    page,
    limit: LIMIT,
    from: filters.from || undefined,
    to: filters.to || undefined,
    status: (filters.status || undefined) as BookingStatus | undefined,
  });

  return (
    <>
      <PageTitle>My bookings</PageTitle>
      <HistoryFilters
        value={filters}
        onChange={(f) => {
          setFilters(f);
          setPage(1);
        }}
        statuses={[
          { value: "CONFIRMED", label: "Confirmed" },
          { value: "CANCELLED", label: "Cancelled" },
        ]}
      />

      <div className="grid max-w-[720px] gap-3" aria-busy={list.isFetching}>
        {list.error ? (
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        ) : !list.data ? (
          <>
            <MealTicketSkeleton />
            <MealTicketSkeleton />
          </>
        ) : list.data.data.length === 0 ? (
          <EmptyState>
            {filters.from || filters.to || filters.status
              ? "No bookings match these filters."
              : "You haven't booked a meal yet. Available meals are on Today's meals."}
          </EmptyState>
        ) : (
          list.data.data.map((b) => (
            <MealTicket
              key={b.id}
              owner={b.meal.owner}
              status={b.status === "CANCELLED" ? "CANCELLED" : "BOOKED"}
              meta={
                <>
                  {formatDateOnly(b.mealDate)} · booked {formatTime(b.bookedAt)}
                  {b.cancelledAt && (
                    <> · cancelled {formatTime(b.cancelledAt)}</>
                  )}
                  {b.cancelledByAdmin && (
                    <> by admin{b.cancelReason && <> · “{b.cancelReason}”</>}</>
                  )}
                </>
              }
              action={
                <div className="flex items-center gap-2">
                  <StatusBadge status={b.status} />
                  <Link
                    href={`/meal?id=${b.meal.id}`}
                    className={buttonClass("ghost", "sm")}
                  >
                    Details
                  </Link>
                </div>
              }
            />
          ))
        )}
        {list.data && (
          <Pagination
            page={list.data.page}
            limit={list.data.limit}
            total={list.data.total}
            onPageChange={setPage}
          />
        )}
      </div>
    </>
  );
}
