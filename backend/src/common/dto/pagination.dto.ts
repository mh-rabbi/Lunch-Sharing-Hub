import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';
import { toDbDate } from '../utils/time.util';

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DATE_MESSAGE = 'must be a date in YYYY-MM-DD format';

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}

export class DateRangeQueryDto extends PaginationQueryDto {
  /** Inclusive start date. @example "2026-11-01" */
  @IsOptional()
  @Matches(DATE_REGEX, { message: `from ${DATE_MESSAGE}` })
  from?: string;

  /** Inclusive end date. @example "2026-11-30" */
  @IsOptional()
  @Matches(DATE_REGEX, { message: `to ${DATE_MESSAGE}` })
  to?: string;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export function paginate(q: PaginationQueryDto) {
  return { skip: (q.page - 1) * q.limit, take: q.limit };
}

/** Prisma filter for a `@db.Date` column from `from`/`to`, or undefined. */
export function dateRange(q: DateRangeQueryDto) {
  if (!q.from && !q.to) return undefined;
  return {
    ...(q.from && { gte: toDbDate(q.from) }),
    ...(q.to && { lte: toDbDate(q.to) }),
  };
}
