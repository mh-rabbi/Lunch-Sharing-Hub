/** Neutralizes spreadsheet formula injection (=, +, -, @) and quotes for CSV output. */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Builds a CSV document from a header row and data rows. */
export function toCsv(
  header: string[],
  rows: (string | number | null | undefined)[][],
): string {
  return (
    [header.map(csvCell), ...rows.map((r) => r.map(csvCell))]
      .map((r) => r.join(','))
      .join('\n') + '\n'
  );
}
