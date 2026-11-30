import { BadRequestException } from '@nestjs/common';
import { isEmail } from 'class-validator';
import ExcelJS from 'exceljs';
import Papa from 'papaparse';
import {
  EMAIL_MAX,
  ENROLL_ID_MESSAGE,
  ENROLL_ID_REGEX,
  NAME_MAX,
} from '../employee.rules';

export const IMPORT_HEADERS = ['Employee Name', 'Email', 'Enroll'] as const;
export const IMPORT_MAX_BYTES = 1024 * 1024; // 1 MB
export const IMPORT_MAX_ROWS = 1000;

export interface ParsedRow {
  row: number; // row number in the file (header = 1)
  name: string;
  email: string;
  enrollId: string;
}

export interface RowError {
  field: 'name' | 'email' | 'enrollId';
  message: string;
  duplicate?: boolean;
}

export interface ValidatedRow extends ParsedRow {
  valid: boolean;
  errors: RowError[];
}

export interface UploadedFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

const invalidFile = (message: string) =>
  new BadRequestException({ code: 'INVALID_IMPORT_FILE', message });

/** Validates type/size/content and returns raw rows. Throws 400 INVALID_IMPORT_FILE. */
export async function parseImportFile(
  file: UploadedFile | undefined,
): Promise<ParsedRow[]> {
  if (!file?.buffer?.length) throw invalidFile('No file uploaded.');
  if (file.size > IMPORT_MAX_BYTES) throw invalidFile('File exceeds 1 MB.');

  const ext = file.originalname.toLowerCase().split('.').pop();
  let cells: { row: number; values: string[] }[];
  if (ext === 'csv') {
    cells = parseCsv(file.buffer);
  } else if (ext === 'xlsx') {
    cells = await parseXlsx(file.buffer);
  } else {
    throw invalidFile('Only .csv or .xlsx files are allowed.');
  }

  if (!cells.length) throw invalidFile('File is empty.');
  const [header, ...data] = cells;
  const idx = mapHeader(header.values);
  if (data.length === 0) throw invalidFile('File has no data rows.');
  if (data.length > IMPORT_MAX_ROWS) {
    throw invalidFile(`File exceeds ${IMPORT_MAX_ROWS} data rows.`);
  }

  return data.map(({ row, values }) => ({
    row,
    name: (values[idx.name] ?? '').trim(),
    email: (values[idx.email] ?? '').trim().toLowerCase(),
    enrollId: (values[idx.enrollId] ?? '').trim(),
  }));
}

function parseCsv(buffer: Buffer) {
  if (buffer.includes(0)) throw invalidFile('CSV contains binary content.');
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '');
  const result = Papa.parse<string[]>(text, { skipEmptyLines: false });
  if (result.errors.some((e) => e.type === 'Quotes')) {
    throw invalidFile('CSV has malformed quotes.');
  }
  return result.data
    .map((values, i) => ({ row: i + 1, values }))
    .filter((r) => r.values.some((v) => v?.trim()));
}

async function parseXlsx(buffer: Buffer) {
  // XLSX is a zip archive: must start with "PK".
  if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
    throw invalidFile('File is not a valid .xlsx workbook.');
  }
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buffer as unknown as ExcelJS.Buffer);
  } catch {
    throw invalidFile('File is not a valid .xlsx workbook.');
  }
  const ws = wb.worksheets[0];
  if (!ws) throw invalidFile('Workbook has no sheets.');
  if (ws.actualRowCount > IMPORT_MAX_ROWS + 1) {
    throw invalidFile(`File exceeds ${IMPORT_MAX_ROWS} data rows.`);
  }

  const rows: { row: number; values: string[] }[] = [];
  ws.eachRow({ includeEmpty: false }, (r, rowNumber) => {
    const values: string[] = [];
    for (let c = 1; c <= r.cellCount; c++) values.push(r.getCell(c).text);
    if (values.some((v) => v.trim())) rows.push({ row: rowNumber, values });
  });
  return rows;
}

function mapHeader(values: string[]) {
  const normalized = values.map((v) => (v ?? '').trim().toLowerCase());
  const find = (h: string) => normalized.indexOf(h.toLowerCase());
  const idx = {
    name: find(IMPORT_HEADERS[0]),
    email: find(IMPORT_HEADERS[1]),
    enrollId: find(IMPORT_HEADERS[2]),
  };
  if (Object.values(idx).some((i) => i === -1)) {
    throw invalidFile(
      `Invalid columns. Required headers: ${IMPORT_HEADERS.join(', ')}.`,
    );
  }
  return idx;
}

/**
 * Field rules + duplicate detection (within file and against existing DB records).
 * The first occurrence of a value in the file wins; later ones are duplicates.
 */
export function validateRows(
  rows: ParsedRow[],
  existing: { enrollIds: Set<string>; emails: Set<string> },
): ValidatedRow[] {
  const seenEnroll = new Set<string>();
  const seenEmail = new Set<string>();

  return rows.map((r) => {
    const errors: RowError[] = [];

    if (!r.name) errors.push({ field: 'name', message: 'Name is required.' });
    else if (r.name.length > NAME_MAX)
      errors.push({
        field: 'name',
        message: `Name exceeds ${NAME_MAX} chars.`,
      });

    if (!r.email)
      errors.push({ field: 'email', message: 'Email is required.' });
    else if (r.email.length > EMAIL_MAX || !isEmail(r.email))
      errors.push({ field: 'email', message: 'Email format is invalid.' });
    else if (existing.emails.has(r.email))
      errors.push({
        field: 'email',
        message: 'Email already registered.',
        duplicate: true,
      });
    else if (seenEmail.has(r.email))
      errors.push({
        field: 'email',
        message: 'Duplicate email in file.',
        duplicate: true,
      });

    if (!r.enrollId)
      errors.push({ field: 'enrollId', message: 'Enroll ID is required.' });
    else if (!ENROLL_ID_REGEX.test(r.enrollId))
      errors.push({ field: 'enrollId', message: ENROLL_ID_MESSAGE });
    else if (existing.enrollIds.has(r.enrollId))
      errors.push({
        field: 'enrollId',
        message: 'Enroll ID already registered.',
        duplicate: true,
      });
    else if (seenEnroll.has(r.enrollId))
      errors.push({
        field: 'enrollId',
        message: 'Duplicate Enroll ID in file.',
        duplicate: true,
      });

    if (r.email) seenEmail.add(r.email);
    if (r.enrollId) seenEnroll.add(r.enrollId);

    return { ...r, valid: errors.length === 0, errors };
  });
}

/** Neutralizes spreadsheet formula injection (=, +, -, @) and quotes for CSV output. */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
