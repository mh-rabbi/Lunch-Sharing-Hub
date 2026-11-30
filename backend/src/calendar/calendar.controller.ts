import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ParseDatePipe } from '../common/validators/is-date-only';
import { CalendarService } from './calendar.service';
import {
  CalendarDateDto,
  CalendarMonthDto,
  CalendarMonthQueryDto,
} from './dto/calendar.dto';

@ApiTags('Calendar')
@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}

  /** Monthly activity: counts + orange (shared) / green (booked) flags per day. */
  @Get()
  month(@Query() q: CalendarMonthQueryDto): Promise<CalendarMonthDto> {
    return this.calendar.month(q.month);
  }

  /** One day: summary, all meals with owner + booker, and cancelled bookings. */
  @Get(':date')
  day(@Param('date', ParseDatePipe) date: string): Promise<CalendarDateDto> {
    return this.calendar.day(date);
  }
}
