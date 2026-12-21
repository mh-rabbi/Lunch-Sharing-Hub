"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DeadlineBadge } from "@/components/brand/DeadlineBadge";
import { MealTicket, MealTicketSkeleton } from "@/components/brand/MealTicket";
import { StatGrid, StatTile } from "@/components/brand/StatTile";
import { Calendar } from "@/components/calendar/Calendar";
import { Card, EmptyState, PageTitle, Skeleton } from "@/components/ui/Card";
import { QueryError } from "@/components/ui/QueryError";
import { useAdminDashboard } from "@/hooks/admin";
import { useCalendarMonth } from "@/hooks/calendar";
import { useTodayMeals } from "@/hooks/meals";
import { formatDateOnly } from "@/lib/time";

export default function AdminOverviewPage() {
  const router = useRouter();
  const dash = useAdminDashboard();
  const today = useTodayMeals();
  const [month, setMonth] = useState<string | undefined>();
  const cal = useCalendarMonth(month);
  const shownMonth = month ?? cal.data?.month;
  const d = dash.data;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div>
          <PageTitle>Admin overview</PageTitle>
          <p className="text-muted">
            {d ? formatDateOnly(d.date, "long") : " "}
          </p>
        </div>
        {today.data && (
          <DeadlineBadge
            open={today.data.listingOpen}
            deadline={today.data.listingDeadline}
          />
        )}
      </div>

      {dash.error && !d ? (
        <QueryError
          className="mt-6"
          error={dash.error}
          onRetry={() => dash.refetch()}
        />
      ) : (
        <StatGrid>
          <StatTile value={d?.employees.total ?? "–"} label="Total employees" />
          <StatTile
            value={d?.employees.active ?? "–"}
            label="Active employees"
          />
          <StatTile value={d?.today.shared ?? "–"} label="Today's shared" />
          <StatTile value={d?.today.booked ?? "–"} label="Today's booked" />
          <StatTile value={d?.today.available ?? "–"} label="Available" />
          <StatTile value={d?.today.cancelled ?? "–"} label="Cancelled" />
        </StatGrid>
      )}

      <div className="grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
        <Card>
          <b>Today&apos;s meals</b>
          <div className="mt-3.5 grid gap-3">
            {today.error && !today.data ? (
              <QueryError error={today.error} onRetry={() => today.refetch()} />
            ) : !today.data ? (
              <>
                <MealTicketSkeleton />
                <MealTicketSkeleton />
              </>
            ) : today.data.meals.length === 0 ? (
              <EmptyState className="p-0 shadow-none">
                No meals shared yet today.
              </EmptyState>
            ) : (
              today.data.meals.map((m) => (
                <MealTicket
                  key={m.id}
                  owner={m.owner}
                  status={m.status === "BOOKED" ? "BOOKED" : "AVAILABLE"}
                  listedAt={m.createdAt}
                  booker={m.booking?.bookedBy}
                />
              ))
            )}
          </div>
        </Card>
        <Card>
          {shownMonth ? (
            <Calendar
              month={shownMonth}
              days={cal.data?.month === shownMonth ? cal.data.days : undefined}
              today={d?.date}
              onSelect={(date) =>
                router.push(
                  `/admin/calendar?month=${date.slice(0, 7)}&date=${date}`,
                )
              }
              onMonthChange={setMonth}
            />
          ) : (
            <Skeleton className="h-64" />
          )}
        </Card>
      </div>
    </>
  );
}
