"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { EmployeeFormModal } from "@/components/admin/EmployeeForm";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClass } from "@/components/ui/Button";
import { PageTitle } from "@/components/ui/Card";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DataTable, Pagination } from "@/components/ui/DataTable";
import { Input, Select } from "@/components/ui/Field";
import { QueryError } from "@/components/ui/QueryError";
import { useEmployees, useSetEmployeeStatus } from "@/hooks/admin";
import { useDebounced } from "@/hooks/useDebounced";
import { errorMessage } from "@/lib/api/errors";
import { useMe } from "@/lib/auth/AuthProvider";
import type { Employee } from "@/types/api";

const LIMIT = 20;

export default function EmployeesPage() {
  const me = useMe();
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());
  const list = useEmployees({
    page,
    limit: LIMIT,
    search: q || undefined,
    isActive: active === "" ? undefined : active === "true",
  });

  const [form, setForm] = useState<{ open: boolean; employee?: Employee }>({
    open: false,
  });
  const [deactivating, setDeactivating] = useState<Employee | null>(null);
  const setStatus = useSetEmployeeStatus();

  const changeStatus = (e: Employee, isActive: boolean) =>
    setStatus.mutate(
      { id: e.id, isActive },
      {
        onSuccess: () => {
          setDeactivating(null);
          toast(
            isActive
              ? "Employee activated."
              : "Employee deactivated and signed out.",
          );
        },
        onError: (err) => {
          setDeactivating(null);
          toast(errorMessage(err));
        },
      },
    );

  return (
    <>
      <PageTitle>Employees</PageTitle>

      <div className="my-[18px] flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label="Search employees"
          placeholder="Search name, email or Enroll ID"
          className="max-w-[320px]"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <Select
          aria-label="Status"
          className="w-auto"
          value={active}
          onChange={(e) => {
            setActive(e.target.value as typeof active);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </Select>
        <Button size="sm" onClick={() => setForm({ open: true })}>
          Add employee
        </Button>
        <Link
          href="/admin/employees/import"
          className={buttonClass("ghost", "sm")}
        >
          Bulk upload
        </Link>
      </div>

      {list.error && !list.data ? (
        <QueryError error={list.error} onRetry={() => list.refetch()} />
      ) : (
        <DataTable
          caption="Employees"
          loading={list.isPending}
          rows={list.data?.data}
          rowKey={(e) => e.id}
          empty={
            q || active
              ? "No employees match."
              : "No employees yet. Add one or bulk upload."
          }
          columns={[
            {
              key: "enroll",
              header: "Enroll ID",
              cell: (e) => <b className="font-mono">{e.enrollId}</b>,
            },
            {
              key: "name",
              header: "Name",
              cell: (e) => (
                <>
                  {e.name} {e.role === "ADMIN" && <Badge>Admin</Badge>}
                </>
              ),
            },
            { key: "email", header: "Email", cell: (e) => e.email },
            {
              key: "status",
              header: "Status",
              cell: (e) => (
                <Badge tone={e.isActive ? "booked" : "cancelled"}>
                  {e.isActive ? "Active" : "Inactive"}
                </Badge>
              ),
            },
            {
              key: "actions",
              header: <span className="sr-only">Actions</span>,
              className: "whitespace-nowrap text-right",
              cell: (e) => (
                <div className="flex justify-end gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setForm({ open: true, employee: e })}
                  >
                    Edit
                  </Button>
                  {e.id === me.id ? (
                    <span className="self-center px-2 text-[13px] text-muted">
                      This is you
                    </span>
                  ) : e.isActive ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeactivating(e)}
                    >
                      Deactivate
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      pending={
                        setStatus.isPending && setStatus.variables?.id === e.id
                      }
                      onClick={() => changeStatus(e, true)}
                    >
                      Activate
                    </Button>
                  )}
                </div>
              ),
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
      <p className="mt-2.5 text-[13px] text-muted">
        Passwords are never shown. New accounts get the default password and
        must change it at first sign-in.
      </p>

      {form.open && (
        <EmployeeFormModal
          key={form.employee?.id ?? "new"}
          open
          employee={form.employee}
          onOpenChange={(o) => !o && setForm({ open: false })}
        />
      )}
      <ConfirmModal
        open={!!deactivating}
        onOpenChange={(o) => !o && setDeactivating(null)}
        title="Deactivate employee?"
        description={
          deactivating &&
          `${deactivating.enrollId} ${deactivating.name} is signed out right away and can't sign in until reactivated.`
        }
        confirmLabel="Deactivate"
        pendingLabel="Deactivating…"
        cancelLabel="Keep active"
        variant="danger"
        pending={setStatus.isPending}
        onConfirm={() => deactivating && changeStatus(deactivating, false)}
      />
    </>
  );
}
