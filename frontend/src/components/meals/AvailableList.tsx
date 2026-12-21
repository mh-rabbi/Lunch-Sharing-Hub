"use client";

import { toast } from "sonner";
import { MealTicket, MealTicketSkeleton } from "@/components/brand/MealTicket";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Card";
import { useBookMeal } from "@/hooks/meals";
import { errorMessage } from "@/lib/api/errors";
import { useMe } from "@/lib/auth/AuthProvider";
import { formatHHmm } from "@/lib/time";
import type { TodayMeals } from "@/types/api";

/** True when I hold a confirmed booking today (derived from the polled meal list). */
export function hasBookedToday(
  today: TodayMeals | undefined,
  enrollId: string,
): boolean {
  return !!today?.meals.some((m) => m.booking?.bookedBy.enrollId === enrollId);
}

/**
 * Available meals with Book (design §11). Book is enabled only when the server
 * says listing is open and I have no booking today; my own meal shows a badge.
 */
export function AvailableList({ today }: { today: TodayMeals | undefined }) {
  const me = useMe();
  const book = useBookMeal();

  if (!today) {
    return (
      <div className="grid gap-4" aria-busy="true">
        <MealTicketSkeleton />
        <MealTicketSkeleton />
      </div>
    );
  }

  const deadline = formatHHmm(today.listingDeadline);
  const available = today.meals.filter((m) => m.status === "AVAILABLE");
  const alreadyBooked = hasBookedToday(today, me.enrollId);
  const canBook = today.listingOpen && !alreadyBooked;
  const reason = !today.listingOpen
    ? `Booking closed at ${deadline}.`
    : alreadyBooked
      ? "You already booked a meal today. One meal per person per day."
      : null;

  if (!available.length) {
    return (
      <EmptyState>
        {!today.listingOpen
          ? `Sharing and booking closed at ${deadline}.`
          : today.meals.length
            ? `All shared meals are booked. Check back before ${deadline}.`
            : `No meals shared yet today. Check back before ${deadline}.`}
      </EmptyState>
    );
  }

  const onBook = (mealId: string, ownerId: string) =>
    book.mutate(mealId, {
      onSuccess: () => toast(`Booked. Tell the counter ID ${ownerId}.`),
      onError: (e) => toast(errorMessage(e)),
    });

  return (
    <div className="grid gap-4">
      {reason && available.some((m) => m.owner.enrollId !== me.enrollId) && (
        <p className="text-[13px] text-muted">{reason}</p>
      )}
      {available.map((meal) => {
        const mine = meal.owner.enrollId === me.enrollId;
        const pending = book.isPending && book.variables === meal.id;
        return (
          <MealTicket
            key={meal.id}
            mine={mine}
            owner={meal.owner}
            status="AVAILABLE"
            listedAt={meal.createdAt}
            action={
              mine ? (
                <Badge tone="neutral">Your meal</Badge>
              ) : (
                <Button
                  size="sm"
                  disabled={!canBook || book.isPending}
                  pending={pending}
                  onClick={() => onBook(meal.id, meal.owner.enrollId)}
                  aria-label={`Book meal of ${meal.owner.enrollId} ${meal.owner.name}`}
                >
                  {pending ? "Booking…" : "Book"}
                </Button>
              )
            }
          />
        );
      })}
    </div>
  );
}
