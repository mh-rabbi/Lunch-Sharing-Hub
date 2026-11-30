import { Module } from '@nestjs/common';
import { AdminMealsController, MealsController } from './meals.controller';
import { MealsService } from './meals.service';

@Module({
  controllers: [MealsController, AdminMealsController],
  providers: [MealsService],
  exports: [MealsService],
})
export class MealsModule {}
