"use client";

import { useState } from "react";
import { AdminFilters, compact } from "@/components/admin/AdminFilters";
import { EmployeePicker } from "@/components/admin/EmployeePicker";
import { MealTicket, MealTicketSkeleton } from "@/components/brand/MealTicket";
import { StatusBadge } from "@/components/ui/Badge";
import {
  Card,
  EmptyState,
  PageTitle,
  SectionTitle,
} from "@/components/ui/Card";
import { DataTable, Pagination } from "@/components/ui/DataTable";
import { QueryError } from "@/components/ui/QueryError";
import { useAdminMeals, type AdminMealsQuery } from "@/hooks/admin";
import { useTodayMeals } from "@/hooks/meals";
import { useDebounced } from "@/hooks/useDebounced";
import { dhakaToday, formatDateOnly, formatTime } from "@/lib/time";
import type { Meal, Person } from "@/types/api";

const who = (p: Person) => (
  <>
    <b className="font-mono">{p.enrollId}</b> {p.name}
  </>
);

/** "Listed by 1001 Farhana (admin)" vs "owner" (design §12). */
function listedBy(m: Meal) {
  return m.createdBy.enrollId === m.owner.enrollId ? (
    "owner"
  ) : (
    <>
      <span className="font-mono">{m.createdBy.enrollId}</span>{" "}
      {m.createdBy.name} (admin)
    </>
  );
}

export default function AdminMealsPage() {
  const today = useTodayMeals();
  const initial = {
    from: dhakaToday(),
    to: dhakaToday(),
    status: "",
    ownerEnrollId: "",
  };
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(1);
  const f = useDebounced(filters);
  const all = useAdminMeals({
    page,
    limit: 20,
    ...compact(f),
  } as AdminMealsQuery);

  return (
    <>
      <PageTitle>Meal management</PageTitle>
      <div className="mt-5 grid items-start gap-5 md:grid-cols-[1fr_1.4fr]">
        <Card>
          <b>List a meal for an employee</b>
          <EmployeePicker today={today.data} />
        </Card>
        <div className="grid gap-3">
          <SectionTitle>Today</SectionTitle>
          {today.error && !today.data ? (
            <QueryError error={today.error} onRetry={() => today.refetch()} />
          ) : !today.data ? (
            <MealTicketSkeleton />
          ) : today.data.meals.length === 0 ? (
            <EmptyState>No meals listed yet today.</EmptyState>
          ) : (
            today.data.meals.map((m) => (
              <MealTicket
                key={m.id}
                owner={m.owner}
                status={m.status === "BOOKED" ? "BOOKED" : "AVAILABLE"}
                meta={
                  <>
                    Listed by {listedBy(m)} · {formatTime(m.createdAt)}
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
              />
            ))
          )}
        </div>
      </div>

      <SectionTitle className="mt-10">All listings</SectionTitle>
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
              { value: "AVAILABLE", label: "Available" },
              { value: "BOOKED", label: "Booked" },
            ],
          },
          {
            key: "ownerEnrollId",
            label: "Owner Enroll ID",
            type: "text",
            placeholder: "Exact ID",
          },
        ]}
      />
      {all.error && !all.data ? (
        <QueryError error={all.error} onRetry={() => all.refetch()} />
      ) : (
        <DataTable
          caption="All meal listings"
          loading={all.isPending}
          rows={all.data?.data}
          rowKey={(m) => m.id}
          empty="No listings match these filters."
          columns={[
            {
              key: "date",
              header: "Date",
              cell: (m) => formatDateOnly(m.mealDate),
            },
            { key: "owner", header: "Owner", cell: (m) => who(m.owner) },
            { key: "by", header: "Listed by", cell: (m) => listedBy(m) },
            {
              key: "booker",
              header: "Booker",
              cell: (m) => (m.booking ? who(m.booking.bookedBy) : "—"),
            },
            {
              key: "status",
              header: "Status",
              cell: (m) => <StatusBadge status={m.status} />,
            },
          ]}
        />
      )}
      {all.data && (
        <Pagination
          page={all.data.page}
          limit={all.data.limit}
          total={all.data.total}
          onPageChange={setPage}
        />
      )}
    </>
  );
}
