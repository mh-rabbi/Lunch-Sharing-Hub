import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type AuditAction =
  | 'EMPLOYEE_CREATED'
  | 'EMPLOYEE_UPDATED'
  | 'EMPLOYEE_STATUS_CHANGED'
  | 'BULK_IMPORT'
  | 'ADMIN_MEAL_LISTED'
  | 'ADMIN_BOOKING'
  | 'ADMIN_BOOKING_CANCELLED'
  | 'PASSWORD_CHANGED';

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
}
