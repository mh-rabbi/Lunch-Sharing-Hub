import { INestApplication, ModuleMetadata } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Employee, Role } from '@prisma/client';
import { randomBytes, randomInt } from 'crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { hashPassword } from '../src/common/utils/password.util';
import { PrismaService } from '../src/prisma/prisma.service';

export const DEFAULT_PASSWORD = 'Lsh@1234';

export async function createTestApp(
  extra: Pick<ModuleMetadata, 'controllers'> = {},
  options: { throttle?: boolean } = {},
) {
  let builder = Test.createTestingModule({
    imports: [AppModule],
    controllers: extra.controllers ?? [],
  });
  if (!options.throttle) {
    builder = builder
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true });
  }
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

/**
 * Unique enroll-ID-safe value (≤ 20 chars). Random, so suites sharing one
 * worker process and one DB never collide.
 */
export function uniqueId(prefix = 'T'): string {
  return `${prefix}${randomBytes(6).toString('hex')}`;
}

/** Numeric-only unique ID (for "enrollId as number" cases). */
export function uniqueNumericId(): number {
  return 1_000_000_000 + randomInt(0, 999_999_999);
}

/** Creates an employee with a unique enroll ID. */
export async function createEmployee(
  prisma: PrismaService,
  data: Partial<Pick<Employee, 'role' | 'isActive' | 'mustChangePassword'>> & {
    password?: string;
  } = {},
) {
  const enrollId = uniqueId();
  return prisma.employee.create({
    data: {
      enrollId,
      name: `Test User ${enrollId}`,
      email: `${enrollId.toLowerCase()}@test.local`,
      passwordHash: await hashPassword(data.password ?? DEFAULT_PASSWORD),
      role: data.role ?? Role.EMPLOYEE,
      isActive: data.isActive ?? true,
      mustChangePassword: data.mustChangePassword ?? false,
    },
  });
}

export async function login(
  app: INestApplication<App>,
  enrollId: string,
  password = DEFAULT_PASSWORD,
) {
  const res = await request(app.getHttpServer())
    .post('/api/v1/auth/login')
    .send({ enrollId, password })
    .expect(200);
  return res.body as {
    accessToken: string;
    refreshToken: string;
    user: { id: string; mustChangePassword: boolean };
  };
}
