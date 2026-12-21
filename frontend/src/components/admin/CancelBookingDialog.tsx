"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, Textarea } from "@/components/ui/Field";
import { Modal, ModalActions } from "@/components/ui/Modal";
import { useAdminCancelBooking } from "@/hooks/admin";
import { errorMessage } from "@/lib/api/errors";
import { cancelReasonSchema, type CancelReasonInput } from "@/lib/validation";
import type { Booking } from "@/types/api";

/**
 * Admin resolution: cancel any of today's bookings, ignoring the noon cutoff.
 * Reason is mandatory (3–500 chars) and audited. Render with a `key` per booking.
 */
export function CancelBookingDialog({
  booking,
  onClose,
}: {
  booking: Booking | null;
  onClose: () => void;
}) {
  const cancel = useAdminCancelBooking();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CancelReasonInput>({
    resolver: zodResolver(cancelReasonSchema),
    defaultValues: { reason: "" },
  });

  const onSubmit = handleSubmit(async ({ reason }) => {
    if (!booking) return;
    try {
      await cancel.mutateAsync({ id: booking.id, reason });
      toast("Booking cancelled by admin.");
      onClose();
    } catch (e) {
      toast(errorMessage(e));
    }
  });

  return (
    <Modal
      open={!!booking}
      onOpenChange={(o) => !o && !isSubmitting && onClose()}
      title="Cancel booking"
      description={
        booking &&
        `${booking.bookedBy.enrollId} ${booking.bookedBy.name} loses this booking. The meal for owner ${booking.meal.owner.enrollId} returns to available.`
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <Field
          label="Reason (required)"
          error={errors.reason?.message}
          className="mt-3.5"
        >
          <Textarea rows={3} maxLength={500} {...register("reason")} />
        </Field>
        <ModalActions>
          <Button type="submit" variant="danger" pending={isSubmitting}>
            {isSubmitting ? "Cancelling…" : "Cancel booking"}
          </Button>
          <Button variant="ghost" disabled={isSubmitting} onClick={onClose}>
            Keep booking
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
