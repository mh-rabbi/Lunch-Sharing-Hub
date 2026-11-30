import { BookingStatus, MealStatus } from '@prisma/client';
import { IsIn, IsOptional } from 'class-validator';
import { DaySummaryDto } from '../../calendar/dto/calendar.dto';
import { IsDateOnly } from '../../common/validators/is-date-only';

export class DailyReportQueryDto {
  /** Defaults to today (Asia/Dhaka). @example "2026-11-30" */
  @IsOptional()
  @IsDateOnly()
  date?: string;

  /** `csv` downloads a file; default `json`. */
  @IsOptional()
  @IsIn(['json', 'csv'])
  format: 'json' | 'csv' = 'json';
}

export class ReportMealRowDto {
  ownerEnrollId!: string;
  ownerName!: string;
  status!: MealStatus;
  listedByEnrollId!: string;
  listedByName!: string;
  listedAt!: Date;
  bookerEnrollId!: string | null;
  bookerName!: string | null;
  bookedAt!: Date | null;
}

export class ReportCancelledRowDto {
  ownerEnrollId!: string;
  ownerName!: string;
  bookerEnrollId!: string;
  bookerName!: string;
  status!: BookingStatus;
  bookedAt!: Date;
  cancelledAt!: Date | null;
  cancelledByAdmin!: boolean;
  cancelReason!: string | null;
}

export class DailyReportDto {
  date!: string;
  summary!: DaySummaryDto;
  meals!: ReportMealRowDto[];
  cancelledBookings!: ReportCancelledRowDto[];
}
