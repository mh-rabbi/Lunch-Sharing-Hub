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

describe('Booking engine (e2e)', () => {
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
  const book = (auth: Auth, mealShareId: string) =>
    http().post('/api/v1/bookings').set(auth).send({ mealShareId });
  const cancel = (auth: Auth, id: string) =>
    http().post(`/api/v1/bookings/${id}/cancel`).set(auth);
  const mealStatus = async (id: string) =>
    (await prisma.mealShare.findUniqueOrThrow({ where: { id } })).status;

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    adminAuth = (await user(Role.ADMIN)).auth;
  });

  afterAll(async () => {
    setNowForTesting(null);
    await app.close();
  });

  describe('booking', () => {
    it('books an available meal; owner and booker both shown', async () => {
      at('2031-03-01', '10:00:00');
      const owner = await user();
      const booker = await user();
      const meal = await share(owner.auth);

      const res = await book(booker.auth, meal.id).expect(201);
      expect(res.body).toMatchObject({
        status: 'CONFIRMED',
        mealDate: '2031-03-01',
        bookedBy: { enrollId: booker.emp.enrollId },
        meal: {
          id: meal.id,
          status: 'BOOKED',
          owner: { enrollId: owner.emp.enrollId },
        },
        cancellable: true,
        cancelledByAdmin: false,
      });

      const today = await http()
        .get('/api/v1/meals/today')
        .set(booker.auth)
        .expect(200);
      expect(today.body.counts).toEqual({ shared: 1, available: 0, booked: 1 });
      expect(today.body.meals[0].booking.bookedBy.enrollId).toBe(
        booker.emp.enrollId,
      );
    });

    it('rejects booking own meal', async () => {
      at('2031-03-02', '10:00:00');
      const owner = await user();
      const meal = await share(owner.auth);
      const res = await book(owner.auth, meal.id).expect(400);
      expect(res.body.code).toBe('CANNOT_BOOK_OWN_MEAL');
    });

    it('rejects an already-booked meal (409) and a second booking the same day (409)', async () => {
      at('2031-03-03', '10:00:00');
      const [o1, o2, b1, b2] = [
        await user(),
        await user(),
        await user(),
        await user(),
      ];
      const m1 = await share(o1.auth);
      const m2 = await share(o2.auth);

      await book(b1.auth, m1.id).expect(201);
      let res = await book(b2.auth, m1.id).expect(409);
      expect(res.body.code).toBe('MEAL_NOT_AVAILABLE');

      res = await book(b1.auth, m2.id).expect(409);
      expect(res.body.code).toBe('ALREADY_BOOKED_TODAY');
    });

    it('enforces the 13:45 booking deadline and today-only', async () => {
      at('2031-03-04', '10:00:00');
      const owner = await user();
      const booker = await user();
      const meal = await share(owner.auth);

      at('2031-03-04', '13:45:00');
      let res = await book(booker.auth, meal.id).expect(400);
      expect(res.body.code).toBe('BOOKING_CLOSED');

      at('2031-03-05', '10:00:00'); // next day: yesterday's meal is not bookable
      res = await book(booker.auth, meal.id).expect(400);
      expect(res.body.code).toBe('MEAL_NOT_TODAY');
    });

    it('validates the meal id', async () => {
      at('2031-03-06', '10:00:00');
      const { auth } = await user();
      await book(auth, 'nope').expect(400);
      const res = await book(
        auth,
        '00000000-0000-0000-0000-000000000000',
      ).expect(404);
      expect(res.body.code).toBe('MEAL_NOT_FOUND');
    });
  });

  describe('concurrency', () => {
    it('many employees booking the same meal at once: exactly one wins', async () => {
      at('2031-04-01', '10:00:00');
      const owner = await user();
      const meal = await share(owner.auth);
      const bookers = await Promise.all(
        Array.from({ length: 8 }, () => user()),
      );

      const results = await Promise.all(
        bookers.map((b) => book(b.auth, meal.id)),
      );
      const statuses = results.map((r) => r.status).sort();
      expect(statuses.filter((s) => s === 201)).toHaveLength(1);
      expect(statuses.filter((s) => s === 409)).toHaveLength(7);
      expect(
        results
          .filter((r) => r.status === 409)
          .every((r) => r.body.code === 'MEAL_NOT_AVAILABLE'),
      ).toBe(true);

      const active = await prisma.mealBooking.count({
        where: { mealShareId: meal.id, status: 'CONFIRMED' },
      });
      expect(active).toBe(1);
      expect(await mealStatus(meal.id)).toBe('BOOKED');
    });

    it('one employee booking several meals at once: only one succeeds', async () => {
      at('2031-04-02', '10:00:00');
      const owners = await Promise.all(Array.from({ length: 4 }, () => user()));
      const meals = await Promise.all(owners.map((o) => share(o.auth)));
      const booker = await user();

      const results = await Promise.all(
        meals.map((m) => book(booker.auth, m.id)),
      );
      expect(results.filter((r) => r.status === 201)).toHaveLength(1);
      expect(
        results
          .filter((r) => r.status === 409)
          .every((r) => r.body.code === 'ALREADY_BOOKED_TODAY'),
      ).toBe(true);

      const active = await prisma.mealBooking.count({
        where: { bookedBy: booker.emp.id, status: 'CONFIRMED' },
      });
      expect(active).toBe(1);
      // Losing meals stay available.
      const statuses = await Promise.all(meals.map((m) => mealStatus(m.id)));
      expect(statuses.filter((s) => s === 'BOOKED')).toHaveLength(1);
      expect(statuses.filter((s) => s === 'AVAILABLE')).toHaveLength(3);
    });
  });

  describe('cancellation', () => {
    it('cancel before noon releases the meal; others (and the same user) can book again', async () => {
      at('2031-05-01', '09:00:00');
      const [o1, o2, b1, b2] = [
        await user(),
        await user(),
        await user(),
        await user(),
      ];
      const m1 = await share(o1.auth);
      const m2 = await share(o2.auth);
      const booking = (await book(b1.auth, m1.id).expect(201)).body;

      at('2031-05-01', '11:59:59');
      const res = await cancel(b1.auth, booking.id).expect(200);
      expect(res.body).toMatchObject({
        status: 'CANCELLED',
        cancellable: false,
        cancelledByAdmin: false,
      });
      expect(res.body.cancelledAt).not.toBeNull();
      expect(await mealStatus(m1.id)).toBe('AVAILABLE');

      // Ownership unchanged, history retained.
      const meal = await prisma.mealShare.findUniqueOrThrow({
        where: { id: m1.id },
      });
      expect(meal.ownerId).toBe(o1.emp.id);
      expect(
        await prisma.mealBooking.count({ where: { id: booking.id } }),
      ).toBe(1);

      await book(b2.auth, m1.id).expect(201); // released meal rebooked
      await book(b1.auth, m2.id).expect(201); // canceller books another
    });

    it('rejects cancel at or after 12:00:00', async () => {
      at('2031-05-02', '09:00:00');
      const owner = await user();
      const booker = await user();
      const meal = await share(owner.auth);
      const booking = (await book(booker.auth, meal.id).expect(201)).body;

      at('2031-05-02', '12:00:00');
      const res = await cancel(booker.auth, booking.id).expect(400);
      expect(res.body.code).toBe('CANCELLATION_CLOSED');
      expect(await mealStatus(meal.id)).toBe('BOOKED');
    });

    it('a meal listed and booked after noon is bookable but not cancellable', async () => {
      at('2031-05-03', '12:30:00');
      const owner = await user();
      const booker = await user();
      const meal = await share(owner.auth);

      at('2031-05-03', '13:00:00');
      const booking = (await book(booker.auth, meal.id).expect(201)).body;
      expect(booking.cancellable).toBe(false);
      await cancel(booker.auth, booking.id).expect(400);
    });

    it("cannot cancel someone else's booking or cancel twice", async () => {
      at('2031-05-04', '09:00:00');
      const owner = await user();
      const booker = await user();
      const stranger = await user();
      const meal = await share(owner.auth);
      const booking = (await book(booker.auth, meal.id).expect(201)).body;

      let res = await cancel(stranger.auth, booking.id).expect(403);
      expect(res.body.code).toBe('NOT_YOUR_BOOKING');
      res = await cancel(owner.auth, booking.id).expect(403); // owner can't either

      await cancel(booker.auth, booking.id).expect(200);
      res = await cancel(booker.auth, booking.id).expect(400);
      expect(res.body.code).toBe('BOOKING_NOT_ACTIVE');

      res = await cancel(
        booker.auth,
        '00000000-0000-0000-0000-000000000000',
      ).expect(404);
      expect(res.body.code).toBe('BOOKING_NOT_FOUND');
    });
  });

  describe('admin', () => {
    it('admin books under the same rules, and the booking is audited', async () => {
      at('2031-06-01', '10:00:00');
      const admin = await user(Role.ADMIN);
      const [o1, o2] = [await user(), await user()];
      const m1 = await share(o1.auth);
      const m2 = await share(o2.auth);

      const res = await book(admin.auth, m1.id).expect(201);
      const audit = await prisma.auditLog.findFirst({
        where: { action: 'ADMIN_BOOKING', entityId: res.body.id },
      });
      expect(audit).not.toBeNull();

      const second = await book(admin.auth, m2.id).expect(409);
      expect(second.body.code).toBe('ALREADY_BOOKED_TODAY');
    });

    it('admin can cancel after noon with a reason; employee cannot use the admin route', async () => {
      at('2031-06-02', '10:00:00');
      const owner = await user();
      const booker = await user();
      const meal = await share(owner.auth);
      const booking = (await book(booker.auth, meal.id).expect(201)).body;

      at('2031-06-02', '13:00:00');
      const url = `/api/v1/admin/bookings/${booking.id}/cancel`;
      await http()
        .post(url)
        .set(booker.auth)
        .send({ reason: 'mine' })
        .expect(403);
      await http().post(url).set(adminAuth).send({}).expect(400);

      const res = await http()
        .post(url)
        .set(adminAuth)
        .send({ reason: 'Booker left early' })
        .expect(200);
      expect(res.body).toMatchObject({
        status: 'CANCELLED',
        cancelledByAdmin: true,
        cancelReason: 'Booker left early',
      });
      expect(await mealStatus(meal.id)).toBe('AVAILABLE');

      const audit = await prisma.auditLog.findFirst({
        where: { action: 'ADMIN_BOOKING_CANCELLED', entityId: booking.id },
      });
      expect(audit?.metadata).toMatchObject({ reason: 'Booker left early' });

      await http()
        .post(url)
        .set(adminAuth)
        .send({ reason: 'again' })
        .expect(400);
    });

    it("admin cannot cancel a past day's booking", async () => {
      at('2031-06-03', '10:00:00');
      const owner = await user();
      const booker = await user();
      const meal = await share(owner.auth);
      const booking = (await book(booker.auth, meal.id).expect(201)).body;

      at('2031-06-04', '10:00:00');
      const res = await http()
        .post(`/api/v1/admin/bookings/${booking.id}/cancel`)
        .set(adminAuth)
        .send({ reason: 'Too late' })
        .expect(400);
      expect(res.body.code).toBe('BOOKING_NOT_TODAY');
      expect(await mealStatus(meal.id)).toBe('BOOKED');
    });
  });

  describe('listing bookings', () => {
    it('my bookings include cancelled ones; history filters by date and status', async () => {
      const [o1, o2] = [await user(), await user()];
      const me = await user();

      at('2031-07-01', '09:00:00');
      const m1 = await share(o1.auth);
      const b1 = (await book(me.auth, m1.id).expect(201)).body;
      await cancel(me.auth, b1.id).expect(200);

      at('2031-07-02', '09:00:00');
      const m2 = await share(o2.auth);
      await book(me.auth, m2.id).expect(201);

      const mine = await http()
        .get('/api/v1/bookings/my')
        .set(me.auth)
        .expect(200);
      expect(mine.body.total).toBe(2);
      expect(mine.body.data.map((b: { status: string }) => b.status)).toEqual([
        'CONFIRMED',
        'CANCELLED',
      ]);

      const hist = await http()
        .get('/api/v1/bookings/history')
        .query({ from: '2031-07-01', to: '2031-07-01', status: 'CANCELLED' })
        .set(me.auth)
        .expect(200);
      expect(hist.body.total).toBe(1);
      expect(hist.body.data[0].id).toBe(b1.id);
      expect(JSON.stringify(hist.body)).not.toContain('@');
    });
  });
});
