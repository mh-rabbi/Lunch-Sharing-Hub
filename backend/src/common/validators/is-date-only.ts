import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { buildMessage, ValidateBy, ValidationOptions } from 'class-validator';
import { isValidDate } from '../utils/time.util';

/** DTO property validator: real calendar date as `YYYY-MM-DD`. */
export function IsDateOnly(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isDateOnly',
      validator: {
        validate: (value) => isValidDate(value),
        defaultMessage: buildMessage(
          (each) => `${each}$property must be a valid date (YYYY-MM-DD)`,
          options,
        ),
      },
    },
    options,
  );
}

/** Route param pipe: `@Param('date', ParseDatePipe)`. */
@Injectable()
export class ParseDatePipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isValidDate(value)) {
      throw new BadRequestException({
        code: 'INVALID_DATE',
        message: 'Date must be a valid date in YYYY-MM-DD format.',
      });
    }
    return value;
  }
}
