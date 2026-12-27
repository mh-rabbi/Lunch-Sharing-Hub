import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  validateSync,
} from 'class-validator';

class EnvironmentVariables {
  @IsOptional()
  @IsIn(['development', 'production', 'test'])
  NODE_ENV: string = 'development';

  @IsOptional()
  @IsInt()
  PORT: number = 3000;

  @IsOptional()
  @IsString()
  CORS_ORIGIN?: string;

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  DATABASE_URL_UNPOOLED!: string;

  @IsString()
  @MinLength(32)
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @MinLength(32)
  JWT_REFRESH_SECRET!: string;

  @IsString()
  JWT_ACCESS_TTL: string = '15m';

  @IsString()
  JWT_REFRESH_TTL: string = '7d';

  @IsString()
  @IsNotEmpty()
  DEFAULT_EMPLOYEE_PASSWORD!: string;

  @IsString()
  @IsNotEmpty()
  COUNTER_ACCESS_KEY!: string;

  /** Serve Swagger UI at /api/docs ("true"/"false"). */
  @IsOptional()
  @IsIn(['true', 'false'])
  SWAGGER_ENABLED: string = 'true';
}

/** Extra rules that only apply to production deployments. */
function productionErrors(env: EnvironmentVariables): string[] {
  if (env.NODE_ENV !== 'production') return [];
  const errors: string[] = [];
  if (!env.CORS_ORIGIN) errors.push('CORS_ORIGIN: required in production');
  if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
    errors.push('JWT_REFRESH_SECRET: must differ from JWT_ACCESS_SECRET');
  }
  for (const key of [
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'COUNTER_ACCESS_KEY',
  ] as const) {
    if (env[key].startsWith('change-me')) {
      errors.push(`${key}: placeholder value from .env.example is not allowed`);
    }
  }
  return errors;
}

export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const details = validateSync(validated, { skipMissingProperties: false }).map(
    (e) => `${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`,
  );
  if (!details.length) details.push(...productionErrors(validated));
  if (details.length) {
    throw new Error(
      `Invalid environment configuration:\n${details.join('\n')}`,
    );
  }
  return validated;
}
