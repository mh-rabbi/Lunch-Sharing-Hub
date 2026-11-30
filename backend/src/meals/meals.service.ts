import {
  BadRequestException,
  ConflictException,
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
  isBeforeCutoff,
  toDbDate,
} from '../common/utils/time.util';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import {
  AdminMealsQueryDto,
  MealDetailDto,
  MealDto,
  MealHistoryQueryDto,
  MealListDto,
  TodayMealsDto,
} from './dto/meal.dto';
import {
  MEAL_DETAIL_INCLUDE,
  MEAL_INCLUDE,
  toMealDetailDto,
  toMealDto,
} from './meal.mapper';

@Injectable()
export class MealsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
  ) {}

  /** Employee shares their own meal for today. */
  shareOwn(user: AuthUser): Promise<MealDto> {
    return this.share(user.id, user, false);
  }

  /** Admin lists a meal on behalf of an employee (employee stays the owner). */
  async shareForEmployee(admin: AuthUser, ownerId: string): Promise<MealDto> {
    const owner = await this.prisma.employee.findUnique({
      where: { id: ownerId },
      select: { isActive: true },
    });
    if (!owner) {
      throw new NotFoundException({
        code: 'EMPLOYEE_NOT_FOUND',
        message: 'Employee not found.',
      });
    }
    if (!owner.isActive) {
      throw new BadRequestException({
        code: 'EMPLOYEE_INACTIVE',
        message: 'Cannot list a meal for an inactive employee.',
      });
    }
    return this.share(ownerId, admin, true);
  }

  private async share(
    ownerId: string,
    actor: AuthUser,
    byAdmin: boolean,
  ): Promise<MealDto> {
    const { mealListingDeadline } = await this.settings.get();
    if (!isBeforeCutoff(mealListingDeadline)) {
      throw new BadRequestException({
        code: 'LISTING_CLOSED',
        message: `Meal listing closes at ${mealListingDeadline}.`,
      });
    }
    const mealDate = toDbDate(dhakaToday()); // today only — never from the client

    try {
      return await this.prisma.$transaction(async (tx) => {
        const meal = await tx.mealShare.create({
          data: {
            ownerId,
            createdBy: actor.id,
            mealDate,
            createdAt: dhakaNow().toDate(), // app clock, consistent with bookedAt
          },
          include: MEAL_INCLUDE,
        });
        if (byAdmin) {
          await this.audit.log(
            {
              actorId: actor.id,
              action: 'ADMIN_MEAL_LISTED',
              entityType: 'meal_share',
              entityId: meal.id,
              metadata: {
                ownerEnrollId: meal.owner.enrollId,
                mealDate: dhakaToday(),
              },
            },
            tx,
          );
        }
        return toMealDto(meal);
      });
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new ConflictException({
          code: 'ALREADY_SHARED_TODAY',
          message: 'This meal has already been shared today.',
        });
      }
      throw e;
    }
  }

  async today(): Promise<TodayMealsDto> {
    const { mealListingDeadline, bookingCancellationDeadline } =
      await this.settings.get();
    const date = dhakaToday();
    const meals = await this.prisma.mealShare.findMany({
      where: { mealDate: toDbDate(date) },
      include: MEAL_INCLUDE,
      orderBy: [{ status: 'asc' }, { createdAt: 'asc' }], // AVAILABLE first
    });
    return {
      date,
      listingDeadline: mealListingDeadline,
      cancellationDeadline: bookingCancellationDeadline,
      listingOpen: isBeforeCutoff(mealListingDeadline),
      cancellationOpen: isBeforeCutoff(bookingCancellationDeadline),
      counts: {
        shared: meals.length,
        available: meals.filter((m) => m.status === 'AVAILABLE').length,
        booked: meals.filter((m) => m.status === 'BOOKED').length,
      },
      meals: meals.map(toMealDto),
    };
  }

  myShares(user: AuthUser, q: MealHistoryQueryDto): Promise<MealListDto> {
    return this.list({ ownerId: user.id }, q);
  }

  history(q: MealHistoryQueryDto): Promise<MealListDto> {
    return this.list({}, q);
  }

  /** Admin view: all listings + filter by owner Enroll ID. */
  adminList(q: AdminMealsQueryDto): Promise<MealListDto> {
    return this.list(
      q.ownerEnrollId ? { owner: { enrollId: q.ownerEnrollId } } : {},
      q,
    );
  }

  async findOne(id: string): Promise<MealDetailDto> {
    const meal = await this.prisma.mealShare.findUnique({
      where: { id },
      include: MEAL_DETAIL_INCLUDE,
    });
    if (!meal) {
      throw new NotFoundException({
        code: 'MEAL_NOT_FOUND',
        message: 'Meal not found.',
      });
    }
    return toMealDetailDto(meal);
  }

  private async list(
    base: Prisma.MealShareWhereInput,
    q: MealHistoryQueryDto,
  ): Promise<MealListDto> {
    const where: Prisma.MealShareWhereInput = {
      ...base,
      ...(q.status && { status: q.status }),
      mealDate: dateRange(q),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.mealShare.findMany({
        where,
        include: MEAL_INCLUDE,
        orderBy: [{ mealDate: 'desc' }, { createdAt: 'desc' }],
        ...paginate(q),
      }),
      this.prisma.mealShare.count({ where }),
    ]);
    return { data: rows.map(toMealDto), total, page: q.page, limit: q.limit };
  }
}
