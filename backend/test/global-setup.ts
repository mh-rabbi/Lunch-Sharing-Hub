// Must be the first import: @prisma/client auto-loads .env (dev DB) on import otherwise.
import { loadTestEnv } from './load-test-env';
import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import { join } from 'path';

/** Runs once before all e2e suites: migrate the test DB and wipe data. */
export default async function globalSetup() {
  loadTestEnv();
  execSync('npx prisma migrate deploy', {
    cwd: join(__dirname, '..'),
    env: process.env,
    stdio: 'ignore',
  });

  const prisma = new PrismaClient();
  await prisma.$executeRawUnsafe(
    'TRUNCATE audit_logs, import_batches, meal_bookings, meal_shares, employees, system_settings CASCADE',
  );
  await prisma.systemSetting.createMany({
    data: [
      { settingKey: 'meal_listing_deadline', settingValue: '13:45' },
      { settingKey: 'booking_cancellation_deadline', settingValue: '12:00' },
      { settingKey: 'timezone', settingValue: 'Asia/Dhaka' },
      { settingKey: 'dashboard_polling_interval', settingValue: '5000' },
    ],
  });
  await prisma.$disconnect();
}
