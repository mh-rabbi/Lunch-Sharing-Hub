import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/auth.decorators';
import { AppSettings, SettingsService } from './settings.service';

class SettingsDto implements AppSettings {
  /** HH:mm — listing and booking close (Asia/Dhaka). */
  mealListingDeadline!: string;
  /** HH:mm — cancellations close, exclusive. */
  bookingCancellationDeadline!: string;
  timezone!: string;
  /** Dashboard polling interval in ms. */
  dashboardPollingInterval!: number;
}

@ApiTags('Settings')
@Public()
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  /** Public business settings (deadlines, timezone, polling). No secrets. */
  @Get()
  get(): Promise<SettingsDto> {
    return this.settings.get();
  }
}
