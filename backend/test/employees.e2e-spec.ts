import { INestApplication } from '@nestjs/common';
import { Role } from '@prisma/client';
import ExcelJS from 'exceljs';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  createEmployee,
  createTestApp,
  DEFAULT_PASSWORD,
  login,
  uniqueId,
  uniqueNumericId,
} from './helpers';

const BASE = '/api/v1/admin/employees';
const uniq = () => uniqueId('E');

describe('Employee management (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let adminId: string;
  let adminAuth: { Authorization: string };
  let empAuth: { Authorization: string };
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    const admin = await createEmployee(prisma, { role: Role.ADMIN });
    const emp = await createEmployee(prisma);
    adminId = admin.id;
    adminAuth = {
      Authorization: `Bearer ${(await login(app, admin.enrollId)).accessToken}`,
    };
    empAuth = {
      Authorization: `Bearer ${(await login(app, emp.enrollId)).accessToken}`,
    };
  });

  afterAll(async () => {
    await app.close();
  });

  it('forbids employees', async () => {
    await http().get(BASE).set(empAuth).expect(403);
    await http().post(BASE).set(empAuth).send({}).expect(403);
  });

  describe('manual creation', () => {
    it('creates an employee who can log in with the default password', async () => {
      const enrollId = uniq();
      const res = await http()
        .post(BASE)
        .set(adminAuth)
        .send({
          name: ' New Person ',
          email: `${enrollId}@Neoscoder.com`,
          enrollId,
        })
        .expect(201);
      expect(res.body).toMatchObject({
        name: 'New Person',
        email: `${enrollId.toLowerCase()}@neoscoder.com`,
        enrollId,
        role: 'EMPLOYEE',
        isActive: true,
        mustChangePassword: true,
      });
      expect(res.body).not.toHaveProperty('passwordHash');

      const session = await login(app, enrollId, DEFAULT_PASSWORD);
      expect(session.user.mustChangePassword).toBe(true);

      const audit = await prisma.auditLog.findFirst({
        where: { action: 'EMPLOYEE_CREATED', entityId: res.body.id },
      });
      expect(audit?.actorId).toBe(adminId);
    });

    it('accepts a numeric enroll ID', async () => {
      const enrollId = uniqueNumericId();
      const res = await http()
        .post(BASE)
        .set(adminAuth)
        .send({ name: 'Num', email: `num${enrollId}@neoscoder.com`, enrollId })
        .expect(201);
      expect(res.body.enrollId).toBe(String(enrollId));
    });

    it('rejects duplicate enroll ID and email (case-insensitive)', async () => {
      const enrollId = uniq();
      const email = `${enrollId}@neoscoder.com`.toLowerCase();
      await http()
        .post(BASE)
        .set(adminAuth)
        .send({ name: 'A', email, enrollId })
        .expect(201);

      let res = await http()
        .post(BASE)
        .set(adminAuth)
        .send({ name: 'B', email: `other${enrollId}@neoscoder.com`, enrollId })
        .expect(409);
      expect(res.body.code).toBe('DUPLICATE_ENROLL_ID');

      res = await http()
        .post(BASE)
        .set(adminAuth)
        .send({ name: 'C', email: email.toUpperCase(), enrollId: uniq() })
        .expect(409);
      expect(res.body.code).toBe('DUPLICATE_EMAIL');
    });

    it('validates fields', async () => {
      const res = await http()
        .post(BASE)
        .set(adminAuth)
        .send({ name: '', email: 'not-an-email', enrollId: 'bad id!' })
        .expect(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
      expect(res.body.message).toHaveLength(3);
    });
  });

  describe('list, update, status', () => {
    it('searches by enroll ID / name / email and paginates', async () => {
      const enrollId = uniq();
      await http()
        .post(BASE)
        .set(adminAuth)
        .send({
          name: 'Searchable Person',
          email: `${enrollId}@neoscoder.com`,
          enrollId,
        })
        .expect(201);

      for (const search of [enrollId, 'searchable', enrollId.toLowerCase()]) {
        const res = await http()
          .get(BASE)
          .query({ search })
          .set(adminAuth)
          .expect(200);
        expect(res.body.total).toBe(1);
        expect(res.body.data[0].enrollId).toBe(enrollId);
      }
      const page = await http()
        .get(BASE)
        .query({ limit: 2, page: 1 })
        .set(adminAuth)
        .expect(200);
      expect(page.body.data).toHaveLength(2);
      expect(page.body.total).toBeGreaterThan(2);
    });

    it('updates employee info and rejects clashes', async () => {
      const a = await createEmployee(prisma);
      const b = await createEmployee(prisma);
      const res = await http()
        .patch(`${BASE}/${a.id}`)
        .set(adminAuth)
        .send({ name: 'Renamed' })
        .expect(200);
      expect(res.body.name).toBe('Renamed');

      const clash = await http()
        .patch(`${BASE}/${a.id}`)
        .set(adminAuth)
        .send({ email: b.email })
        .expect(409);
      expect(clash.body.code).toBe('DUPLICATE_EMAIL');

      // Keeping its own email is not a clash.
      await http()
        .patch(`${BASE}/${a.id}`)
        .set(adminAuth)
        .send({ email: a.email })
        .expect(200);

      // Password cannot be set through update.
      await http()
        .patch(`${BASE}/${a.id}`)
        .set(adminAuth)
        .send({ password: 'x' })
        .expect(400);
      await http()
        .patch(`${BASE}/00000000-0000-0000-0000-000000000000`)
        .set(adminAuth)
        .send({ name: 'x' })
        .expect(404);
    });

    it('deactivation blocks login and ends sessions; reactivation restores', async () => {
      const emp = await createEmployee(prisma);
      const { accessToken } = await login(app, emp.enrollId);

      await http()
        .patch(`${BASE}/${emp.id}/status`)
        .set(adminAuth)
        .send({ isActive: false })
        .expect(200);
      await http()
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(401);
      const res = await http()
        .post('/api/v1/auth/login')
        .send({ enrollId: emp.enrollId, password: DEFAULT_PASSWORD })
        .expect(401);
      expect(res.body.code).toBe('ACCOUNT_INACTIVE');

      await http()
        .patch(`${BASE}/${emp.id}/status`)
        .set(adminAuth)
        .send({ isActive: true })
        .expect(200);
      await login(app, emp.enrollId);
    });

    it('admin cannot deactivate self', async () => {
      const res = await http()
        .patch(`${BASE}/${adminId}/status`)
        .set(adminAuth)
        .send({ isActive: false })
        .expect(400);
      expect(res.body.code).toBe('CANNOT_DEACTIVATE_SELF');
    });
  });

  describe('bulk import', () => {
    it('serves the CSV template', async () => {
      const res = await http()
        .get(`${BASE}/import-template`)
        .set(adminAuth)
        .expect(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toBe('Employee Name,Email,Enroll\n');
    });

    const buildCsv = (existingEnroll: string) => {
      const a = uniq();
      const b = uniq();
      return {
        a,
        b,
        csv: [
          'Employee Name,Email,Enroll',
          `Valid A,${a}@neoscoder.com,${a}`,
          `Valid B,${b}@neoscoder.com,${b}`,
          `Bad Email,not-an-email,${uniq()}`,
          `In-file Dup,dup${a}@neoscoder.com,${a}`,
          `Db Dup,db${a}@neoscoder.com,${existingEnroll}`,
          `,,`,
          `=cmd(),x${a}@neoscoder.com,`,
        ].join('\n'),
      };
    };

    it('dry run previews without saving', async () => {
      const existing = await createEmployee(prisma);
      const { a, csv } = buildCsv(existing.enrollId);
      const res = await http()
        .post(`${BASE}/bulk-import`)
        .query({ dryRun: true })
        .set(adminAuth)
        .attach('file', Buffer.from(csv), 'employees.csv')
        .expect(201);
      expect(res.body).toMatchObject({
        dryRun: true,
        totalRows: 6, // the fully blank ",," row is skipped
        validRows: 2,
        importedRows: 0,
        failedRows: 4,
        duplicateRows: 2,
      });
      expect(res.body.batchId).toBeUndefined();
      expect(await prisma.employee.count({ where: { enrollId: a } })).toBe(0);
      const badRow = res.body.rows.find((r: { row: number }) => r.row === 4);
      expect(badRow.errors[0]).toMatchObject({ field: 'email' });
    });

    it('imports valid rows, records the batch, and serves an error report', async () => {
      const existing = await createEmployee(prisma);
      const { a, b, csv } = buildCsv(existing.enrollId);
      const res = await http()
        .post(`${BASE}/bulk-import`)
        .set(adminAuth)
        .attach('file', Buffer.from(csv), 'employees.csv')
        .expect(201);
      expect(res.body).toMatchObject({
        dryRun: false,
        importedRows: 2,
        failedRows: 4,
      });

      const created = await prisma.employee.findMany({
        where: { enrollId: { in: [a, b] } },
      });
      expect(created).toHaveLength(2);
      expect(created.every((e) => e.mustChangePassword)).toBe(true);
      await login(app, a, DEFAULT_PASSWORD);

      // Existing employee untouched.
      const still = await prisma.employee.findUniqueOrThrow({
        where: { id: existing.id },
      });
      expect(still.name).toBe(existing.name);

      const batchId = res.body.batchId as string;
      const detail = await http()
        .get(`${BASE}/imports/${batchId}`)
        .set(adminAuth)
        .expect(200);
      expect(detail.body).toMatchObject({
        totalRows: 6,
        successfulRows: 2,
        failedRows: 4,
      });
      expect(detail.body.errors).toHaveLength(4);

      const history = await http()
        .get(`${BASE}/imports`)
        .set(adminAuth)
        .expect(200);
      expect(history.body[0].id).toBe(batchId);

      const report = await http()
        .get(`${BASE}/imports/${batchId}/errors.csv`)
        .set(adminAuth)
        .expect(200);
      expect(report.headers['content-disposition']).toContain('attachment');
      expect(report.text.split('\n')[0]).toBe(
        'Row,Employee Name,Email,Enroll,Errors',
      );
      expect(report.text).toContain(`'=cmd()`); // formula neutralized

      const audit = await prisma.auditLog.findFirst({
        where: { action: 'BULK_IMPORT', entityId: batchId },
      });
      expect(audit).not.toBeNull();
    });

    it('imports an XLSX file', async () => {
      const c = uniq();
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Employees');
      ws.addRow(['Employee Name', 'Email', 'Enroll']);
      ws.addRow(['Excel Person', `${c}@neoscoder.com`, c]);
      const buffer = Buffer.from(await wb.xlsx.writeBuffer());
      const res = await http()
        .post(`${BASE}/bulk-import`)
        .set(adminAuth)
        .attach('file', buffer, 'employees.xlsx')
        .expect(201);
      expect(res.body.importedRows).toBe(1);
    });

    it('rejects invalid files', async () => {
      let res = await http()
        .post(`${BASE}/bulk-import`)
        .set(adminAuth)
        .attach('file', Buffer.from('hello'), 'employees.txt')
        .expect(400);
      expect(res.body.code).toBe('INVALID_IMPORT_FILE');

      res = await http()
        .post(`${BASE}/bulk-import`)
        .set(adminAuth)
        .attach(
          'file',
          Buffer.from('Name,Mail,Id\nA,a@x.com,1'),
          'employees.csv',
        )
        .expect(400);
      expect(res.body.code).toBe('INVALID_IMPORT_FILE');

      await http()
        .post(`${BASE}/bulk-import`)
        .set(adminAuth)
        .attach('file', Buffer.alloc(1024 * 1024 + 10, 'a'), 'big.csv')
        .expect(413);

      res = await http().post(`${BASE}/bulk-import`).set(adminAuth).expect(400);
      expect(res.body.code).toBe('INVALID_IMPORT_FILE');
    });
  });
});
