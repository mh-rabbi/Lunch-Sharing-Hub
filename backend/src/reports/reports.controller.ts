import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiQuery, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  CurrentUser,
  Public,
  Roles,
} from '../common/decorators/auth.decorators';
import type { AuthUser } from '../common/types/auth-user';
import { CounterKeyGuard } from './counter-key.guard';
import {
  AdminDashboardDto,
  CounterBoardDto,
  EmployeeDashboardDto,
} from './dto/reports.dto';
import { ReportsService } from './reports.service';

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly reports: ReportsService) {}

  /** Employee dashboard: today's counts, my share + booking status, recent activity. */
  @Get('me')
  me(@CurrentUser() user: AuthUser): Promise<EmployeeDashboardDto> {
    return this.reports.employeeDashboard(user);
  }
}

@ApiTags('Admin · Dashboard')
@Roles(Role.ADMIN)
@Controller('admin/dashboard')
export class AdminDashboardController {
  constructor(private readonly reports: ReportsService) {}

  /** Employee totals and today's shared / booked / available / cancelled counts. */
  @Get()
  dashboard(): Promise<AdminDashboardDto> {
    return this.reports.adminDashboard();
  }
}

@ApiTags('Lunch Counter')
@Public()
@UseGuards(CounterKeyGuard)
@ApiSecurity('counter-key')
@Controller('counter')
export class CounterController {
  constructor(private readonly reports: ReportsService) {}

  /**
   * Read-only board for the lunch counter (poll every 5 s).
   * Auth: `x-counter-key` header or `?key=` (COUNTER_ACCESS_KEY).
   */
  @Get('today')
  @ApiQuery({ name: 'key', required: false })
  today(): Promise<CounterBoardDto> {
    return this.reports.counterBoard();
  }
}
