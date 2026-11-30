import { PartialType } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import {
  toBoolean,
  toLowerTrimmed,
  toTrimmedString,
} from '../../common/utils/transforms';
import {
  EMAIL_MAX,
  ENROLL_ID_MESSAGE,
  ENROLL_ID_REGEX,
  NAME_MAX,
} from '../employee.rules';

export class CreateEmployeeDto {
  /** @example "Employee A" */
  @Transform(toTrimmedString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(NAME_MAX)
  name!: string;

  /** Stored lowercase. @example "employee.a@neoscoder.com" */
  @Transform(toLowerTrimmed)
  @IsEmail()
  @MaxLength(EMAIL_MAX)
  email!: string;

  /** @example "1025" */
  @Transform(toTrimmedString)
  @IsString()
  @Matches(ENROLL_ID_REGEX, { message: ENROLL_ID_MESSAGE })
  enrollId!: string;
}

export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto) {}

export class UpdateEmployeeStatusDto {
  @IsBoolean()
  isActive!: boolean;
}

export class ListEmployeesQueryDto extends PaginationQueryDto {
  /** Matches Enroll ID, name or email (case-insensitive, partial). */
  @IsOptional()
  @Transform(toTrimmedString)
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  isActive?: boolean;
}

export class EmployeeDto {
  id!: string;
  enrollId!: string;
  name!: string;
  email!: string;
  role!: Role;
  isActive!: boolean;
  mustChangePassword!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}

export class EmployeeListDto {
  data!: EmployeeDto[];
  total!: number;
  page!: number;
  limit!: number;
}
