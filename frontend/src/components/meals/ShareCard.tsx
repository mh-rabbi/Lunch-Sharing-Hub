"use client";

import { useState } from "react";
import { toast } from "sonner";
import { MealTicket } from "@/components/brand/MealTicket";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal, ModalActions } from "@/components/ui/Modal";
import { useShareMeal } from "@/hooks/meals";
import { errorMessage } from "@/lib/api/errors";
import { formatHHmm, formatTime } from "@/lib/time";
import type { Meal } from "@/types/api";

/**
 * Share card, four states (design §11): open, shared (waiting), booked, closed.
 * Sharing is permanent, so it asks for confirmation first (SRS §4.1 step 4).
 */
export function ShareCard({
  myShare,
  listingOpen,
  deadline,
}: {
  myShare: Meal | null;
  listingOpen: boolean;
  deadline: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const share = useShareMeal();

  if (myShare) {
    const booked = myShare.status === "BOOKED" && myShare.booking;
    const listedByAdmin = myShare.createdBy.enrollId !== myShare.owner.enrollId;
    return (
      <MealTicket
        mine
        owner={myShare.owner}
        status={booked ? "BOOKED" : "AVAILABLE"}
        label="Your meal"
        title={`Shared at ${formatTime(myShare.createdAt)}`}
        badge={
          booked ? (
            <Badge tone="booked">Booked</Badge>
          ) : (
            <Badge tone="available">Waiting for a booker</Badge>
          )
        }
        meta={
          booked ? (
            <>
              Booker{" "}
              <span className="font-mono">
                {myShare.booking!.bookedBy.enrollId}
              </span>{" "}
              {myShare.booking!.bookedBy.name} · booked{" "}
              {formatTime(myShare.booking!.bookedAt)}
            </>
          ) : (
            <>
              {listedByAdmin && (
                <>
                  Listed for you by{" "}
                  <span className="font-mono">
                    {myShare.createdBy.enrollId}
                  </span>{" "}
                  {myShare.createdBy.name} (admin).{" "}
                </>
              )}
              Shared meals can&apos;t be withdrawn. You&apos;ll see the booker
              here.
            </>
          )
        }
      />
    );
  }

  const onConfirm = () =>
    share.mutate(undefined, {
      onSuccess: () => {
        setConfirming(false);
        toast("Meal shared. Colleagues can book it now.");
      },
      onError: (e) => {
        setConfirming(false);
        toast(errorMessage(e));
      },
    });

  return (
    <Card tone="forest">
      <h2 className="text-[26px]">
        {listingOpen ? "Skipping lunch today?" : "Listing is closed"}
      </h2>
      <p className="mt-2 mb-4 text-on-dark-muted">
        {listingOpen
          ? "Share your meal so a colleague can enjoy it."
          : `Meals can only be shared before ${formatHHmm(deadline)}.`}
      </p>
      <Button
        variant="primary"
        disabled={!listingOpen}
        onClick={() => setConfirming(true)}
      >
        Share my meal
      </Button>

      <Modal
        open={confirming}
        onOpenChange={(open) => !share.isPending && setConfirming(open)}
        title="Share your meal?"
        description="You won't collect your meal today. A colleague can book it and collect it with your Enroll ID. Shared meals can't be withdrawn."
      >
        <ModalActions>
          <Button pending={share.isPending} onClick={onConfirm}>
            {share.isPending ? "Sharing…" : "Share my meal"}
          </Button>
          <Button
            variant="ghost"
            disabled={share.isPending}
            onClick={() => setConfirming(false)}
          >
            Keep my meal
          </Button>
        </ModalActions>
      </Modal>
    </Card>
  );
}
