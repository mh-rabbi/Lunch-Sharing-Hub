import { Prisma } from '@prisma/client';
import { fromDbDate } from '../common/utils/time.util';
import { PERSON_SELECT } from '../meals/meal.mapper';
import { BookingDto } from './dto/booking.dto';

export const BOOKING_INCLUDE = {
  booker: { select: PERSON_SELECT },
  mealShare: {
    select: { id: true, status: true, owner: { select: PERSON_SELECT } },
  },
} satisfies Prisma.MealBookingInclude;

type BookingRow = Prisma.MealBookingGetPayload<{
  include: typeof BOOKING_INCLUDE;
}>;

/**
 * @param ctx today's date + whether the cancellation window is open, used to
 *            compute `cancellable` for the current viewer.
 */
export function toBookingDto(
  b: BookingRow,
  ctx: { today: string; cancellationOpen: boolean },
): BookingDto {
  const mealDate = fromDbDate(b.mealDate);
  return {
    id: b.id,
    status: b.status,
    mealDate,
    bookedAt: b.bookedAt,
    cancelledAt: b.cancelledAt,
    cancelledByAdmin: !!b.cancelledBy && b.cancelledBy !== b.bookedBy,
    cancelReason: b.cancelReason,
    bookedBy: b.booker,
    meal: b.mealShare,
    cancellable:
      b.status === 'CONFIRMED' &&
      mealDate === ctx.today &&
      ctx.cancellationOpen,
  };
}
