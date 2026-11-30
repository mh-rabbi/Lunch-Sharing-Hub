import { Injectable } from '@nestjs/common';
import { BOOKING_INCLUDE, toBookingDto } from '../bookings/booking.mapper';
import {
  dhakaNow,
  dhakaToday,
  fromDbDate,
  isBeforeCutoff,
  toDbDate,
} from '../common/utils/time.util';
import { MEAL_INCLUDE, toMealDto } from '../meals/meal.mapper';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import {
  CalendarDateDto,
  CalendarDayDto,
  CalendarMonthDto,
  DaySummaryDto,
} from './dto/calendar.dto';

@Injectable()
export class CalendarService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  /** Activity counts + indicator flags for every day of a month (2 grouped queries). */
  async month(month = dhakaNow().format('YYYY-MM')): Promise<CalendarMonthDto> {
    const [year, mon] = month.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
    const first = `${month}-01`;
    const last = `${month}-${String(daysInMonth).padStart(2, '0')}`;
    const range = { gte: toDbDate(first), lte: toDbDate(last) };

    const [mealGroups, cancelGroups] = await Promise.all([
      this.prisma.mealShare.groupBy({
        by: ['mealDate', 'status'],
        where: { mealDate: range },
        _count: { _all: true },
      }),
      this.prisma.mealBooking.groupBy({
        by: ['mealDate'],
        where: { mealDate: range, status: 'CANCELLED' },
        _count: { _all: true },
      }),
    ]);

    const byDate = new Map<string, DaySummaryDto>();
    const get = (date: string) => {
      let s = byDate.get(date);
      if (!s) {
        s = { shared: 0, booked: 0, available: 0, cancelled: 0 };
        byDate.set(date, s);
      }
      return s;
    };
    for (const g of mealGroups) {
      const s = get(fromDbDate(g.mealDate));
      s.shared += g._count._all;
      if (g.status === 'BOOKED') s.booked += g._count._all;
      if (g.status === 'AVAILABLE') s.available += g._count._all;
    }
    for (const g of cancelGroups) {
      get(fromDbDate(g.mealDate)).cancelled += g._count._all;
    }

    const days: CalendarDayDto[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const date = `${month}-${String(d).padStart(2, '0')}`;
      const s = byDate.get(date) ?? {
        shared: 0,
        booked: 0,
        available: 0,
        cancelled: 0,
      };
      days.push({
        date,
        ...s,
        hasShared: s.shared > 0,
        hasBooked: s.booked > 0,
      });
    }
    return { month, days };
  }

  /** Summary counts for one date (used by calendar + dashboards). */
  async summary(date: string): Promise<DaySummaryDto> {
    const mealDate = toDbDate(date);
    const [groups, cancelled] = await Promise.all([
      this.prisma.mealShare.groupBy({
        by: ['status'],
        where: { mealDate },
        _count: { _all: true },
      }),
      this.prisma.mealBooking.count({
        where: { mealDate, status: 'CANCELLED' },
      }),
    ]);
    const count = (status: string) =>
      groups.find((g) => g.status === status)?._count._all ?? 0;
    return {
      shared: groups.reduce((n, g) => n + g._count._all, 0),
      booked: count('BOOKED'),
      available: count('AVAILABLE'),
      cancelled,
    };
  }

  /** Full detail for one date: meals with owner/booker + cancelled bookings. */
  async day(date: string): Promise<CalendarDateDto> {
    const mealDate = toDbDate(date);
    const [summary, meals, cancelled, settings] = await Promise.all([
      this.summary(date),
      this.prisma.mealShare.findMany({
        where: { mealDate },
        include: MEAL_INCLUDE,
        orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.mealBooking.findMany({
        where: { mealDate, status: 'CANCELLED' },
        include: BOOKING_INCLUDE,
        orderBy: { cancelledAt: 'asc' },
      }),
      this.settings.get(),
    ]);
    const ctx = {
      today: dhakaToday(),
      cancellationOpen: isBeforeCutoff(settings.bookingCancellationDeadline),
    };
    return {
      date,
      summary,
      meals: meals.map(toMealDto),
      cancelledBookings: cancelled.map((b) => toBookingDto(b, ctx)),
    };
  }
}
