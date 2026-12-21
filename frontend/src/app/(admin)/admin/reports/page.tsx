"use client";

import { useState } from "react";
import { ReportsTabs } from "@/components/admin/ReportsTabs";
import { StatGrid, StatTile } from "@/components/brand/StatTile";
import { StatusBadge } from "@/components/ui/Badge";
import { PageTitle, SectionTitle } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { DownloadButton } from "@/components/ui/DownloadButton";
import { Field, Input } from "@/components/ui/Field";
import { QueryError } from "@/components/ui/QueryError";
import { downloadDailyReport, useDailyReport } from "@/hooks/admin";
import { dhakaToday, formatTime } from "@/lib/time";

const pair = (id: string | null, name: string | null) =>
  id ? (
    <>
      <b className="font-mono">{id}</b> {name}
    </>
  ) : (
    "—"
  );

export default function ReportsPage() {
  const [date, setDate] = useState(dhakaToday());
  const report = useDailyReport(date);
  const r = report.data;

  return (
    <>
      <PageTitle>Reports &amp; audit</PageTitle>
      <ReportsTabs current="/admin/reports" />

      <div className="flex flex-wrap items-end gap-3">
        <Field label="Date" className="mt-0 w-[190px]">
          <Input
            type="date"
            value={date}
            max={dhakaToday()}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
        </Field>
        <DownloadButton
          size="sm"
          className="mb-1"
          download={() => downloadDailyReport(date)}
        >
          Export CSV
        </DownloadButton>
      </div>

      {report.error && !r ? (
        <QueryError
          className="mt-6"
          error={report.error}
          onRetry={() => report.refetch()}
        />
      ) : (
        <>
          <StatGrid>
            <StatTile value={r?.summary.shared ?? "–"} label="Shared" />
            <StatTile value={r?.summary.booked ?? "–"} label="Booked" />
            <StatTile value={r?.summary.available ?? "–"} label="Available" />
            <StatTile value={r?.summary.cancelled ?? "–"} label="Cancelled" />
          </StatGrid>

          <DataTable
            caption="Meals on this day"
            loading={report.isPending}
            rows={r?.meals}
            rowKey={(m) => `${m.ownerEnrollId}-${m.listedAt}`}
            empty="No meals were shared on this day."
            columns={[
              {
                key: "owner",
                header: "Owner",
                cell: (m) => pair(m.ownerEnrollId, m.ownerName),
              },
              {
                key: "by",
                header: "Listed by",
                cell: (m) =>
                  m.listedByEnrollId === m.ownerEnrollId
                    ? "Owner"
                    : pair(m.listedByEnrollId, m.listedByName),
              },
              {
                key: "listed",
                header: "Listed",
                cell: (m) => formatTime(m.listedAt),
              },
              {
                key: "booker",
                header: "Booker",
                cell: (m) => pair(m.bookerEnrollId, m.bookerName),
              },
              {
                key: "status",
                header: "Status",
                cell: (m) => <StatusBadge status={m.status} />,
              },
            ]}
          />

          {r && r.cancelledBookings.length > 0 && (
            <>
              <SectionTitle className="mt-7 mb-2.5">
                Cancelled bookings
              </SectionTitle>
              <DataTable
                caption="Cancelled bookings"
                rows={r.cancelledBookings}
                rowKey={(b) => `${b.bookerEnrollId}-${b.bookedAt}`}
                columns={[
                  {
                    key: "owner",
                    header: "Owner",
                    cell: (b) => pair(b.ownerEnrollId, b.ownerName),
                  },
                  {
                    key: "booker",
                    header: "Booker",
                    cell: (b) => pair(b.bookerEnrollId, b.bookerName),
                  },
                  {
                    key: "booked",
                    header: "Booked",
                    cell: (b) => formatTime(b.bookedAt),
                  },
                  {
                    key: "cancelled",
                    header: "Cancelled",
                    cell: (b) =>
                      b.cancelledAt ? formatTime(b.cancelledAt) : "—",
                  },
                  {
                    key: "by",
                    header: "By",
                    cell: (b) =>
                      b.cancelledByAdmin ? (
                        <>
                          Admin
                          {b.cancelReason && (
                            <span className="text-muted">
                              {" "}
                              · “{b.cancelReason}”
                            </span>
                          )}
                        </>
                      ) : (
                        "Booker"
                      ),
                  },
                ]}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
