import { MealStatus } from '@prisma/client';
import { BookingDto } from '../../bookings/dto/booking.dto';
import { DaySummaryDto } from '../../calendar/dto/calendar.dto';
import { MealCountsDto, MealDto, PersonDto } from '../../meals/dto/meal.dto';

export class ActivityDto {
  /** SHARED = I shared my meal; BOOKED = I booked someone's meal. */
  type!: 'SHARED' | 'BOOKED';
  at!: Date;
  mealDate!: string;
  /** Meal status (SHARED) or booking status (BOOKED). */
  status!: string;
  owner!: PersonDto;
  /** Who booked it (null if nobody yet). */
  bookedBy!: PersonDto | null;
}

export class EmployeeDashboardDto {
  date!: string;
  user!: PersonDto;
  listingDeadline!: string;
  cancellationDeadline!: string;
  listingOpen!: boolean;
  cancellationOpen!: boolean;
  /** Today's org-wide counts. */
  counts!: MealCountsDto;
  /** My shared meal today (with booker), if any. */
  myShare!: MealDto | null;
  /** My active booking today, if any. */
  myBooking!: BookingDto | null;
  /** My latest 10 sharing/booking events. */
  recentActivity!: ActivityDto[];
}

export class EmployeeCountsDto {
  total!: number;
  active!: number;
}

export class AdminDashboardDto {
  date!: string;
  employees!: EmployeeCountsDto;
  today!: DaySummaryDto;
}

export class CounterMealDto {
  /** Serve the meal against THIS Enroll ID. */
  ownerEnrollId!: string;
  ownerName!: string;
  bookerEnrollId!: string | null;
  bookerName!: string | null;
  status!: MealStatus;
}

export class CounterBoardDto {
  date!: string;
  counts!: MealCountsDto;
  /** Sorted by owner Enroll ID. */
  meals!: CounterMealDto[];
}
