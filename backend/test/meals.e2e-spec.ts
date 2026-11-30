import { INestApplication } from '@nestjs/common';
import { Role } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { setNowForTesting, toDbDate } from '../src/common/utils/time.util';
import { PrismaService } from '../src/prisma/prisma.service';
import { createEmployee, createTestApp, login } from './helpers';

/** Freeze business time to a Dhaka-local date/time. */
const at = (date: string, time: string) =>
  setNowForTesting(`${date}T${time}+06:00`);

describe('Meal sharing (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let adminAuth: { Authorization: string };
  const http = () => request(app.getHttpServer());

  /** Creates an employee and returns its record + auth header. */
  const employee = async () => {
    const emp = await createEmployee(prisma);
    const { accessToken } = await login(app, emp.enrollId);
    return { emp, auth: { Authorization: `Bearer ${accessToken}` } };
  };

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    const admin = await createEmployee(prisma, { role: Role.ADMIN });
    adminAuth = {
      Authorization: `Bearer ${(await login(app, admin.enrollId)).accessToken}`,
    };
  });

  afterAll(async () => {
    setNowForTesting(null);
    await app.close();
  });

  describe('employee shares own meal', () => {
    it('creates a listing for today with owner = creator', async () => {
      at('2030-01-10', '10:00:00');
      const { emp, auth } = await employee();
      const res = await http()
        .post('/api/v1/meals/share')
        .set(auth)
        .send({ mealDate: '2030-05-05' }) // client date is ignored
        .expect(201);
      expect(res.body).toMatchObject({
        mealDate: '2030-01-10',
        status: 'AVAILABLE',
        owner: { enrollId: emp.enrollId, name: emp.name },
        createdBy: { enrollId: emp.enrollId },
        booking: null,
      });
    });

    it('allows only one listing per day, but again the next day', async () => {
      at('2030-01-11', '09:00:00');
      const { auth } = await employee();
      await http().post('/api/v1/meals/share').set(auth).expect(201);
      const res = await http()
        .post('/api/v1/meals/share')
        .set(auth)
        .expect(409);
      expect(res.body.code).toBe('ALREADY_SHARED_TODAY');

      at('2030-01-12', '09:00:00');
      await http().post('/api/v1/meals/share').set(auth).expect(201);
    });

    it('enforces the 13:45 deadline (13:44:59 ok, 13:45:00 rejected)', async () => {
      const a = await employee();
      const b = await employee();
      at('2030-01-13', '13:44:59');
      await http().post('/api/v1/meals/share').set(a.auth).expect(201);
      at('2030-01-13', '13:45:00');
      const res = await http()
        .post('/api/v1/meals/share')
        .set(b.auth)
        .expect(400);
      expect(res.body.code).toBe('LISTING_CLOSED');
    });
  });

  describe('admin lists on behalf of an employee', () => {
    it('keeps the employee as owner, records admin as creator, and audits', async () => {
      at('2030-01-14', '11:00:00');
      const { emp } = await employee();
      const res = await http()
        .post('/api/v1/admin/meals/share')
        .set(adminAuth)
        .send({ ownerId: emp.id })
        .expect(201);
      expect(res.body.owner.enrollId).toBe(emp.enrollId);
      expect(res.body.createdBy.enrollId).not.toBe(emp.enrollId);

      const row = await prisma.mealShare.findUniqueOrThrow({
        where: { id: res.body.id },
      });
      expect(row.ownerId).toBe(emp.id);
      expect(row.createdBy).not.toBe(emp.id);

      const audit = await prisma.auditLog.findFirst({
        where: { action: 'ADMIN_MEAL_LISTED', entityId: res.body.id },
      });
      expect(audit).not.toBeNull();

      // Employee's own attempt now conflicts (same owner + date).
      const own = await login(app, emp.enrollId);
      await http()
        .post('/api/v1/meals/share')
        .set('Authorization', `Bearer ${own.accessToken}`)
        .expect(409);
    });

    it('rejects unknown / inactive owners, deadline, and non-admins', async () => {
      at('2030-01-15', '11:00:00');
      const inactive = await createEmployee(prisma, { isActive: false });
      let res = await http()
        .post('/api/v1/admin/meals/share')
        .set(adminAuth)
        .send({ ownerId: inactive.id })
        .expect(400);
      expect(res.body.code).toBe('EMPLOYEE_INACTIVE');

      res = await http()
        .post('/api/v1/admin/meals/share')
        .set(adminAuth)
        .send({ ownerId: '00000000-0000-0000-0000-000000000000' })
        .expect(404);
      expect(res.body.code).toBe('EMPLOYEE_NOT_FOUND');

      await http()
        .post('/api/v1/admin/meals/share')
        .set(adminAuth)
        .send({ ownerId: 'not-a-uuid' })
        .expect(400);

      const { emp, auth } = await employee();
      await http()
        .post('/api/v1/admin/meals/share')
        .set(auth)
        .send({ ownerId: emp.id })
        .expect(403);

      at('2030-01-15', '14:00:00');
      res = await http()
        .post('/api/v1/admin/meals/share')
        .set(adminAuth)
        .send({ ownerId: emp.id })
        .expect(400);
      expect(res.body.code).toBe('LISTING_CLOSED');
    });
  });

  describe('reading meals', () => {
    it("today's list shows counts, owner + booker, available first, no sensitive data", async () => {
      at('2030-01-16', '10:00:00');
      const a = await employee();
      const b = await employee();
      const booker = await employee();
      const mealA = (
        await http().post('/api/v1/meals/share').set(a.auth).expect(201)
      ).body;
      await http().post('/api/v1/meals/share').set(b.auth).expect(201);

      // Simulate a booking on meal A (booking API arrives in Phase 5).
      await prisma.$transaction([
        prisma.mealBooking.create({
          data: {
            mealShareId: mealA.id,
            bookedBy: booker.emp.id,
            mealDate: toDbDate('2030-01-16'),
          },
        }),
        prisma.mealShare.update({
          where: { id: mealA.id },
          data: { status: 'BOOKED' },
        }),
      ]);

      const res = await http()
        .get('/api/v1/meals/today')
        .set(a.auth)
        .expect(200);
      expect(res.body).toMatchObject({
        date: '2030-01-16',
        listingDeadline: '13:45',
        cancellationDeadline: '12:00',
        listingOpen: true,
        cancellationOpen: true,
        counts: { shared: 2, available: 1, booked: 1 },
      });
      expect(res.body.meals.map((m: { status: string }) => m.status)).toEqual([
        'AVAILABLE',
        'BOOKED',
      ]);
      expect(res.body.meals[1].booking.bookedBy).toEqual({
        enrollId: booker.emp.enrollId,
        name: booker.emp.name,
      });
      const json = JSON.stringify(res.body);
      expect(json).not.toContain('@'); // no emails
      expect(json).not.toContain('password');
    });

    it('reports closed windows after deadlines', async () => {
      at('2030-01-17', '12:30:00');
      const { auth } = await employee();
      const res = await http().get('/api/v1/meals/today').set(auth).expect(200);
      expect(res.body).toMatchObject({
        listingOpen: true,
        cancellationOpen: false,
      });
    });

    it('my-shares returns only my meals; history filters by date range', async () => {
      const me = await employee();
      const other = await employee();
      at('2030-02-01', '10:00:00');
      await http().post('/api/v1/meals/share').set(me.auth).expect(201);
      await http().post('/api/v1/meals/share').set(other.auth).expect(201);
      at('2030-02-02', '10:00:00');
      await http().post('/api/v1/meals/share').set(me.auth).expect(201);

      const mine = await http()
        .get('/api/v1/meals/my-shares')
        .set(me.auth)
        .expect(200);
      expect(mine.body.total).toBe(2);
      expect(
        mine.body.data.map((m: { mealDate: string }) => m.mealDate),
      ).toEqual(['2030-02-02', '2030-02-01']);

      const hist = await http()
        .get('/api/v1/meals/history')
        .query({ from: '2030-02-01', to: '2030-02-01' })
        .set(me.auth)
        .expect(200);
      expect(hist.body.total).toBe(2);

      await http()
        .get('/api/v1/meals/history')
        .query({ from: '01-02-2030' })
        .set(me.auth)
        .expect(400);
    });

    it('meal detail includes booking history; 404 / 400 for bad ids', async () => {
      at('2030-02-03', '10:00:00');
      const { auth } = await employee();
      const meal = (
        await http().post('/api/v1/meals/share').set(auth).expect(201)
      ).body;
      const res = await http()
        .get(`/api/v1/meals/${meal.id}`)
        .set(auth)
        .expect(200);
      expect(res.body).toMatchObject({ id: meal.id, bookings: [] });

      const nf = await http()
        .get('/api/v1/meals/00000000-0000-0000-0000-000000000000')
        .set(auth)
        .expect(404);
      expect(nf.body.code).toBe('MEAL_NOT_FOUND');
      await http().get('/api/v1/meals/abc').set(auth).expect(400);
    });
  });
});
