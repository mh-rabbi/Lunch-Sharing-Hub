import { config } from 'dotenv';
import { join } from 'path';

/** Loads .env.test (wins) then .env (fills gaps). dotenv never overrides existing vars. */
export function loadTestEnv() {
  config({ path: join(__dirname, '..', '.env.test'), quiet: true });
  config({ path: join(__dirname, '..', '.env'), quiet: true });
  if (!process.env.DATABASE_URL?.includes('_test')) {
    throw new Error(
      'Refusing to run e2e tests: DATABASE_URL is not a *_test database.',
    );
  }
}

loadTestEnv();
