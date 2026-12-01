"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DeadlineBadge } from "@/components/brand/DeadlineBadge";
import { StatGrid, StatTile } from "@/components/brand/StatTile";
import { Calendar } from "@/components/calendar/Calendar";
import { ActivityList } from "@/components/meals/ActivityList";
import { AvailableList } from "@/components/meals/AvailableList";
import { BookingCard } from "@/components/meals/BookingCard";
import { ShareCard } from "@/components/meals/ShareCard";
import { Card, PageTitle, SectionTitle, Skeleton } from "@/components/ui/Card";
import { QueryError } from "@/components/ui/QueryError";
import { useCalendarMonth } from "@/hooks/calendar";
import { useEmployeeDashboard, useTodayMeals } from "@/hooks/meals";
import { useMe } from "@/lib/auth/AuthProvider";
import { formatDateOnly, greeting } from "@/lib/time";

export default function DashboardPage() {
  const me = useMe();
  const router = useRouter();
  const dash = useEmployeeDashboard();
  const today = useTodayMeals();
  const [month, setMonth] = useState<string | undefined>();
  const cal = useCalendarMonth(month);
  const shownMonth = month ?? cal.data?.month;

  const d = dash.data;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div>
          <div className="text-[13px] text-muted">
            {d ? (
              formatDateOnly(d.date, "long")
            ) : (
              <Skeleton className="inline-block w-40" />
            )}{" "}
            · <span className="font-mono">ID {me.enrollId}</span>
          </div>
          <PageTitle>
            {greeting()}, {me.name.split(" ")[0]}.
          </PageTitle>
        </div>
        {d && (
          <DeadlineBadge open={d.listingOpen} deadline={d.listingDeadline} />
        )}
      </div>

      {dash.error && !d ? (
        <QueryError
          className="mt-6"
          error={dash.error}
          onRetry={() => dash.refetch()}
        />
      ) : (
        <>
          <StatGrid>
            <StatTile
              value={d?.counts.available ?? "–"}
              label="Available meals"
            />
            <StatTile value={d?.counts.booked ?? "–"} label="Booked meals" />
            <StatTile
              value={d ? (d.myShare ? 1 : 0) : "–"}
              label="My shared meal"
            />
            <StatTile
              value={d ? (d.myBooking ? 1 : 0) : "–"}
              label="My booking"
            />
          </StatGrid>

          <div className="grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
            <div className="grid gap-4">
              {d ? (
                <ShareCard
                  myShare={d.myShare}
                  listingOpen={d.listingOpen}
                  deadline={d.listingDeadline}
                />
              ) : (
                <Card tone="forest" className="h-[170px]" aria-busy="true" />
              )}
              <SectionTitle className="mt-2">Available now</SectionTitle>
              {today.error && !today.data ? (
                <QueryError
                  error={today.error}
                  onRetry={() => today.refetch()}
                />
              ) : (
                <AvailableList today={today.data} />
              )}
            </div>

            <div className="grid gap-4">
              {d ? (
                <BookingCard
                  booking={d.myBooking}
                  cancellationDeadline={d.cancellationDeadline}
                />
              ) : (
                <Card className="h-[120px]" aria-busy="true" />
              )}
              {d && <ActivityList items={d.recentActivity} today={d.date} />}
              <Card>
                {shownMonth ? (
                  <Calendar
                    month={shownMonth}
                    days={
                      cal.data?.month === shownMonth ? cal.data.days : undefined
                    }
                    today={d?.date}
                    onSelect={(date) =>
                      router.push(
                        `/calendar?month=${date.slice(0, 7)}&date=${date}`,
                      )
                    }
                    onMonthChange={setMonth}
                  />
                ) : (
                  <Skeleton className="h-64" />
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  );
}
