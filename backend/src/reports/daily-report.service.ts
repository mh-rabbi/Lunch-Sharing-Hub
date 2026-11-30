import { Injectable } from '@nestjs/common';
import { CalendarService } from '../calendar/calendar.service';
import { toCsv } from '../common/utils/csv';
import { dhakaToday, formatDhaka } from '../common/utils/time.util';
import { DailyReportDto } from './dto/daily-report.dto';

@Injectable()
export class DailyReportService {
  constructor(private readonly calendar: CalendarService) {}

  async build(date = dhakaToday()): Promise<DailyReportDto> {
    const day = await this.calendar.day(date);
    return {
      date,
      summary: day.summary,
      meals: day.meals.map((m) => ({
        ownerEnrollId: m.owner.enrollId,
        ownerName: m.owner.name,
        status: m.status,
        listedByEnrollId: m.createdBy.enrollId,
        listedByName: m.createdBy.name,
        listedAt: m.createdAt,
        bookerEnrollId: m.booking?.bookedBy.enrollId ?? null,
        bookerName: m.booking?.bookedBy.name ?? null,
        bookedAt: m.booking?.bookedAt ?? null,
      })),
      cancelledBookings: day.cancelledBookings.map((b) => ({
        ownerEnrollId: b.meal.owner.enrollId,
        ownerName: b.meal.owner.name,
        bookerEnrollId: b.bookedBy.enrollId,
        bookerName: b.bookedBy.name,
        status: b.status,
        bookedAt: b.bookedAt,
        cancelledAt: b.cancelledAt,
        cancelledByAdmin: b.cancelledByAdmin,
        cancelReason: b.cancelReason,
      })),
    };
  }

  /** One row per meal, then one row per cancelled booking (Type column distinguishes). */
  toCsv(report: DailyReportDto): string {
    const header = [
      'Date',
      'Type',
      'Owner Enroll ID',
      'Owner Name',
      'Status',
      'Booker Enroll ID',
      'Booker Name',
      'Listed By',
      'Listed At',
      'Booked At',
      'Cancelled At',
      'Cancel Reason',
    ];
    const rows = [
      ...report.meals.map((m) => [
        report.date,
        'MEAL',
        m.ownerEnrollId,
        m.ownerName,
        m.status,
        m.bookerEnrollId,
        m.bookerName,
        m.listedByEnrollId,
        formatDhaka(m.listedAt),
        formatDhaka(m.bookedAt),
        '',
        '',
      ]),
      ...report.cancelledBookings.map((b) => [
        report.date,
        'CANCELLED_BOOKING',
        b.ownerEnrollId,
        b.ownerName,
        b.status,
        b.bookerEnrollId,
        b.bookerName,
        '',
        '',
        formatDhaka(b.bookedAt),
        formatDhaka(b.cancelledAt),
        b.cancelReason ?? (b.cancelledByAdmin ? 'Cancelled by admin' : ''),
      ]),
    ];
    return toCsv(header, rows);
  }
}
