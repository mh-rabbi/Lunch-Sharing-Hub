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
import { useMyShares } from "@/hooks/meals";
import { formatDateOnly, formatTime } from "@/lib/time";
import type { MealStatus } from "@/types/api";

const LIMIT = 10;

export default function MySharesPage() {
  const [filters, setFilters] = useState<HistoryFilterValue>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const list = useMyShares({
    page,
    limit: LIMIT,
    from: filters.from || undefined,
    to: filters.to || undefined,
    status: (filters.status || undefined) as MealStatus | undefined,
  });

  return (
    <>
      <PageTitle>My sharing history</PageTitle>
      <HistoryFilters
        value={filters}
        onChange={(f) => {
          setFilters(f);
          setPage(1);
        }}
        statuses={[
          { value: "AVAILABLE", label: "Available" },
          { value: "BOOKED", label: "Booked" },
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
              ? "No shared meals match these filters."
              : "You haven't shared a meal yet. Share from the dashboard before the deadline."}
          </EmptyState>
        ) : (
          list.data.data.map((m) => (
            <MealTicket
              key={m.id}
              mine
              owner={m.owner}
              status={m.status === "BOOKED" ? "BOOKED" : "AVAILABLE"}
              label="Your meal"
              title={formatDateOnly(m.mealDate)}
              meta={
                <>
                  Listed {formatTime(m.createdAt)}
                  {m.createdBy.enrollId !== m.owner.enrollId && (
                    <> by {m.createdBy.name} (admin)</>
                  )}
                  {m.booking && (
                    <>
                      {" "}
                      · Booker{" "}
                      <span className="font-mono">
                        {m.booking.bookedBy.enrollId}
                      </span>{" "}
                      {m.booking.bookedBy.name}
                    </>
                  )}
                </>
              }
              action={
                <div className="flex items-center gap-2">
                  <StatusBadge status={m.status} />
                  <Link
                    href={`/meal?id=${m.id}`}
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
