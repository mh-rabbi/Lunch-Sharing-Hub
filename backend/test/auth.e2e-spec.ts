import { Controller, Get, INestApplication } from '@nestjs/common';
import { Role } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { Roles } from '../src/common/decorators/auth.decorators';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  createEmployee,
  createTestApp,
  DEFAULT_PASSWORD,
  login,
} from './helpers';

/** Test-only routes to exercise the global guards. */
@Controller('probe')
class ProbeController {
  @Get()
  any() {
    return { ok: true };
  }

  @Roles(Role.ADMIN)
  @Get('admin')
  admin() {
    return { ok: true };
  }
}

const NEW_PASSWORD = 'NewPass@5678';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp({ controllers: [ProbeController] }));
  });

  afterAll(async () => {
    await app.close();
  });

  describe('login', () => {
    it('succeeds with default password and flags mustChangePassword', async () => {
      const emp = await createEmployee(prisma, { mustChangePassword: true });
      const body = await login(app, emp.enrollId);
      expect(body.accessToken).toBeDefined();
      expect(body.refreshToken).toBeDefined();
      expect(body.user).toMatchObject({
        enrollId: emp.enrollId,
        mustChangePassword: true,
      });
      expect(body.user).not.toHaveProperty('passwordHash');
    });

    it('rejects wrong password and unknown enroll ID with the same error', async () => {
      const emp = await createEmployee(prisma);
      for (const enrollId of [emp.enrollId, 'does-not-exist']) {
        const res = await http()
          .post('/api/v1/auth/login')
          .send({ enrollId, password: 'Wrong@1234' })
          .expect(401);
        expect(res.body.code).toBe('INVALID_CREDENTIALS');
      }
    });

    it('rejects inactive accounts', async () => {
      const emp = await createEmployee(prisma, { isActive: false });
      const res = await http()
        .post('/api/v1/auth/login')
        .send({ enrollId: emp.enrollId, password: DEFAULT_PASSWORD })
        .expect(401);
      expect(res.body.code).toBe('ACCOUNT_INACTIVE');
    });

    it('validates the body', async () => {
      const res = await http().post('/api/v1/auth/login').send({}).expect(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('has no public signup endpoint', async () => {
      await http().post('/api/v1/auth/signup').send({}).expect(404);
      await http().post('/api/v1/auth/register').send({}).expect(404);
    });
  });

  describe('first-login password change gate', () => {
    it('blocks normal routes but allows /me until password is changed', async () => {
      const emp = await createEmployee(prisma, { mustChangePassword: true });
      const { accessToken } = await login(app, emp.enrollId);
      const auth = { Authorization: `Bearer ${accessToken}` };

      const blocked = await http().get('/api/v1/probe').set(auth).expect(403);
      expect(blocked.body.code).toBe('PASSWORD_CHANGE_REQUIRED');

      const me = await http().get('/api/v1/auth/me').set(auth).expect(200);
      expect(me.body).toMatchObject({
        mustChangePassword: true,
        pollingInterval: 5000,
      });
    });
  });

  describe('change password', () => {
    it('validates current password, confirmation, strength and reuse', async () => {
      const emp = await createEmployee(prisma, { mustChangePassword: true });
      const { accessToken } = await login(app, emp.enrollId);
      const send = (body: object) =>
        http()
          .patch('/api/v1/auth/change-password')
          .set('Authorization', `Bearer ${accessToken}`)
          .send(body);

      let res = await send({
        currentPassword: 'Wrong@1234',
        newPassword: NEW_PASSWORD,
        confirmPassword: NEW_PASSWORD,
      }).expect(400);
      expect(res.body.code).toBe('INVALID_CURRENT_PASSWORD');

      res = await send({
        currentPassword: DEFAULT_PASSWORD,
        newPassword: NEW_PASSWORD,
        confirmPassword: 'Other@5678',
      }).expect(400);
      expect(res.body.code).toBe('PASSWORD_MISMATCH');

      res = await send({
        currentPassword: DEFAULT_PASSWORD,
        newPassword: 'weak',
        confirmPassword: 'weak',
      }).expect(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');

      res = await send({
        currentPassword: DEFAULT_PASSWORD,
        newPassword: DEFAULT_PASSWORD,
        confirmPassword: DEFAULT_PASSWORD,
      }).expect(400);
      expect(res.body.code).toBe('PASSWORD_REUSE');
    });

    it('changes password, clears the flag, invalidates old sessions and audits', async () => {
      const emp = await createEmployee(prisma, { mustChangePassword: true });
      const old = await login(app, emp.enrollId);

      const res = await http()
        .patch('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${old.accessToken}`)
        .send({
          currentPassword: DEFAULT_PASSWORD,
          newPassword: NEW_PASSWORD,
          confirmPassword: NEW_PASSWORD,
        })
        .expect(200);
      expect(res.body.user.mustChangePassword).toBe(false);

      // Old access + refresh tokens are dead.
      await http()
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${old.accessToken}`)
        .expect(401);
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: old.refreshToken })
        .expect(401);

      // New token works on normal routes.
      await http()
        .get('/api/v1/probe')
        .set('Authorization', `Bearer ${res.body.accessToken}`)
        .expect(200);

      // Old password no longer works, new one does.
      await http()
        .post('/api/v1/auth/login')
        .send({ enrollId: emp.enrollId, password: DEFAULT_PASSWORD })
        .expect(401);
      await login(app, emp.enrollId, NEW_PASSWORD);

      const audit = await prisma.auditLog.findFirst({
        where: { actorId: emp.id, action: 'PASSWORD_CHANGED' },
      });
      expect(audit).not.toBeNull();
    });
  });

  describe('refresh & logout', () => {
    it('refreshes tokens, and logout ends all sessions', async () => {
      const emp = await createEmployee(prisma);
      const first = await login(app, emp.enrollId);

      const refreshed = await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: first.refreshToken })
        .expect(200);
      expect(refreshed.body.accessToken).toBeDefined();

      await http()
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${refreshed.body.accessToken}`)
        .expect(204);

      await http()
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${first.accessToken}`)
        .expect(401);
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: refreshed.body.refreshToken })
        .expect(401);
    });

    it('rejects an access token used as a refresh token', async () => {
      const emp = await createEmployee(prisma);
      const { accessToken } = await login(app, emp.enrollId);
      const res = await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: accessToken })
        .expect(401);
      expect(res.body.code).toBe('INVALID_REFRESH_TOKEN');
    });

    it('deactivated user loses access immediately', async () => {
      const emp = await createEmployee(prisma);
      const { accessToken } = await login(app, emp.enrollId);
      await prisma.employee.update({
        where: { id: emp.id },
        data: { isActive: false },
      });
      await http()
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(401);
    });
  });

  describe('role-based access', () => {
    it('requires a token on protected routes', async () => {
      await http().get('/api/v1/probe').expect(401);
      await http()
        .get('/api/v1/probe')
        .set('Authorization', 'Bearer garbage')
        .expect(401);
    });

    it('forbids employees from admin routes and allows admins', async () => {
      const emp = await createEmployee(prisma);
      const admin = await createEmployee(prisma, { role: Role.ADMIN });
      const empToken = (await login(app, emp.enrollId)).accessToken;
      const adminToken = (await login(app, admin.enrollId)).accessToken;

      const res = await http()
        .get('/api/v1/probe/admin')
        .set('Authorization', `Bearer ${empToken}`)
        .expect(403);
      expect(res.body.code).toBe('FORBIDDEN');
      await http()
        .get('/api/v1/probe/admin')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });
});

describe('Login rate limit (e2e)', () => {
  it('returns 429 after 5 login attempts per minute', async () => {
    const { app } = await createTestApp({}, { throttle: true });
    const http = () => request(app.getHttpServer());
    for (let i = 0; i < 5; i++) {
      await http()
        .post('/api/v1/auth/login')
        .send({ enrollId: 'x', password: 'y' })
        .expect(401);
    }
    const res = await http()
      .post('/api/v1/auth/login')
      .send({ enrollId: 'x', password: 'y' })
      .expect(429);
    expect(res.body.code).toBe('TOO_MANY_REQUESTS');
    await app.close();
  });
});
