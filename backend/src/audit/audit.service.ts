import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../common/dto/pagination.dto';
import { dhakaDayStart } from '../common/utils/time.util';
import { PERSON_SELECT } from '../meals/meal.mapper';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogListDto, AuditLogQueryDto } from './dto/audit.dto';

export const AUDIT_ACTIONS = [
  'EMPLOYEE_CREATED',
  'EMPLOYEE_UPDATED',
  'EMPLOYEE_STATUS_CHANGED',
  'BULK_IMPORT',
  'ADMIN_MEAL_LISTED',
  'ADMIN_BOOKING',
  'ADMIN_BOOKING_CANCELLED',
  'PASSWORD_CHANGED',
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

type Db = PrismaService | Prisma.TransactionClient;

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Records an audit event. Pass `tx` to write inside an existing transaction.
   * Never put passwords or tokens in `metadata`.
   */
  log(
    params: {
      actorId: string;
      action: AuditAction;
      entityType: string;
      entityId?: string;
      metadata?: Prisma.InputJsonValue;
    },
    tx: Db = this.prisma,
  ) {
    return tx.auditLog.create({ data: params });
  }

  /** Paginated audit trail, newest first. `from`/`to` are Dhaka calendar days (inclusive). */
  async list(q: AuditLogQueryDto): Promise<AuditLogListDto> {
    const where: Prisma.AuditLogWhereInput = {
      ...(q.action && { action: q.action }),
      ...(q.actorEnrollId && { actor: { enrollId: q.actorEnrollId } }),
      ...((q.from || q.to) && {
        createdAt: {
          ...(q.from && { gte: dhakaDayStart(q.from) }),
          ...(q.to && {
            lt: new Date(dhakaDayStart(q.to).getTime() + 24 * 3600 * 1000),
          }),
        },
      }),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        select: {
          id: true,
          action: true,
          entityType: true,
          entityId: true,
          metadata: true,
          createdAt: true,
          actor: { select: PERSON_SELECT },
        },
        orderBy: { createdAt: 'desc' },
        ...paginate(q),
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return {
      data: rows,
      total,
      page: q.page,
      limit: q.limit,
    };
  }
}
