import { BookingStatus, MealStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { DateRangeQueryDto } from '../../common/dto/pagination.dto';
import { toTrimmedString } from '../../common/utils/transforms';
import { PersonDto } from '../../meals/dto/meal.dto';

export class CreateBookingDto {
  /** The meal listing to book (id from GET /meals/today). */
  @IsUUID()
  mealShareId!: string;
}

export class AdminCancelBookingDto {
  /** Why the admin is overriding the booking (stored + audited). */
  @Transform(toTrimmedString)
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class BookingHistoryQueryDto extends DateRangeQueryDto {
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;
}

export class AdminBookingsQueryDto extends BookingHistoryQueryDto {
  /** Exact booker Enroll ID. */
  @IsOptional()
  @Transform(toTrimmedString)
  @IsString()
  @MaxLength(50)
  bookerEnrollId?: string;

  /** Exact meal owner Enroll ID. */
  @IsOptional()
  @Transform(toTrimmedString)
  @IsString()
  @MaxLength(50)
  ownerEnrollId?: string;
}

// ---- Response shapes ----

export class BookingMealDto {
  id!: string;
  status!: MealStatus;
  /** Original owner — the lunch counter serves by this Enroll ID. */
  owner!: PersonDto;
}

export class BookingDto {
  id!: string;
  status!: BookingStatus;
  /** YYYY-MM-DD (Asia/Dhaka) */
  mealDate!: string;
  bookedAt!: Date;
  cancelledAt!: Date | null;
  /** True when an admin cancelled it (resolution). */
  cancelledByAdmin!: boolean;
  cancelReason!: string | null;
  bookedBy!: PersonDto;
  meal!: BookingMealDto;
  /** Whether the booker can still cancel it right now. */
  cancellable!: boolean;
}

export class BookingListDto {
  data!: BookingDto[];
  total!: number;
  page!: number;
  limit!: number;
}
