import { Module } from '@nestjs/common';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';
import { ImportService } from './import/import.service';

@Module({
  controllers: [EmployeesController],
  providers: [EmployeesService, ImportService],
  exports: [EmployeesService],
})
export class EmployeesModule {}
