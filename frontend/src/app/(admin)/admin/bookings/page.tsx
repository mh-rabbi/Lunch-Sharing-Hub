"use client";

import { useState } from "react";
import { AdminFilters, compact } from "@/components/admin/AdminFilters";
import { CancelBookingDialog } from "@/components/admin/CancelBookingDialog";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageTitle } from "@/components/ui/Card";
import { DataTable, Pagination } from "@/components/ui/DataTable";
import { QueryError } from "@/components/ui/QueryError";
import { useAdminBookings, type AdminBookingsQuery } from "@/hooks/admin";
import { useDebounced } from "@/hooks/useDebounced";
import { dhakaToday, formatDateOnly, formatTime } from "@/lib/time";
import type { Booking, Person } from "@/types/api";

const who = (p: Person) => (
  <>
    <b className="font-mono">{p.enrollId}</b> {p.name}
  </>
);

function statusBadge(b: Booking) {
  if (b.status === "CONFIRMED") return <Badge tone="booked">Confirmed</Badge>;
  return (
    <Badge tone="cancelled">
      {b.cancelledByAdmin ? "Cancelled by admin" : "Cancelled"}
    </Badge>
  );
}

export default function AdminBookingsPage() {
  const today = dhakaToday();
  const initial = {
    from: today,
    to: today,
    status: "",
    ownerEnrollId: "",
    bookerEnrollId: "",
  };
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(1);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const f = useDebounced(filters);
  const list = useAdminBookings({
    page,
    limit: 20,
    ...compact(f),
  } as AdminBookingsQuery);

  return (
    <>
      <PageTitle>Bookings</PageTitle>
      <p className="mt-1 text-muted">
        You can cancel today&apos;s bookings at any time. A reason is required
        and recorded.
      </p>
      <AdminFilters
        initial={initial}
        value={filters}
        onChange={(v) => {
          setFilters(v as typeof initial);
          setPage(1);
        }}
        fields={[
          { key: "from", label: "From", type: "date" },
          { key: "to", label: "To", type: "date" },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: [
              { value: "CONFIRMED", label: "Confirmed" },
              { value: "CANCELLED", label: "Cancelled" },
            ],
          },
          {
            key: "ownerEnrollId",
            label: "Owner Enroll ID",
            type: "text",
            placeholder: "Exact ID",
          },
          {
            key: "bookerEnrollId",
            label: "Booker Enroll ID",
            type: "text",
            placeholder: "Exact ID",
          },
        ]}
      />

      {list.error && !list.data ? (
        <QueryError error={list.error} onRetry={() => list.refetch()} />
      ) : (
        <DataTable
          caption="Bookings"
          loading={list.isPending}
          rows={list.data?.data}
          rowKey={(b) => b.id}
          empty="No bookings match these filters."
          columns={[
            { key: "owner", header: "Owner", cell: (b) => who(b.meal.owner) },
            { key: "booker", header: "Booker", cell: (b) => who(b.bookedBy) },
            { key: "status", header: "Status", cell: statusBadge },
            {
              key: "booked",
              header: "Booked",
              className: "whitespace-nowrap",
              cell: (b) =>
                `${b.mealDate === today ? "Today" : formatDateOnly(b.mealDate)}, ${formatTime(b.bookedAt)}`,
            },
            {
              key: "action",
              header: <span className="sr-only">Action</span>,
              cell: (b) =>
                b.status === "CONFIRMED" && b.mealDate === today ? (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setCancelling(b)}
                  >
                    Cancel
                  </Button>
                ) : b.cancelReason ? (
                  <span className="text-[13px] text-muted">
                    “{b.cancelReason}”
                  </span>
                ) : null,
            },
          ]}
        />
      )}
      {list.data && (
        <Pagination
          page={list.data.page}
          limit={list.data.limit}
          total={list.data.total}
          onPageChange={setPage}
        />
      )}

      <CancelBookingDialog
        key={cancelling?.id ?? "none"}
        booking={cancelling}
        onClose={() => setCancelling(null)}
      />
    </>
  );
}
