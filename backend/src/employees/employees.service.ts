import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { paginate } from '../common/dto/pagination.dto';
import { AuthUser } from '../common/types/auth-user';
import { hashPassword } from '../common/utils/password.util';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateEmployeeDto,
  EmployeeDto,
  EmployeeListDto,
  ListEmployeesQueryDto,
  UpdateEmployeeDto,
} from './dto/employee.dto';
import { EMPLOYEE_SELECT } from './employee.rules';

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  async list(q: ListEmployeesQueryDto): Promise<EmployeeListDto> {
    const where: Prisma.EmployeeWhereInput = {
      ...(q.isActive !== undefined && { isActive: q.isActive }),
      ...(q.search && {
        OR: [
          { enrollId: { contains: q.search, mode: 'insensitive' } },
          { name: { contains: q.search, mode: 'insensitive' } },
          { email: { contains: q.search, mode: 'insensitive' } },
        ],
      }),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.employee.findMany({
        where,
        select: EMPLOYEE_SELECT,
        orderBy: { enrollId: 'asc' },
        ...paginate(q),
      }),
      this.prisma.employee.count({ where }),
    ]);
    return { data, total, page: q.page, limit: q.limit };
  }

  async create(admin: AuthUser, dto: CreateEmployeeDto): Promise<EmployeeDto> {
    await this.assertUnique(dto);
    const passwordHash = await hashPassword(
      this.config.getOrThrow<string>('DEFAULT_EMPLOYEE_PASSWORD'),
    );
    return this.prisma.$transaction(async (tx) => {
      const employee = await tx.employee.create({
        data: { ...dto, passwordHash, mustChangePassword: true },
        select: EMPLOYEE_SELECT,
      });
      await this.audit.log(
        {
          actorId: admin.id,
          action: 'EMPLOYEE_CREATED',
          entityType: 'employee',
          entityId: employee.id,
          metadata: { enrollId: employee.enrollId, email: employee.email },
        },
        tx,
      );
      return employee;
    });
  }

  async update(
    admin: AuthUser,
    id: string,
    dto: UpdateEmployeeDto,
  ): Promise<EmployeeDto> {
    const before = await this.findOrThrow(id);
    await this.assertUnique(dto, id);
    return this.prisma.$transaction(async (tx) => {
      const employee = await tx.employee.update({
        where: { id },
        data: dto,
        select: EMPLOYEE_SELECT,
      });
      await this.audit.log(
        {
          actorId: admin.id,
          action: 'EMPLOYEE_UPDATED',
          entityType: 'employee',
          entityId: id,
          metadata: {
            before: {
              name: before.name,
              email: before.email,
              enrollId: before.enrollId,
            },
            changes: { ...dto },
          },
        },
        tx,
      );
      return employee;
    });
  }

  async setStatus(
    admin: AuthUser,
    id: string,
    isActive: boolean,
  ): Promise<EmployeeDto> {
    if (id === admin.id && !isActive) {
      throw new BadRequestException({
        code: 'CANNOT_DEACTIVATE_SELF',
        message: 'You cannot deactivate your own account.',
      });
    }
    await this.findOrThrow(id);
    return this.prisma.$transaction(async (tx) => {
      const employee = await tx.employee.update({
        where: { id },
        data: {
          isActive,
          // Deactivation ends all sessions immediately.
          ...(!isActive && { tokenVersion: { increment: 1 } }),
        },
        select: EMPLOYEE_SELECT,
      });
      await this.audit.log(
        {
          actorId: admin.id,
          action: 'EMPLOYEE_STATUS_CHANGED',
          entityType: 'employee',
          entityId: id,
          metadata: { isActive },
        },
        tx,
      );
      return employee;
    });
  }

  private async findOrThrow(id: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id } });
    if (!employee) {
      throw new NotFoundException({
        code: 'EMPLOYEE_NOT_FOUND',
        message: 'Employee not found.',
      });
    }
    return employee;
  }

  /** Gives specific 409 codes; DB unique constraints remain the final guard. */
  private async assertUnique(
    dto: { enrollId?: string; email?: string },
    excludeId?: string,
  ) {
    const or: Prisma.EmployeeWhereInput[] = [];
    if (dto.enrollId) or.push({ enrollId: dto.enrollId });
    if (dto.email) or.push({ email: dto.email });
    if (!or.length) return;

    const clash = await this.prisma.employee.findFirst({
      where: { OR: or, ...(excludeId && { id: { not: excludeId } }) },
      select: { enrollId: true, email: true },
    });
    if (!clash) return;
    if (dto.enrollId && clash.enrollId === dto.enrollId) {
      throw new ConflictException({
        code: 'DUPLICATE_ENROLL_ID',
        message: `Enroll ID ${dto.enrollId} is already registered.`,
      });
    }
    throw new ConflictException({
      code: 'DUPLICATE_EMAIL',
      message: `Email ${dto.email} is already registered.`,
    });
  }
}
