import { INestApplication } from '@nestjs/common';
import { Role } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { setNowForTesting } from '../src/common/utils/time.util';
import { PrismaService } from '../src/prisma/prisma.service';
import { createEmployee, createTestApp, login, uniqueId } from './helpers';

const at = (date: string, time: string) =>
  setNowForTesting(`${date}T${time}+06:00`);
type Auth = { Authorization: string };

describe('Admin lists, reports, audit & settings (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: { emp: { id: string; enrollId: string }; auth: Auth };
  let empAuth: Auth;
  const http = () => request(app.getHttpServer());

  const user = async (role: Role = Role.EMPLOYEE) => {
    const emp = await createEmployee(prisma, { role });
    const { accessToken } = await login(app, emp.enrollId);
    return { emp, auth: { Authorization: `Bearer ${accessToken}` } };
  };
  const share = async (auth: Auth) =>
    (await http().post('/api/v1/meals/share').set(auth).expect(201)).body as {
      id: string;
    };
  const book = async (auth: Auth, mealShareId: string) =>
    (
      await http()
        .post('/api/v1/bookings')
        .set(auth)
        .send({ mealShareId })
        .expect(201)
    ).body as { id: string };

  // Fixture on 2033-01-10: A booked by B, C available (listed by admin), D's booking cancelled.
  let A: Awaited<ReturnType<typeof user>>;
  let B: Awaited<ReturnType<typeof user>>;
  let C: Awaited<ReturnType<typeof user>>;
  let D: Awaited<ReturnType<typeof user>>;

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    admin = await user(Role.ADMIN);
    empAuth = (await user()).auth;
    [A, B, C, D] = [await user(), await user(), await user(), await user()];

    at('2033-01-10', '09:00:00');
    const mA = await share(A.auth);
    await book(B.auth, mA.id);
    await http()
      .post('/api/v1/admin/meals/share')
      .set(admin.auth)
      .send({ ownerId: C.emp.id })
      .expect(201);
    const mD = await share(D.auth);
    const bk = await book(A.auth, mD.id);
    await http()
      .post(`/api/v1/bookings/${bk.id}/cancel`)
      .set(A.auth)
      .expect(200);
  });

  afterAll(async () => {
    setNowForTesting(null);
    await app.close();
  });

  describe('GET /admin/meals', () => {
    it('filters by date, status and owner enroll ID; forbidden for employees', async () => {
      const q = { from: '2033-01-10', to: '2033-01-10' };
      let res = await http()
        .get('/api/v1/admin/meals')
        .query(q)
        .set(admin.auth)
        .expect(200);
      expect(res.body.total).toBe(3);

      res = await http()
        .get('/api/v1/admin/meals')
        .query({ ...q, status: 'BOOKED' })
        .set(admin.auth)
        .expect(200);
      expect(res.body.total).toBe(1);
      expect(res.body.data[0].owner.enrollId).toBe(A.emp.enrollId);

      res = await http()
        .get('/api/v1/admin/meals')
        .query({ ownerEnrollId: C.emp.enrollId })
        .set(admin.auth)
        .expect(200);
      expect(res.body.total).toBe(1);
      expect(res.body.data[0].createdBy.enrollId).toBe(admin.emp.enrollId);

      await http().get('/api/v1/admin/meals').set(empAuth).expect(403);
    });
  });

  describe('GET /admin/bookings', () => {
    it('filters by booker / owner enroll ID and status', async () => {
      let res = await http()
        .get('/api/v1/admin/bookings')
        .query({ bookerEnrollId: A.emp.enrollId })
        .set(admin.auth)
        .expect(200);
      expect(res.body.total).toBe(1);
      expect(res.body.data[0]).toMatchObject({
        status: 'CANCELLED',
        meal: { owner: { enrollId: D.emp.enrollId } },
      });

      res = await http()
        .get('/api/v1/admin/bookings')
        .query({ ownerEnrollId: A.emp.enrollId, status: 'CONFIRMED' })
        .set(admin.auth)
        .expect(200);
      expect(res.body.total).toBe(1);
      expect(res.body.data[0].bookedBy.enrollId).toBe(B.emp.enrollId);

      await http().get('/api/v1/admin/bookings').set(empAuth).expect(403);
    });
  });

  describe('GET /admin/reports/daily', () => {
    it('returns JSON with summary, meal rows and cancelled bookings', async () => {
      const res = await http()
        .get('/api/v1/admin/reports/daily')
        .query({ date: '2033-01-10' })
        .set(admin.auth)
        .expect(200);
      expect(res.body.summary).toEqual({
        shared: 3,
        booked: 1,
        available: 2,
        cancelled: 1,
      });
      expect(res.body.meals).toHaveLength(3);

      const rowA = res.body.meals.find(
        (m: { ownerEnrollId: string }) => m.ownerEnrollId === A.emp.enrollId,
      );
      expect(rowA).toMatchObject({
        status: 'BOOKED',
        bookerEnrollId: B.emp.enrollId,
        listedByEnrollId: A.emp.enrollId,
      });
      const rowC = res.body.meals.find(
        (m: { ownerEnrollId: string }) => m.ownerEnrollId === C.emp.enrollId,
      );
      expect(rowC).toMatchObject({
        status: 'AVAILABLE',
        bookerEnrollId: null,
        listedByEnrollId: admin.emp.enrollId,
      });

      expect(res.body.cancelledBookings).toEqual([
        expect.objectContaining({
          ownerEnrollId: D.emp.enrollId,
          bookerEnrollId: A.emp.enrollId,
          cancelledByAdmin: false,
        }),
      ]);
      expect(JSON.stringify(res.body)).not.toContain('@');
    });

    it('downloads CSV and defaults to today', async () => {
      const res = await http()
        .get('/api/v1/admin/reports/daily')
        .query({ date: '2033-01-10', format: 'csv' })
        .set(admin.auth)
        .expect(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.headers['content-disposition']).toContain(
        'lunchshare-daily-2033-01-10.csv',
      );
      const lines = res.text.trim().split('\n');
      expect(lines[0]).toBe(
        'Date,Type,Owner Enroll ID,Owner Name,Status,Booker Enroll ID,Booker Name,Listed By,Listed At,Booked At,Cancelled At,Cancel Reason',
      );
      expect(lines).toHaveLength(1 + 3 + 1);
      expect(
        lines.filter((l) => l.includes(',CANCELLED_BOOKING,')),
      ).toHaveLength(1);
      expect(lines[1]).toMatch(/2033-01-10 \d{2}:\d{2}:\d{2}/); // Dhaka local time

      const today = await http()
        .get('/api/v1/admin/reports/daily')
        .set(admin.auth)
        .expect(200);
      expect(today.body.date).toBe('2033-01-10');
    });

    it('validates input and requires admin', async () => {
      await http()
        .get('/api/v1/admin/reports/daily')
        .query({ date: '2033-02-30' })
        .set(admin.auth)
        .expect(400);
      await http()
        .get('/api/v1/admin/reports/daily')
        .query({ format: 'pdf' })
        .set(admin.auth)
        .expect(400);
      await http().get('/api/v1/admin/reports/daily').set(empAuth).expect(403);
    });
  });

  describe('GET /admin/audit-logs', () => {
    it('lists events newest first with actor, filterable by action / actor / date', async () => {
      // Create an employee "today" (frozen clock doesn't affect DB createdAt; filter by actor instead).
      const enrollId = uniqueId('A');
      await http()
        .post('/api/v1/admin/employees')
        .set(admin.auth)
        .send({ name: 'Audited', email: `${enrollId}@neoscoder.com`, enrollId })
        .expect(201);

      const res = await http()
        .get('/api/v1/admin/audit-logs')
        .query({ actorEnrollId: admin.emp.enrollId })
        .set(admin.auth)
        .expect(200);
      const actions = res.body.data.map((l: { action: string }) => l.action);
      expect(actions[0]).toBe('EMPLOYEE_CREATED'); // newest first
      expect(actions).toContain('ADMIN_MEAL_LISTED');
      expect(res.body.data[0]).toMatchObject({
        actor: { enrollId: admin.emp.enrollId },
        entityType: 'employee',
        metadata: { enrollId },
      });
      expect(res.body.data[0]).not.toHaveProperty('actorId');

      const filtered = await http()
        .get('/api/v1/admin/audit-logs')
        .query({
          action: 'ADMIN_MEAL_LISTED',
          actorEnrollId: admin.emp.enrollId,
        })
        .set(admin.auth)
        .expect(200);
      expect(filtered.body.total).toBe(1);

      // Real-time created_at: today's Dhaka date includes it, a far-past range doesn't.
      setNowForTesting(null);
      const realToday = new Date(Date.now() + 6 * 3600 * 1000)
        .toISOString()
        .slice(0, 10);
      const inRange = await http()
        .get('/api/v1/admin/audit-logs')
        .query({
          actorEnrollId: admin.emp.enrollId,
          from: realToday,
          to: realToday,
        })
        .set(admin.auth)
        .expect(200);
      expect(inRange.body.total).toBe(res.body.total);
      const past = await http()
        .get('/api/v1/admin/audit-logs')
        .query({ actorEnrollId: admin.emp.enrollId, to: '2000-01-01' })
        .set(admin.auth)
        .expect(200);
      expect(past.body.total).toBe(0);

      await http()
        .get('/api/v1/admin/audit-logs')
        .query({ action: 'NOPE' })
        .set(admin.auth)
        .expect(400);
      await http().get('/api/v1/admin/audit-logs').set(empAuth).expect(403);
    });
  });

  describe('GET /settings', () => {
    it('is public and exposes only business settings', async () => {
      const res = await http().get('/api/v1/settings').expect(200);
      expect(res.body).toEqual({
        mealListingDeadline: '13:45',
        bookingCancellationDeadline: '12:00',
        timezone: 'Asia/Dhaka',
        dashboardPollingInterval: 5000,
      });
    });
  });
});
