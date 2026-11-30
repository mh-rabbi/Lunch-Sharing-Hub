import { Module } from '@nestjs/common';
import { CalendarModule } from '../calendar/calendar.module';
import { CounterKeyGuard } from './counter-key.guard';
import {
  AdminDashboardController,
  CounterController,
  DashboardController,
} from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [CalendarModule],
  controllers: [
    DashboardController,
    AdminDashboardController,
    CounterController,
  ],
  providers: [ReportsService, CounterKeyGuard],
})
export class ReportsModule {}
