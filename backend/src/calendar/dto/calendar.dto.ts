import { IsOptional, Matches } from 'class-validator';
import { BookingDto } from '../../bookings/dto/booking.dto';
import { MealDto } from '../../meals/dto/meal.dto';

export class CalendarMonthQueryDto {
  /** Month as YYYY-MM. Defaults to the current month (Asia/Dhaka). @example "2026-11" */
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'month must be YYYY-MM' })
  month?: string;
}

export class DaySummaryDto {
  /** All meals listed that day. */
  shared!: number;
  /** Meals currently booked (successful bookings). */
  booked!: number;
  /** Meals still unbooked. */
  available!: number;
  /** Cancelled bookings that day. */
  cancelled!: number;
}

export class CalendarDayDto extends DaySummaryDto {
  /** YYYY-MM-DD */
  date!: string;
  /** Orange indicator: at least one meal shared. */
  hasShared!: boolean;
  /** Green indicator: at least one meal booked (cancelled-only days are not green). */
  hasBooked!: boolean;
}

export class CalendarMonthDto {
  /** YYYY-MM */
  month!: string;
  /** Every day of the month, in order. */
  days!: CalendarDayDto[];
}

export class CalendarDateDto {
  date!: string;
  summary!: DaySummaryDto;
  /** All meals that day with owner + active booker. */
  meals!: MealDto[];
  /** Cancelled bookings that day (history). */
  cancelledBookings!: BookingDto[];
}
