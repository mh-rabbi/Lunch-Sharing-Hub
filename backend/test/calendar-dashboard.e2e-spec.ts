import { INestApplication } from '@nestjs/common';
import { Role } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { setNowForTesting } from '../src/common/utils/time.util';
import { PrismaService } from '../src/prisma/prisma.service';
import { createEmployee, createTestApp, login } from './helpers';

const at = (date: string, time: string) =>
  setNowForTesting(`${date}T${time}+06:00`);
type Auth = { Authorization: string };
const COUNTER_KEY = 'test-counter-key'; // from .env.test

describe('Calendar, dashboards & counter (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let adminAuth: Auth;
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

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    adminAuth = (await user(Role.ADMIN)).auth;
  });

  afterAll(async () => {
    setNowForTesting(null);
    await app.close();
  });

  describe('calendar', () => {
    let viewer: Auth;

    beforeAll(async () => {
      const [o1, o2, o3, o4, b1, b2] = await Promise.all(
        Array.from({ length: 6 }, () => user()),
      );
      viewer = b1.auth;

      // Jan 5: two shared, one booked.
      at('2032-01-05', '10:00:00');
      const m1 = await share(o1.auth);
      await share(o2.auth);
      await book(b1.auth, m1.id);

      // Jan 6: one shared, none booked.
      at('2032-01-06', '10:00:00');
      await share(o3.auth);

      // Jan 7: shared, booked then cancelled → orange only.
      at('2032-01-07', '10:00:00');
      const m4 = await share(o4.auth);
      const bk = await book(b2.auth, m4.id);
      await http()
        .post(`/api/v1/bookings/${bk.id}/cancel`)
        .set(b2.auth)
        .expect(200);

      at('2032-01-20', '10:00:00');
    });

    it('returns every day of the month with counts and indicator flags', async () => {
      const res = await http()
        .get('/api/v1/calendar')
        .query({ month: '2032-01' })
        .set(viewer)
        .expect(200);
      expect(res.body.month).toBe('2032-01');
      expect(res.body.days).toHaveLength(31);
      const day = (d: string) =>
        res.body.days.find((x: { date: string }) => x.date === d);

      expect(day('2032-01-05')).toEqual({
        date: '2032-01-05',
        shared: 2,
        booked: 1,
        available: 1,
        cancelled: 0,
        hasShared: true,
        hasBooked: true,
      });
      expect(day('2032-01-06')).toMatchObject({
        shared: 1,
        booked: 0,
        hasShared: true,
        hasBooked: false,
      });
      // Cancelled booking alone is NOT green.
      expect(day('2032-01-07')).toMatchObject({
        shared: 1,
        booked: 0,
        available: 1,
        cancelled: 1,
        hasShared: true,
        hasBooked: false,
      });
      expect(day('2032-01-08')).toMatchObject({
        shared: 0,
        hasShared: false,
        hasBooked: false,
      });
    });

    it('defaults to the current month and handles February / future months', async () => {
      const cur = await http().get('/api/v1/calendar').set(viewer).expect(200);
      expect(cur.body.month).toBe('2032-01');

      const feb = await http()
        .get('/api/v1/calendar')
        .query({ month: '2032-02' })
        .set(viewer)
        .expect(200);
      expect(feb.body.days).toHaveLength(29); // leap year
      expect(
        feb.body.days.every((d: { shared: number }) => d.shared === 0),
      ).toBe(true);

      await http()
        .get('/api/v1/calendar')
        .query({ month: '2032-13' })
        .set(viewer)
        .expect(400);
      await http()
        .get('/api/v1/calendar')
        .query({ month: '2032-1' })
        .set(viewer)
        .expect(400);
    });

    it('returns day details with meals, owners, bookers and cancelled bookings', async () => {
      const d5 = await http()
        .get('/api/v1/calendar/2032-01-05')
        .set(viewer)
        .expect(200);
      expect(d5.body.summary).toEqual({
        shared: 2,
        booked: 1,
        available: 1,
        cancelled: 0,
      });
      expect(d5.body.meals).toHaveLength(2);
      expect(
        d5.body.meals.find((m: { status: string }) => m.status === 'BOOKED')
          .booking.bookedBy,
      ).toBeDefined();

      const d7 = await http()
        .get('/api/v1/calendar/2032-01-07')
        .set(viewer)
        .expect(200);
      expect(d7.body.cancelledBookings).toHaveLength(1);
      expect(d7.body.cancelledBookings[0]).toMatchObject({
        status: 'CANCELLED',
        cancellable: false,
      });
      expect(JSON.stringify(d7.body)).not.toContain('@');

      const bad = await http()
        .get('/api/v1/calendar/2032-02-30')
        .set(viewer)
        .expect(400);
      expect(bad.body.code).toBe('INVALID_DATE');
      await http().get('/api/v1/calendar/abc').set(viewer).expect(400);
    });

    it('rejects impossible dates in history filters too', async () => {
      await http()
        .get('/api/v1/meals/history')
        .query({ from: '2032-02-30' })
        .set(viewer)
        .expect(400);
    });
  });

  describe('employee dashboard', () => {
    it("shows today's counts, my share (with booker), my booking and recent activity", async () => {
      at('2032-03-10', '09:00:00');
      const me = await user();
      const myBooker = await user();
      const other = await user();

      const myMeal = await share(me.auth);
      const otherMeal = await share(other.auth);
      await book(myBooker.auth, myMeal.id);
      await book(me.auth, otherMeal.id);

      const res = await http()
        .get('/api/v1/dashboard/me')
        .set(me.auth)
        .expect(200);
      expect(res.body).toMatchObject({
        date: '2032-03-10',
        user: { enrollId: me.emp.enrollId, name: me.emp.name },
        listingOpen: true,
        cancellationOpen: true,
        counts: { shared: 2, available: 0, booked: 2 },
        myShare: {
          id: myMeal.id,
          status: 'BOOKED',
          booking: { bookedBy: { enrollId: myBooker.emp.enrollId } },
        },
        myBooking: {
          status: 'CONFIRMED',
          cancellable: true,
          meal: { owner: { enrollId: other.emp.enrollId } },
        },
      });
      expect(
        res.body.recentActivity.map((a: { type: string }) => a.type).sort(),
      ).toEqual(['BOOKED', 'SHARED']);
    });

    it('shows nulls when I have no activity today', async () => {
      at('2032-03-11', '09:00:00');
      const me = await user();
      const res = await http()
        .get('/api/v1/dashboard/me')
        .set(me.auth)
        .expect(200);
      expect(res.body).toMatchObject({
        myShare: null,
        myBooking: null,
        recentActivity: [],
      });
    });
  });

  describe('admin dashboard', () => {
    it('returns employee totals and today summary; forbidden for employees', async () => {
      at('2032-03-12', '09:00:00');
      const owner = await user();
      const booker = await user();
      const m = await share(owner.auth);
      const b = await book(booker.auth, m.id);
      await http()
        .post(`/api/v1/bookings/${b.id}/cancel`)
        .set(booker.auth)
        .expect(200);
      await share(booker.auth);

      const res = await http()
        .get('/api/v1/admin/dashboard')
        .set(adminAuth)
        .expect(200);
      expect(res.body.date).toBe('2032-03-12');
      expect(res.body.today).toEqual({
        shared: 2,
        booked: 0,
        available: 2,
        cancelled: 1,
      });
      expect(res.body.employees.total).toBeGreaterThanOrEqual(
        res.body.employees.active,
      );
      expect(res.body.employees.active).toBeGreaterThan(0);

      await http().get('/api/v1/admin/dashboard').set(owner.auth).expect(403);
    });
  });

  describe('lunch counter', () => {
    it('requires the counter key (header or query), no JWT needed', async () => {
      at('2032-03-13', '09:00:00');
      const res = await http().get('/api/v1/counter/today').expect(401);
      expect(res.body.code).toBe('INVALID_COUNTER_KEY');
      await http()
        .get('/api/v1/counter/today')
        .set('x-counter-key', 'wrong')
        .expect(401);
      // A user JWT is not enough.
      await http().get('/api/v1/counter/today').set(adminAuth).expect(401);

      await http()
        .get('/api/v1/counter/today')
        .set('x-counter-key', COUNTER_KEY)
        .expect(200);
      await http()
        .get('/api/v1/counter/today')
        .query({ key: COUNTER_KEY })
        .expect(200);
    });

    it('shows owner + booker enroll IDs and names only, sorted by owner enroll ID', async () => {
      at('2032-03-14', '09:00:00');
      const [o1, o2, booker] = [await user(), await user(), await user()];
      const m1 = await share(o1.auth);
      await share(o2.auth);
      await book(booker.auth, m1.id);

      const res = await http()
        .get('/api/v1/counter/today')
        .set('x-counter-key', COUNTER_KEY)
        .expect(200);
      expect(res.body.date).toBe('2032-03-14');
      expect(res.body.counts).toEqual({ shared: 2, available: 1, booked: 1 });

      const booked = res.body.meals.find(
        (m: { status: string }) => m.status === 'BOOKED',
      );
      expect(booked).toEqual({
        ownerEnrollId: o1.emp.enrollId,
        ownerName: o1.emp.name,
        bookerEnrollId: booker.emp.enrollId,
        bookerName: booker.emp.name,
        status: 'BOOKED',
      });
      const available = res.body.meals.find(
        (m: { status: string }) => m.status === 'AVAILABLE',
      );
      expect(available).toMatchObject({
        bookerEnrollId: null,
        bookerName: null,
      });

      const ids = res.body.meals.map(
        (m: { ownerEnrollId: string }) => m.ownerEnrollId,
      );
      expect(ids).toEqual(
        [...ids].sort((a, b) =>
          a.localeCompare(b, undefined, { numeric: true }),
        ),
      );
      const json = JSON.stringify(res.body);
      expect(json).not.toContain('@');
      expect(json).not.toMatch(/"id"/); // no internal ids either
    });
  });
});
