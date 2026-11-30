import ExcelJS from 'exceljs';
import {
  csvCell,
  parseImportFile,
  UploadedFile,
  validateRows,
} from './import-parser';

const file = (name: string, content: string | Buffer): UploadedFile => {
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content);
  return { originalname: name, mimetype: '', buffer, size: buffer.length };
};

const none = { enrollIds: new Set<string>(), emails: new Set<string>() };

describe('import-parser', () => {
  describe('parseImportFile', () => {
    it('parses CSV with BOM, any header case/order, skipping blank lines', async () => {
      const csv =
        '\uFEFFenroll,EMAIL,Employee Name\n1025, A@Neoscoder.com ,Employee A\n\n1018,b@neoscoder.com,Employee B\n';
      const rows = await parseImportFile(file('emp.csv', csv));
      expect(rows).toEqual([
        {
          row: 2,
          name: 'Employee A',
          email: 'a@neoscoder.com',
          enrollId: '1025',
        },
        {
          row: 4,
          name: 'Employee B',
          email: 'b@neoscoder.com',
          enrollId: '1018',
        },
      ]);
    });

    it('parses XLSX including numeric enroll IDs', async () => {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Sheet1');
      ws.addRow(['Employee Name', 'Email', 'Enroll']);
      ws.addRow(['Employee C', 'c@neoscoder.com', 1032]);
      const buffer = Buffer.from(await wb.xlsx.writeBuffer());
      const rows = await parseImportFile(file('emp.xlsx', buffer));
      expect(rows).toEqual([
        {
          row: 2,
          name: 'Employee C',
          email: 'c@neoscoder.com',
          enrollId: '1032',
        },
      ]);
    });

    it.each([
      ['wrong extension', file('emp.txt', 'a,b,c')],
      ['missing headers', file('emp.csv', 'Name,Email,Enroll\nA,a@x.com,1')],
      ['header only', file('emp.csv', 'Employee Name,Email,Enroll\n')],
      ['binary CSV', file('emp.csv', Buffer.from([0x45, 0x00, 0x46]))],
      ['fake xlsx', file('emp.xlsx', 'not a zip')],
      ['no file', undefined],
    ])('rejects %s', async (_, f) => {
      await expect(parseImportFile(f)).rejects.toMatchObject({
        response: { code: 'INVALID_IMPORT_FILE' },
      });
    });
  });

  describe('validateRows', () => {
    it('flags field errors and in-file / DB duplicates', () => {
      const result = validateRows(
        [
          { row: 2, name: 'A', email: 'a@x.com', enrollId: '1' },
          { row: 3, name: '', email: 'bad', enrollId: '' },
          { row: 4, name: 'Dup', email: 'a@x.com', enrollId: '1' },
          { row: 5, name: 'Old', email: 'old@x.com', enrollId: '9' },
        ],
        { enrollIds: new Set(['9']), emails: new Set() },
      );
      expect(result.map((r) => r.valid)).toEqual([true, false, false, false]);
      expect(result[1].errors.map((e) => e.field)).toEqual([
        'name',
        'email',
        'enrollId',
      ]);
      expect(result[2].errors.every((e) => e.duplicate)).toBe(true);
      expect(result[3].errors).toEqual([
        {
          field: 'enrollId',
          message: 'Enroll ID already registered.',
          duplicate: true,
        },
      ]);
    });

    it('accepts valid rows', () => {
      const [r] = validateRows(
        [{ row: 2, name: 'A', email: 'a@x.com', enrollId: 'EMP-01' }],
        none,
      );
      expect(r.valid).toBe(true);
    });
  });

  it('csvCell neutralizes formulas and escapes quotes', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('plain')).toBe('plain');
    expect(csvCell(3)).toBe('3');
  });
});
