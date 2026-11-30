import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/auth.decorators';
import { AuditService } from './audit.service';
import { AuditLogListDto, AuditLogQueryDto } from './dto/audit.dto';

@ApiTags('Admin · Audit Logs')
@Roles(Role.ADMIN)
@Controller('admin/audit-logs')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  /** Audit trail (newest first); filter by action, actor Enroll ID, date range. */
  @Get()
  list(@Query() q: AuditLogQueryDto): Promise<AuditLogListDto> {
    return this.audit.list(q);
  }
}
