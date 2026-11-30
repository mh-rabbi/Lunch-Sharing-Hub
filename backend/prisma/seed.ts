import { PrismaClient, Role } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const SETTINGS: Record<string, string> = {
  meal_listing_deadline: '13:45',
  booking_cancellation_deadline: '12:00',
  timezone: 'Asia/Dhaka',
  dashboard_polling_interval: '5000',
};

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing env var: ${key}`);
  return value;
}

async function main() {
  for (const [settingKey, settingValue] of Object.entries(SETTINGS)) {
    // Do not overwrite values that were changed after the first seed.
    await prisma.systemSetting.upsert({
      where: { settingKey },
      update: {},
      create: { settingKey, settingValue },
    });
  }

  const enrollId = requireEnv('SEED_ADMIN_ENROLL_ID');
  const email = requireEnv('SEED_ADMIN_EMAIL').trim().toLowerCase();
  const name = requireEnv('SEED_ADMIN_NAME');
  const password = requireEnv('SEED_ADMIN_PASSWORD');

  const existing = await prisma.employee.findFirst({
    where: { OR: [{ enrollId }, { email }] },
  });
  if (existing) {
    console.log(`Admin already exists (enroll ${existing.enrollId}); skipped.`);
  } else {
    await prisma.employee.create({
      data: {
        enrollId,
        email,
        name,
        role: Role.ADMIN,
        passwordHash: await argon2.hash(password),
        mustChangePassword: true,
      },
    });
    console.log(`Admin created (enroll ${enrollId}).`);
  }
  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
