import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, Roles } from '../common/decorators/auth.decorators';
import type { AuthUser } from '../common/types/auth-user';
import { BookingsService } from './bookings.service';
import {
  AdminBookingsQueryDto,
  AdminCancelBookingDto,
  BookingDto,
  BookingHistoryQueryDto,
  BookingListDto,
  CreateBookingDto,
} from './dto/booking.dto';

@ApiTags('Bookings')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  /**
   * Book an available meal for today (before 13:45; one per day; not your own).
   * 409 if someone else booked it first or you already booked today.
   */
  @Post()
  book(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateBookingDto,
  ): Promise<BookingDto> {
    return this.bookings.book(user, dto.mealShareId);
  }

  /** My bookings (incl. cancelled), newest first. */
  @Get('my')
  my(
    @CurrentUser() user: AuthUser,
    @Query() q: BookingHistoryQueryDto,
  ): Promise<BookingListDto> {
    return this.bookings.myBookings(user, q);
  }

  /** All bookings, filterable by date range and status. */
  @Get('history')
  history(@Query() q: BookingHistoryQueryDto): Promise<BookingListDto> {
    return this.bookings.history(q);
  }

  /** Cancel my own booking (before 12:00 on the meal day). The meal becomes available again. */
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BookingDto> {
    return this.bookings.cancelOwn(user, id);
  }
}

@ApiTags('Admin · Bookings')
@Roles(Role.ADMIN)
@Controller('admin/bookings')
export class AdminBookingsController {
  constructor(private readonly bookings: BookingsService) {}

  /** All booking records; filter by date range, status, booker / owner Enroll ID. */
  @Get()
  list(@Query() q: AdminBookingsQueryDto): Promise<BookingListDto> {
    return this.bookings.adminList(q);
  }

  /** Admin resolution: cancel one of today's active bookings (ignores the noon cutoff). Reason required, audited. */
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminCancelBookingDto,
  ): Promise<BookingDto> {
    return this.bookings.cancelByAdmin(admin, id, dto.reason);
  }
}
