import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, Roles } from '../common/decorators/auth.decorators';
import type { AuthUser } from '../common/types/auth-user';
import {
  AdminMealsQueryDto,
  AdminShareMealDto,
  MealDetailDto,
  MealDto,
  MealHistoryQueryDto,
  MealListDto,
  TodayMealsDto,
} from './dto/meal.dto';
import { MealsService } from './meals.service';

@ApiTags('Meals')
@Controller('meals')
export class MealsController {
  constructor(private readonly meals: MealsService) {}

  /** Share my own allocated meal for today (before the listing deadline, once per day). */
  @Post('share')
  share(@CurrentUser() user: AuthUser): Promise<MealDto> {
    return this.meals.shareOwn(user);
  }

  /** Today's listings with owner + booker, counts and deadline state. Poll this. */
  @Get('today')
  today(): Promise<TodayMealsDto> {
    return this.meals.today();
  }

  /** My sharing history (meals I own). */
  @Get('my-shares')
  myShares(
    @CurrentUser() user: AuthUser,
    @Query() q: MealHistoryQueryDto,
  ): Promise<MealListDto> {
    return this.meals.myShares(user, q);
  }

  /** All meal listings, filterable by date range and status. */
  @Get('history')
  history(@Query() q: MealHistoryQueryDto): Promise<MealListDto> {
    return this.meals.history(q);
  }

  /** One meal with its full booking history. */
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<MealDetailDto> {
    return this.meals.findOne(id);
  }
}

@ApiTags('Admin · Meals')
@Roles(Role.ADMIN)
@Controller('admin/meals')
export class AdminMealsController {
  constructor(private readonly meals: MealsService) {}

  /** All meal records; filter by date range, status, owner Enroll ID. */
  @Get()
  list(@Query() q: AdminMealsQueryDto): Promise<MealListDto> {
    return this.meals.adminList(q);
  }

  /** List today's meal on behalf of an employee. The employee stays the owner. Audited. */
  @Post('share')
  share(
    @CurrentUser() admin: AuthUser,
    @Body() dto: AdminShareMealDto,
  ): Promise<MealDto> {
    return this.meals.shareForEmployee(admin, dto.ownerId);
  }
}
