import { Module } from '@nestjs/common';
import { CalendarModule } from '../calendar/calendar.module';
import { CounterKeyGuard } from './counter-key.guard';
import { DailyReportService } from './daily-report.service';
import {
  AdminDashboardController,
  AdminReportsController,
  CounterController,
  DashboardController,
} from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [CalendarModule],
  controllers: [
    DashboardController,
    AdminDashboardController,
    AdminReportsController,
    CounterController,
  ],
  providers: [ReportsService, DailyReportService, CounterKeyGuard],
})
export class ReportsModule {}
