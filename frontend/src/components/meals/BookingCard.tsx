"use client";

import { useState } from "react";
import { toast } from "sonner";
import { MealTicket } from "@/components/brand/MealTicket";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal, ModalActions } from "@/components/ui/Modal";
import { useCancelBooking } from "@/hooks/meals";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime, formatHHmm } from "@/lib/time";
import type { Booking } from "@/types/api";

/** "My booking": what to tell the counter, and cancel while `booking.cancellable`. */
export function BookingCard({
  booking,
  cancellationDeadline,
}: {
  booking: Booking | null;
  cancellationDeadline: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const cancel = useCancelBooking();
  const cutoff = formatHHmm(cancellationDeadline);

  if (!booking) {
    return (
      <Card>
        <b>My booking</b>
        <p className="mt-1.5 text-[13px] text-muted">
          You haven&apos;t booked a meal today. Pick one from Available now.
        </p>
      </Card>
    );
  }

  const onConfirm = () =>
    cancel.mutate(booking.id, {
      onSuccess: () => {
        setConfirming(false);
        toast("Booking cancelled. Meal is available again.");
      },
      onError: (e) => {
        setConfirming(false);
        toast(errorMessage(e));
      },
    });

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <b>My booking</b>
        <StatusBadge status={booking.status} />
      </div>
      <MealTicket
        className="my-3.5"
        owner={booking.meal.owner}
        status="BOOKED"
        label="Collect for"
        meta={`Booked ${formatDateTime(booking.bookedAt)}`}
        badge={null}
      />
      {booking.cancellable ? (
        <>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirming(true)}
          >
            Cancel booking
          </Button>
          <p className="mt-2 text-[13px] text-muted">
            You can cancel until {cutoff}.
          </p>
        </>
      ) : (
        <p className="rounded-[10px] bg-line px-3 py-2.5 text-[13px]">
          Cancellation closed at {cutoff}. Ask an admin if you can&apos;t
          collect.
        </p>
      )}

      <Modal
        open={confirming}
        onOpenChange={(open) => !cancel.isPending && setConfirming(open)}
        title="Cancel booking?"
        description={`The meal for owner ${booking.meal.owner.enrollId} becomes available for others again.`}
      >
        <ModalActions>
          <Button
            variant="danger"
            pending={cancel.isPending}
            onClick={onConfirm}
          >
            {cancel.isPending ? "Cancelling…" : "Cancel booking"}
          </Button>
          <Button
            variant="ghost"
            disabled={cancel.isPending}
            onClick={() => setConfirming(false)}
          >
            Keep booking
          </Button>
        </ModalActions>
      </Modal>
    </Card>
  );
}
