"use client";

import { DeadlineBadge } from "@/components/brand/DeadlineBadge";
import { MealTicket } from "@/components/brand/MealTicket";
import { AvailableList } from "@/components/meals/AvailableList";
import { PageTitle, SectionTitle } from "@/components/ui/Card";
import { QueryError } from "@/components/ui/QueryError";
import { useTodayMeals } from "@/hooks/meals";
import { useMe, usePollingInterval } from "@/lib/auth/AuthProvider";

export default function TodaysMealsPage() {
  const me = useMe();
  const today = useTodayMeals();
  const seconds = Math.round(usePollingInterval() / 1000);
  const booked = today.data?.meals.filter((m) => m.status === "BOOKED") ?? [];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div>
          <PageTitle>Today&apos;s meals</PageTitle>
          <p className="text-muted">Updates every {seconds} seconds.</p>
        </div>
        {today.data && (
          <DeadlineBadge
            open={today.data.listingOpen}
            deadline={today.data.listingDeadline}
          />
        )}
      </div>

      <div className="mt-5 grid max-w-[640px] gap-4">
        {today.error && !today.data ? (
          <QueryError error={today.error} onRetry={() => today.refetch()} />
        ) : (
          <>
            {booked.length > 0 && (
              <>
                <SectionTitle>Booked</SectionTitle>
                {booked.map((m) => (
                  <MealTicket
                    key={m.id}
                    owner={m.owner}
                    status="BOOKED"
                    listedAt={m.createdAt}
                    booker={m.booking?.bookedBy}
                    mine={m.owner.enrollId === me.enrollId}
                  />
                ))}
              </>
            )}
            <SectionTitle className={booked.length ? "mt-3" : undefined}>
              Available
            </SectionTitle>
            <AvailableList today={today.data} />
          </>
        )}
      </div>
    </>
  );
}
