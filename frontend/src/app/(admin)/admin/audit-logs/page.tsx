"use client";

import { useState } from "react";
import { AdminFilters, compact } from "@/components/admin/AdminFilters";
import { ReportsTabs } from "@/components/admin/ReportsTabs";
import { Badge } from "@/components/ui/Badge";
import { PageTitle } from "@/components/ui/Card";
import { DataTable, Pagination } from "@/components/ui/DataTable";
import { QueryError } from "@/components/ui/QueryError";
import { useAuditLogs, type AuditQuery } from "@/hooks/admin";
import { useDebounced } from "@/hooks/useDebounced";
import { formatDateTime } from "@/lib/time";
import { AUDIT_ACTIONS, type AuditAction } from "@/types/api";

/** Sentence-case labels for audit action codes (no all-caps in the UI). */
const ACTION_LABELS: Record<AuditAction, string> = {
  EMPLOYEE_CREATED: "Employee created",
  EMPLOYEE_UPDATED: "Employee updated",
  EMPLOYEE_STATUS_CHANGED: "Employee status changed",
  BULK_IMPORT: "Bulk import",
  ADMIN_MEAL_LISTED: "Meal listed by admin",
  ADMIN_BOOKING: "Booking by admin",
  ADMIN_BOOKING_CANCELLED: "Booking cancelled by admin",
  PASSWORD_CHANGED: "Password changed",
};

const initial = { from: "", to: "", action: "", actorEnrollId: "" };

export default function AuditLogsPage() {
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(1);
  const f = useDebounced(filters);
  const logs = useAuditLogs({ page, limit: 20, ...compact(f) } as AuditQuery);

  return (
    <>
      <PageTitle>Reports &amp; audit</PageTitle>
      <ReportsTabs current="/admin/audit-logs" />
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
            key: "action",
            label: "Action",
            type: "select",
            options: AUDIT_ACTIONS.map((a) => ({
              value: a,
              label: ACTION_LABELS[a],
            })),
          },
          {
            key: "actorEnrollId",
            label: "Actor Enroll ID",
            type: "text",
            placeholder: "Exact ID",
          },
        ]}
      />

      {logs.error && !logs.data ? (
        <QueryError error={logs.error} onRetry={() => logs.refetch()} />
      ) : (
        <DataTable
          caption="Audit log"
          loading={logs.isPending}
          rows={logs.data?.data}
          rowKey={(l) => l.id}
          empty="No audit entries match these filters."
          columns={[
            {
              key: "when",
              header: "When",
              className: "whitespace-nowrap",
              cell: (l) => formatDateTime(l.createdAt),
            },
            {
              key: "actor",
              header: "Actor",
              cell: (l) => (
                <>
                  <b className="font-mono">{l.actor.enrollId}</b> {l.actor.name}
                </>
              ),
            },
            {
              key: "action",
              header: "Action",
              cell: (l) => (
                <Badge>
                  {ACTION_LABELS[l.action as AuditAction] ?? l.action}
                </Badge>
              ),
            },
            {
              key: "details",
              header: "Details",
              cell: (l) => (
                <code className="block max-w-[420px] font-mono text-[13px] break-words text-muted">
                  {l.metadata ? JSON.stringify(l.metadata) : "—"}
                </code>
              ),
            },
          ]}
        />
      )}
      {logs.data && (
        <Pagination
          page={logs.data.page}
          limit={logs.data.limit}
          total={logs.data.total}
          onPageChange={setPage}
        />
      )}
    </>
  );
}
