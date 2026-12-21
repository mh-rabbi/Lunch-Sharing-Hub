import { cn } from "@/lib/cn";
import { Button } from "./Button";
import { Skeleton } from "./Card";

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  className?: string;
}

/**
 * Table in a solid card (no blur on long lists, design §20) with horizontal
 * scroll on small screens.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  empty = "Nothing to show yet.",
  caption,
  className,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  loading?: boolean;
  empty?: React.ReactNode;
  caption?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-x-auto rounded-card border border-line bg-card p-2 shadow-glass",
        className,
      )}
    >
      <table className="w-full border-collapse text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn(
                  "border-b border-line px-3 py-2.5 text-left font-medium whitespace-nowrap text-muted",
                  c.className,
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading && !rows?.length ? (
            Array.from({ length: 4 }, (_, i) => (
              <tr key={i} aria-hidden>
                {columns.map((c) => (
                  <td key={c.key} className="border-b border-line p-3">
                    <Skeleton className="w-3/4" />
                  </td>
                ))}
              </tr>
            ))
          ) : rows?.length ? (
            rows.map((row) => (
              <tr key={rowKey(row)} className="[&:last-child>td]:border-b-0">
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={cn("border-b border-line p-3", c.className)}
                  >
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length} className="p-3 text-muted">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/** "Showing 1–20 of 45" with Previous/Next. Hidden when everything fits on one page. */
export function Pagination({
  page,
  limit,
  total,
  onPageChange,
}: {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (total <= limit) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <nav
      aria-label="Pagination"
      className="mt-3 flex flex-wrap items-center gap-2 text-sm"
    >
      <span className="mr-auto text-muted">
        Showing {from}–{to} of {total}
      </span>
      <Button
        variant="ghost"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={page >= pages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
