import { BookingStatus, MealStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsUUID, Matches } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DATE_MESSAGE = 'must be a date in YYYY-MM-DD format';

export class AdminShareMealDto {
  /** Employee whose meal is being shared (becomes the owner). */
  @IsUUID()
  ownerId!: string;
}

export class MealHistoryQueryDto extends PaginationQueryDto {
  /** Inclusive start date. @example "2026-11-01" */
  @IsOptional()
  @Matches(DATE_REGEX, { message: `from ${DATE_MESSAGE}` })
  from?: string;

  /** Inclusive end date. @example "2026-11-30" */
  @IsOptional()
  @Matches(DATE_REGEX, { message: `to ${DATE_MESSAGE}` })
  to?: string;

  @IsOptional()
  @IsEnum(MealStatus)
  status?: MealStatus;
}

// ---- Response shapes ----

export class PersonDto {
  enrollId!: string;
  name!: string;
}

export class ActiveBookingDto {
  id!: string;
  bookedAt!: Date;
  bookedBy!: PersonDto;
}

export class MealDto {
  id!: string;
  /** YYYY-MM-DD (Asia/Dhaka) */
  mealDate!: string;
  status!: MealStatus;
  /** Listing timestamp. */
  createdAt!: Date;
  /** Original meal owner — the lunch counter uses this Enroll ID. */
  owner!: PersonDto;
  /** Who created the listing (owner or an admin). */
  createdBy!: PersonDto;
  /** Active (CONFIRMED) booking, if any. */
  booking!: ActiveBookingDto | null;
}

export class MealBookingHistoryDto {
  id!: string;
  status!: BookingStatus;
  bookedAt!: Date;
  cancelledAt!: Date | null;
  bookedBy!: PersonDto;
}

export class MealDetailDto extends MealDto {
  /** All bookings incl. cancelled ones. */
  bookings!: MealBookingHistoryDto[];
}

export class MealCountsDto {
  shared!: number;
  available!: number;
  booked!: number;
}

export class TodayMealsDto {
  /** Today's date (Asia/Dhaka). */
  date!: string;
  /** HH:mm — listing and booking close at this time. */
  listingDeadline!: string;
  /** HH:mm — cancellations close at this time (exclusive). */
  cancellationDeadline!: string;
  listingOpen!: boolean;
  cancellationOpen!: boolean;
  counts!: MealCountsDto;
  /** AVAILABLE first, then BOOKED; oldest listing first. */
  meals!: MealDto[];
}

export class MealListDto {
  data!: MealDto[];
  total!: number;
  page!: number;
  limit!: number;
}
