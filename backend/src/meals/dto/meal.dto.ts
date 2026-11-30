import { BookingStatus, MealStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { DateRangeQueryDto } from '../../common/dto/pagination.dto';
import { toTrimmedString } from '../../common/utils/transforms';

export class AdminShareMealDto {
  /** Employee whose meal is being shared (becomes the owner). */
  @IsUUID()
  ownerId!: string;
}

export class MealHistoryQueryDto extends DateRangeQueryDto {
  @IsOptional()
  @IsEnum(MealStatus)
  status?: MealStatus;
}

export class AdminMealsQueryDto extends MealHistoryQueryDto {
  /** Exact owner Enroll ID. */
  @IsOptional()
  @Transform(toTrimmedString)
  @IsString()
  @MaxLength(50)
  ownerEnrollId?: string;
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
