"use client";

import { useState } from "react";
import { toast } from "sonner";
import { checkImportFile, DropZone } from "@/components/admin/DropZone";
import { StatGrid, StatTile } from "@/components/brand/StatTile";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, PageTitle, SectionTitle } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { DownloadButton } from "@/components/ui/DownloadButton";
import { Steps } from "@/components/ui/Tabs";
import {
  downloadImportErrors,
  downloadImportTemplate,
  useBulkImport,
  useImportHistory,
} from "@/hooks/admin";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/time";
import type { BulkImportResult, ImportRow } from "@/types/api";

type State =
  | { step: 0; error?: string | null }
  | { step: 1; file: File; preview: BulkImportResult }
  | { step: 2; result: BulkImportResult };

export default function BulkUploadPage() {
  const [state, setState] = useState<State>({ step: 0 });
  const upload = useBulkImport();
  const history = useImportHistory();

  const preview = (file: File) => {
    const problem = checkImportFile(file);
    if (problem) return setState({ step: 0, error: problem });
    upload.mutate(
      { file, dryRun: true },
      {
        onSuccess: (res) => setState({ step: 1, file, preview: res }),
        onError: (e) => setState({ step: 0, error: errorMessage(e) }),
      },
    );
  };

  const confirm = (file: File) =>
    upload.mutate(
      { file, dryRun: false },
      {
        onSuccess: (res) => {
          setState({ step: 2, result: res });
          toast(`${res.importedRows} employees imported.`);
        },
        onError: (e) => toast(errorMessage(e)),
      },
    );

  return (
    <>
      <PageTitle>Bulk upload</PageTitle>
      <p className="mt-1 text-muted">
        CSV or XLSX · up to 1 MB and 1,000 rows · columns: Employee Name, Email,
        Enroll
      </p>
      <Steps
        steps={["Upload", "Preview (dry run)", "Import"]}
        current={state.step}
      />

      {state.step === 0 && (
        <>
          <DropZone
            onFile={preview}
            disabled={upload.isPending}
            error={state.error}
          />
          <DownloadButton
            variant="ghost"
            size="sm"
            className="mt-3.5"
            download={downloadImportTemplate}
          >
            Download template
          </DownloadButton>
        </>
      )}

      {state.step === 1 && (
        <>
          <p className="text-sm">
            <b>{state.file.name}</b>
          </p>
          <StatGrid>
            <StatTile value={state.preview.totalRows} label="Total rows" />
            <StatTile
              value={state.preview.validRows}
              label="Valid"
              valueClassName="text-green-ink"
            />
            <StatTile
              value={state.preview.failedRows}
              label="Failed"
              valueClassName="text-red-ink"
            />
            <StatTile value={state.preview.duplicateRows} label="Duplicate" />
          </StatGrid>
          <RowsTable rows={state.preview.rows} />
          <div className="my-[18px] flex flex-wrap items-center gap-2">
            <Button
              disabled={state.preview.validRows === 0}
              pending={upload.isPending}
              onClick={() => confirm(state.file)}
            >
              {upload.isPending
                ? "Importing…"
                : `Import ${state.preview.validRows} valid ${state.preview.validRows === 1 ? "row" : "rows"}`}
            </Button>
            <Button
              variant="ghost"
              disabled={upload.isPending}
              onClick={() => setState({ step: 0 })}
            >
              Choose another file
            </Button>
            <span className="text-[13px] text-muted">
              {state.preview.validRows === 0
                ? "No valid rows to import. Fix the file and upload it again."
                : "Failed rows won't block valid ones."}
            </span>
          </div>
        </>
      )}

      {state.step === 2 && (
        <Card>
          <h2 className="text-2xl">
            {state.result.importedRows}{" "}
            {state.result.importedRows === 1 ? "employee" : "employees"}{" "}
            imported
          </h2>
          <p className="mt-1.5 text-muted">
            {state.result.failedRows
              ? `${state.result.failedRows} ${state.result.failedRows === 1 ? "row" : "rows"} failed.`
              : "No rows failed."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {state.result.failedRows > 0 && state.result.batchId && (
              <DownloadButton
                variant="ghost"
                size="sm"
                download={() => downloadImportErrors(state.result.batchId!)}
              >
                Download error report
              </DownloadButton>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setState({ step: 0 })}
            >
              Upload another
            </Button>
          </div>
        </Card>
      )}

      <SectionTitle className="mt-[30px] mb-2.5">Import history</SectionTitle>
      <DataTable
        caption="Import history"
        loading={history.isPending}
        rows={history.data}
        rowKey={(b) => b.id}
        empty="No imports yet."
        columns={[
          { key: "file", header: "File", cell: (b) => b.fileName },
          { key: "rows", header: "Rows", cell: (b) => b.totalRows },
          { key: "ok", header: "Imported", cell: (b) => b.successfulRows },
          { key: "failed", header: "Failed", cell: (b) => b.failedRows },
          {
            key: "by",
            header: "By",
            cell: (b) => (
              <>
                <span className="font-mono">{b.uploadedBy.enrollId}</span>{" "}
                {b.uploadedBy.name}
              </>
            ),
          },
          {
            key: "when",
            header: "When",
            cell: (b) => formatDateTime(b.createdAt),
          },
          {
            key: "errors",
            header: <span className="sr-only">Error report</span>,
            className: "text-right",
            cell: (b) =>
              b.failedRows > 0 && (
                <DownloadButton
                  variant="ghost"
                  size="sm"
                  download={() => downloadImportErrors(b.id)}
                >
                  Errors
                </DownloadButton>
              ),
          },
        ]}
      />
    </>
  );
}

function RowsTable({ rows }: { rows: ImportRow[] }) {
  return (
    <DataTable
      caption="Import preview"
      rows={rows}
      rowKey={(r) => String(r.row)}
      empty="The file has no data rows."
      columns={[
        { key: "row", header: "Row", cell: (r) => r.row },
        { key: "name", header: "Name", cell: (r) => r.name || "—" },
        { key: "email", header: "Email", cell: (r) => r.email || "—" },
        {
          key: "enroll",
          header: "Enroll",
          cell: (r) => <span className="font-mono">{r.enrollId || "—"}</span>,
        },
        {
          key: "result",
          header: "Result",
          cell: (r) =>
            r.valid ? (
              <Badge tone="booked">Valid</Badge>
            ) : (
              <div className="flex flex-wrap gap-1">
                {r.errors.map((e, i) => (
                  <Badge key={i} tone="cancelled">
                    {e.message}
                  </Badge>
                ))}
              </div>
            ),
        },
      ]}
    />
  );
}
