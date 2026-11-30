import { INestApplication } from '@nestjs/common';
import { Role } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { setNowForTesting } from '../src/common/utils/time.util';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  createEmployee,
  createTestApp,
  DEFAULT_PASSWORD,
  login,
} from './helpers';

/** Cross-cutting security checks from SRS §14 / §19. */
describe('Security (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it("employee cannot change another employee's password", async () => {
    const me = await createEmployee(prisma);
    const other = await createEmployee(prisma);
    const { accessToken } = await login(app, me.enrollId);
    const auth = { Authorization: `Bearer ${accessToken}` };

    // change-password only acts on the caller; extra target fields are rejected.
    await http()
      .patch('/api/v1/auth/change-password')
      .set(auth)
      .send({
        currentPassword: DEFAULT_PASSWORD,
        newPassword: 'Other@9999',
        confirmPassword: 'Other@9999',
        employeeId: other.id,
      })
      .expect(400);
    // Admin employee routes are forbidden for employees.
    await http()
      .patch(`/api/v1/admin/employees/${other.id}`)
      .set(auth)
      .send({ password: 'Other@9999' })
      .expect(403);

    await login(app, other.enrollId, DEFAULT_PASSWORD); // unchanged
  });

  it('admin cannot set an employee password either', async () => {
    const admin = await createEmployee(prisma, { role: Role.ADMIN });
    const emp = await createEmployee(prisma);
    const { accessToken } = await login(app, admin.enrollId);
    await http()
      .patch(`/api/v1/admin/employees/${emp.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ passwordHash: 'x' })
      .expect(400);
  });

  it('never exposes password hashes or token versions', async () => {
    const admin = await createEmployee(prisma, { role: Role.ADMIN });
    const { accessToken, user } = await login(app, admin.enrollId);
    const auth = { Authorization: `Bearer ${accessToken}` };
    const bodies = [
      user,
      (await http().get('/api/v1/auth/me').set(auth).expect(200)).body,
      (await http().get('/api/v1/admin/employees').set(auth).expect(200)).body,
    ];
    for (const b of bodies) {
      const json = JSON.stringify(b);
      expect(json).not.toMatch(
        /passwordHash|password_hash|tokenVersion|\$argon2/,
      );
    }
  });

  it('sets security headers (helmet)', async () => {
    const res = await http().get('/api/v1/health').expect(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('test clock override is disabled in production', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(() => setNowForTesting('2030-01-01T00:00:00Z')).toThrow();
    } finally {
      process.env.NODE_ENV = prev;
    }
  });
});
