import { Prisma } from '@prisma/client';
import { fromDbDate } from '../common/utils/time.util';
import { MealDetailDto, MealDto } from './dto/meal.dto';

/** Only Enroll ID + name are ever exposed for people in meal/booking responses. */
export const PERSON_SELECT = {
  enrollId: true,
  name: true,
} satisfies Prisma.EmployeeSelect;

export const MEAL_INCLUDE = {
  owner: { select: PERSON_SELECT },
  creator: { select: PERSON_SELECT },
  bookings: {
    where: { status: 'CONFIRMED' },
    take: 1,
    select: { id: true, bookedAt: true, booker: { select: PERSON_SELECT } },
  },
} satisfies Prisma.MealShareInclude;

export const MEAL_DETAIL_INCLUDE = {
  owner: { select: PERSON_SELECT },
  creator: { select: PERSON_SELECT },
  bookings: {
    orderBy: { bookedAt: 'asc' },
    select: {
      id: true,
      status: true,
      bookedAt: true,
      cancelledAt: true,
      booker: { select: PERSON_SELECT },
    },
  },
} satisfies Prisma.MealShareInclude;

type MealRow = Prisma.MealShareGetPayload<{ include: typeof MEAL_INCLUDE }>;
type MealDetailRow = Prisma.MealShareGetPayload<{
  include: typeof MEAL_DETAIL_INCLUDE;
}>;

export function toMealDto(m: MealRow): MealDto {
  const active = m.bookings[0];
  return {
    id: m.id,
    mealDate: fromDbDate(m.mealDate),
    status: m.status,
    createdAt: m.createdAt,
    owner: m.owner,
    createdBy: m.creator,
    booking: active
      ? { id: active.id, bookedAt: active.bookedAt, bookedBy: active.booker }
      : null,
  };
}

export function toMealDetailDto(m: MealDetailRow): MealDetailDto {
  const active = m.bookings.find((b) => b.status === 'CONFIRMED');
  return {
    id: m.id,
    mealDate: fromDbDate(m.mealDate),
    status: m.status,
    createdAt: m.createdAt,
    owner: m.owner,
    createdBy: m.creator,
    booking: active
      ? { id: active.id, bookedAt: active.bookedAt, bookedBy: active.booker }
      : null,
    bookings: m.bookings.map((b) => ({
      id: b.id,
      status: b.status,
      bookedAt: b.bookedAt,
      cancelledAt: b.cancelledAt,
      bookedBy: b.booker,
    })),
  };
}
