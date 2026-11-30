import { Injectable } from '@nestjs/common';
import { BOOKING_INCLUDE, toBookingDto } from '../bookings/booking.mapper';
import { CalendarService } from '../calendar/calendar.service';
import { AuthUser } from '../common/types/auth-user';
import {
  dhakaToday,
  fromDbDate,
  isBeforeCutoff,
  toDbDate,
} from '../common/utils/time.util';
import { MEAL_INCLUDE, toMealDto } from '../meals/meal.mapper';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import {
  ActivityDto,
  AdminDashboardDto,
  CounterBoardDto,
  EmployeeDashboardDto,
} from './dto/reports.dto';

const RECENT_LIMIT = 10;

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly calendar: CalendarService,
  ) {}

  async employeeDashboard(user: AuthUser): Promise<EmployeeDashboardDto> {
    const settings = await this.settings.get();
    const date = dhakaToday();
    const mealDate = toDbDate(date);
    const ctx = {
      today: date,
      cancellationOpen: isBeforeCutoff(settings.bookingCancellationDeadline),
    };

    const [summary, myShare, myBooking, recentShares, recentBookings] =
      await Promise.all([
        this.calendar.summary(date),
        this.prisma.mealShare.findUnique({
          where: { ownerId_mealDate: { ownerId: user.id, mealDate } },
          include: MEAL_INCLUDE,
        }),
        this.prisma.mealBooking.findFirst({
          where: { bookedBy: user.id, mealDate, status: 'CONFIRMED' },
          include: BOOKING_INCLUDE,
        }),
        this.prisma.mealShare.findMany({
          where: { ownerId: user.id },
          include: MEAL_INCLUDE,
          orderBy: { createdAt: 'desc' },
          take: RECENT_LIMIT,
        }),
        this.prisma.mealBooking.findMany({
          where: { bookedBy: user.id },
          include: BOOKING_INCLUDE,
          orderBy: { bookedAt: 'desc' },
          take: RECENT_LIMIT,
        }),
      ]);

    const activity: ActivityDto[] = [
      ...recentShares.map((m) => ({
        type: 'SHARED' as const,
        at: m.createdAt,
        mealDate: fromDbDate(m.mealDate),
        status: m.status,
        owner: m.owner,
        bookedBy: m.bookings[0]?.booker ?? null,
      })),
      ...recentBookings.map((b) => ({
        type: 'BOOKED' as const,
        at: b.bookedAt,
        mealDate: fromDbDate(b.mealDate),
        status: b.status,
        owner: b.mealShare.owner,
        bookedBy: b.booker,
      })),
    ]
      .sort((a, b) => b.at.getTime() - a.at.getTime())
      .slice(0, RECENT_LIMIT);

    return {
      date,
      user: { enrollId: user.enrollId, name: user.name },
      listingDeadline: settings.mealListingDeadline,
      cancellationDeadline: settings.bookingCancellationDeadline,
      listingOpen: isBeforeCutoff(settings.mealListingDeadline),
      cancellationOpen: ctx.cancellationOpen,
      counts: {
        shared: summary.shared,
        available: summary.available,
        booked: summary.booked,
      },
      myShare: myShare ? toMealDto(myShare) : null,
      myBooking: myBooking ? toBookingDto(myBooking, ctx) : null,
      recentActivity: activity,
    };
  }

  async adminDashboard(): Promise<AdminDashboardDto> {
    const date = dhakaToday();
    const [total, active, today] = await Promise.all([
      this.prisma.employee.count(),
      this.prisma.employee.count({ where: { isActive: true } }),
      this.calendar.summary(date),
    ]);
    return { date, employees: { total, active }, today };
  }

  /** Read-only board for the lunch counter: no emails, no account data. */
  async counterBoard(): Promise<CounterBoardDto> {
    const date = dhakaToday();
    const meals = await this.prisma.mealShare.findMany({
      where: { mealDate: toDbDate(date) },
      include: MEAL_INCLUDE,
    });
    const rows = meals
      .map((m) => ({
        ownerEnrollId: m.owner.enrollId,
        ownerName: m.owner.name,
        bookerEnrollId: m.bookings[0]?.booker.enrollId ?? null,
        bookerName: m.bookings[0]?.booker.name ?? null,
        status: m.status,
      }))
      .sort((a, b) =>
        a.ownerEnrollId.localeCompare(b.ownerEnrollId, undefined, {
          numeric: true,
        }),
      );
    return {
      date,
      counts: {
        shared: rows.length,
        available: rows.filter((r) => r.status === 'AVAILABLE').length,
        booked: rows.filter((r) => r.status === 'BOOKED').length,
      },
      meals: rows,
    };
  }
}
