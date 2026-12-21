"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Field, Input } from "@/components/ui/Field";
import { useAdminShareMeal, useEmployees } from "@/hooks/admin";
import { useDebounced } from "@/hooks/useDebounced";
import { errorMessage } from "@/lib/api/errors";
import { formatHHmm } from "@/lib/time";
import type { Employee, TodayMeals } from "@/types/api";

/**
 * "List a meal for an employee" (design §12). Searches active employees; the
 * employee stays owner, the admin is recorded as lister. Listings can't be withdrawn.
 */
export function EmployeePicker({ today }: { today: TodayMeals | undefined }) {
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const results = useEmployees(
    { search: q, isActive: true, limit: 6 },
    q.length > 0,
  );
  const [picked, setPicked] = useState<Employee | null>(null);
  const share = useAdminShareMeal();

  const listingOpen = !!today?.listingOpen;
  const sharedToday = new Set(today?.meals.map((m) => m.owner.enrollId));

  const onConfirm = () =>
    picked &&
    share.mutate(picked.id, {
      onSuccess: () => {
        toast(
          `Meal listed for ${picked.enrollId}. You are recorded as lister.`,
        );
        setPicked(null);
        setSearch("");
      },
      onError: (e) => {
        setPicked(null);
        toast(errorMessage(e));
      },
    });

  return (
    <>
      <Field label="Find employee" className="mt-3">
        <Input
          type="search"
          placeholder="Name, email or Enroll ID"
          autoComplete="off"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Field>

      {q && (
        <ul className="mt-3 grid gap-2" aria-live="polite">
          {results.isPending ? (
            <li className="text-[13px] text-muted">Searching…</li>
          ) : results.data?.data.length ? (
            results.data.data.map((e) => {
              const already = sharedToday.has(e.enrollId);
              return (
                <li
                  key={e.id}
                  className="flex items-center justify-between gap-2 rounded-ticket border border-line px-3.5 py-2"
                >
                  <span className="min-w-0 truncate">
                    <b className="font-mono">{e.enrollId}</b> {e.name}
                  </span>
                  {already ? (
                    <span className="text-[13px] text-muted">
                      Already shared today
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      disabled={!listingOpen}
                      onClick={() => setPicked(e)}
                    >
                      List meal
                    </Button>
                  )}
                </li>
              );
            })
          ) : (
            <li className="text-[13px] text-muted">
              No active employee matches.
            </li>
          )}
        </ul>
      )}

      <p className="mt-3 text-[13px] text-muted">
        The employee stays the owner. You are recorded as the lister.
        {today &&
          !listingOpen &&
          ` Listing closed at ${formatHHmm(today.listingDeadline)}.`}
      </p>

      <ConfirmModal
        open={!!picked}
        onOpenChange={(o) => !o && setPicked(null)}
        title="List this meal?"
        description={
          picked &&
          `List today's meal for ${picked.enrollId} ${picked.name}. They stay the owner and the counter serves by their ID. Listings can't be withdrawn.`
        }
        confirmLabel="List meal"
        pendingLabel="Listing…"
        pending={share.isPending}
        onConfirm={onConfirm}
      />
    </>
  );
}
