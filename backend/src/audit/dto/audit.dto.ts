import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { DateRangeQueryDto } from '../../common/dto/pagination.dto';
import { toTrimmedString } from '../../common/utils/transforms';
import { PersonDto } from '../../meals/dto/meal.dto';
import { AUDIT_ACTIONS } from '../audit.service';
import type { AuditAction } from '../audit.service';

export class AuditLogQueryDto extends DateRangeQueryDto {
  @IsOptional()
  @IsIn(AUDIT_ACTIONS)
  action?: AuditAction;

  /** Exact actor Enroll ID. */
  @IsOptional()
  @Transform(toTrimmedString)
  @IsString()
  @MaxLength(50)
  actorEnrollId?: string;
}

export class AuditLogDto {
  id!: string;
  action!: string;
  entityType!: string;
  entityId!: string | null;
  metadata!: unknown;
  createdAt!: Date;
  actor!: PersonDto;
}

export class AuditLogListDto {
  data!: AuditLogDto[];
  total!: number;
  page!: number;
  limit!: number;
}
