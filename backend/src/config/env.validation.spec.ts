import 'reflect-metadata';
import { validateEnv } from './env.validation';

const base = {
  DATABASE_URL: 'postgresql://x',
  DATABASE_URL_UNPOOLED: 'postgresql://x',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  DEFAULT_EMPLOYEE_PASSWORD: 'Lsh@1234',
  COUNTER_ACCESS_KEY: 'counter',
};

describe('validateEnv', () => {
  it('accepts a valid development config with defaults', () => {
    const env = validateEnv(base);
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      SWAGGER_ENABLED: 'true',
    });
  });

  it('rejects short JWT secrets', () => {
    expect(() => validateEnv({ ...base, JWT_ACCESS_SECRET: 'short' })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
  });

  it('enforces production-only rules', () => {
    const prod = { ...base, NODE_ENV: 'production' };
    expect(() => validateEnv(prod)).toThrow(/CORS_ORIGIN/);
    expect(() =>
      validateEnv({
        ...prod,
        CORS_ORIGIN: 'https://x',
        JWT_REFRESH_SECRET: base.JWT_ACCESS_SECRET,
      }),
    ).toThrow(/must differ/);
    expect(() =>
      validateEnv({
        ...prod,
        CORS_ORIGIN: 'https://x',
        COUNTER_ACCESS_KEY: 'change-me-counter-key',
      }),
    ).toThrow(/placeholder/);
    expect(validateEnv({ ...prod, CORS_ORIGIN: 'https://x' }).NODE_ENV).toBe(
      'production',
    );
  });
});
