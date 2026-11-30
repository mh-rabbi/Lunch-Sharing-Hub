import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { dateRange, paginate } from '../common/dto/pagination.dto';
import { AuthUser } from '../common/types/auth-user';
import { isUniqueViolation } from '../common/utils/prisma-errors';
import {
  dhakaNow,
  dhakaToday,
  fromDbDate,
  isBeforeCutoff,
  toDbDate,
} from '../common/utils/time.util';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { BOOKING_INCLUDE, toBookingDto } from './booking.mapper';
import {
  AdminBookingsQueryDto,
  BookingDto,
  BookingHistoryQueryDto,
  BookingListDto,
} from './dto/booking.dto';

interface LockedMeal {
  id: string;
  owner_id: string;
  meal_date: Date;
  status: 'AVAILABLE' | 'BOOKED' | 'CANCELLED';
}

const ALREADY_BOOKED_TODAY = {
  code: 'ALREADY_BOOKED_TODAY',
  message: 'You have already booked a meal today.',
};

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
  ) {}

  /**
   * Books a meal. Concurrency-safe:
   *  - the meal row is locked (SELECT … FOR UPDATE) so only one request can book it;
   *  - partial unique indexes guarantee one active booking per meal / per employee per day.
   */
  async book(user: AuthUser, mealShareId: string): Promise<BookingDto> {
    const { mealListingDeadline } = await this.settings.get();
    const today = dhakaToday();

    try {
      const bookingId = await this.prisma.$transaction(async (tx) => {
        const [meal] = await tx.$queryRaw<LockedMeal[]>`
          SELECT id, owner_id, meal_date, status
          FROM meal_shares WHERE id = ${mealShareId}::uuid
          FOR UPDATE`;

        if (!meal) {
          throw new NotFoundException({
            code: 'MEAL_NOT_FOUND',
            message: 'Meal not found.',
          });
        }
        if (fromDbDate(meal.meal_date) !== today) {
          throw new BadRequestException({
            code: 'MEAL_NOT_TODAY',
            message: "Only today's meals can be booked.",
          });
        }
        if (!isBeforeCutoff(mealListingDeadline)) {
          throw new BadRequestException({
            code: 'BOOKING_CLOSED',
            message: `Booking closes at ${mealListingDeadline}.`,
          });
        }
        if (meal.owner_id === user.id) {
          throw new BadRequestException({
            code: 'CANNOT_BOOK_OWN_MEAL',
            message: 'You cannot book your own meal.',
          });
        }
        if (meal.status !== 'AVAILABLE') {
          throw new ConflictException({
            code: 'MEAL_NOT_AVAILABLE',
            message: 'This meal has already been booked.',
          });
        }
        const existing = await tx.mealBooking.findFirst({
          where: {
            bookedBy: user.id,
            mealDate: toDbDate(today),
            status: 'CONFIRMED',
          },
          select: { id: true },
        });
        if (existing) throw new ConflictException(ALREADY_BOOKED_TODAY);

        const booking = await tx.mealBooking.create({
          data: {
            mealShareId,
            bookedBy: user.id,
            mealDate: toDbDate(today),
            bookedAt: dhakaNow().toDate(),
          },
        });
        await tx.mealShare.update({
          where: { id: mealShareId },
          data: { status: 'BOOKED' },
        });
        if (user.role === 'ADMIN') {
          await this.audit.log(
            {
              actorId: user.id,
              action: 'ADMIN_BOOKING',
              entityType: 'meal_booking',
              entityId: booking.id,
              metadata: { mealShareId, mealDate: today },
            },
            tx,
          );
        }
        return booking.id;
      });
      return this.findDto(bookingId);
    } catch (e) {
      // The meal row is locked, so a unique violation here can only be the
      // same employee booking two different meals concurrently.
      if (isUniqueViolation(e)) {
        throw new ConflictException(ALREADY_BOOKED_TODAY);
      }
      throw e;
    }
  }

  /** Booker cancels their own booking before the cancellation cutoff (12:00, exclusive). */
  async cancelOwn(user: AuthUser, id: string): Promise<BookingDto> {
    const booking = await this.findOrThrow(id);
    if (booking.bookedBy !== user.id) {
      throw new ForbiddenException({
        code: 'NOT_YOUR_BOOKING',
        message: 'You can only cancel your own booking.',
      });
    }
    const { bookingCancellationDeadline } = await this.settings.get();
    if (
      fromDbDate(booking.mealDate) !== dhakaToday() ||
      !isBeforeCutoff(bookingCancellationDeadline)
    ) {
      throw new BadRequestException({
        code: 'CANCELLATION_CLOSED',
        message: `Bookings can only be cancelled before ${bookingCancellationDeadline} on the meal day.`,
      });
    }
    await this.cancel(booking, user.id, null);
    return this.findDto(id);
  }

  /** Admin resolution: cancels any of today's active bookings regardless of the noon cutoff. Audited. */
  async cancelByAdmin(
    admin: AuthUser,
    id: string,
    reason: string,
  ): Promise<BookingDto> {
    const booking = await this.findOrThrow(id);
    if (fromDbDate(booking.mealDate) !== dhakaToday()) {
      throw new BadRequestException({
        code: 'BOOKING_NOT_TODAY',
        message: "Only today's bookings can be cancelled.",
      });
    }
    await this.cancel(booking, admin.id, reason, async (tx) => {
      await this.audit.log(
        {
          actorId: admin.id,
          action: 'ADMIN_BOOKING_CANCELLED',
          entityType: 'meal_booking',
          entityId: id,
          metadata: {
            reason,
            mealShareId: booking.mealShareId,
            bookedBy: booking.bookedBy,
            mealDate: fromDbDate(booking.mealDate),
          },
        },
        tx,
      );
    });
    return this.findDto(id);
  }

  myBookings(
    user: AuthUser,
    q: BookingHistoryQueryDto,
  ): Promise<BookingListDto> {
    return this.list({ bookedBy: user.id }, q);
  }

  history(q: BookingHistoryQueryDto): Promise<BookingListDto> {
    return this.list({}, q);
  }

  /** Admin view: all bookings + filter by booker / owner Enroll ID. */
  adminList(q: AdminBookingsQueryDto): Promise<BookingListDto> {
    return this.list(
      {
        ...(q.bookerEnrollId && { booker: { enrollId: q.bookerEnrollId } }),
        ...(q.ownerEnrollId && {
          mealShare: { owner: { enrollId: q.ownerEnrollId } },
        }),
      },
      q,
    );
  }

  // ---- helpers ----

  private async cancel(
    booking: { id: string; mealShareId: string },
    actorId: string,
    reason: string | null,
    extra?: (tx: Prisma.TransactionClient) => Promise<void>,
  ) {
    await this.prisma.$transaction(async (tx) => {
      // Conditional update = safe against double-cancel races.
      const { count } = await tx.mealBooking.updateMany({
        where: { id: booking.id, status: 'CONFIRMED' },
        data: {
          status: 'CANCELLED',
          cancelledAt: dhakaNow().toDate(),
          cancelledBy: actorId,
          cancelReason: reason,
        },
      });
      if (count === 0) {
        throw new BadRequestException({
          code: 'BOOKING_NOT_ACTIVE',
          message: 'This booking is already cancelled.',
        });
      }
      // Release the meal; ownership is unchanged.
      await tx.mealShare.update({
        where: { id: booking.mealShareId },
        data: { status: 'AVAILABLE' },
      });
      await extra?.(tx);
    });
  }

  private async findOrThrow(id: string) {
    const booking = await this.prisma.mealBooking.findUnique({ where: { id } });
    if (!booking) {
      throw new NotFoundException({
        code: 'BOOKING_NOT_FOUND',
        message: 'Booking not found.',
      });
    }
    return booking;
  }

  private async ctx() {
    const { bookingCancellationDeadline } = await this.settings.get();
    return {
      today: dhakaToday(),
      cancellationOpen: isBeforeCutoff(bookingCancellationDeadline),
    };
  }

  private async findDto(id: string): Promise<BookingDto> {
    const row = await this.prisma.mealBooking.findUniqueOrThrow({
      where: { id },
      include: BOOKING_INCLUDE,
    });
    return toBookingDto(row, await this.ctx());
  }

  private async list(
    base: Prisma.MealBookingWhereInput,
    q: BookingHistoryQueryDto,
  ): Promise<BookingListDto> {
    const where: Prisma.MealBookingWhereInput = {
      ...base,
      ...(q.status && { status: q.status }),
      mealDate: dateRange(q),
    };
    const [rows, total, ctx] = await Promise.all([
      this.prisma.mealBooking.findMany({
        where,
        include: BOOKING_INCLUDE,
        orderBy: [{ mealDate: 'desc' }, { bookedAt: 'desc' }],
        ...paginate(q),
      }),
      this.prisma.mealBooking.count({ where }),
      this.ctx(),
    ]);
    return {
      data: rows.map((r) => toBookingDto(r, ctx)),
      total,
      page: q.page,
      limit: q.limit,
    };
  }
}
