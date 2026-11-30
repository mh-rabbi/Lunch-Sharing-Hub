import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface AppSettings {
  mealListingDeadline: string; // HH:mm
  bookingCancellationDeadline: string; // HH:mm
  timezone: string;
  dashboardPollingInterval: number; // ms
}

const DEFAULTS: AppSettings = {
  mealListingDeadline: '13:45',
  bookingCancellationDeadline: '12:00',
  timezone: 'Asia/Dhaka',
  dashboardPollingInterval: 5000,
};

const CACHE_TTL_MS = 60_000;

/** Reads `system_settings` with a short in-memory cache (settings rarely change). */
@Injectable()
export class SettingsService {
  private cache?: { value: AppSettings; expiresAt: number };

  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<AppSettings> {
    if (this.cache && this.cache.expiresAt > Date.now())
      return this.cache.value;

    const rows = await this.prisma.systemSetting.findMany();
    const map = new Map(rows.map((r) => [r.settingKey, r.settingValue]));
    const value: AppSettings = {
      mealListingDeadline:
        map.get('meal_listing_deadline') ?? DEFAULTS.mealListingDeadline,
      bookingCancellationDeadline:
        map.get('booking_cancellation_deadline') ??
        DEFAULTS.bookingCancellationDeadline,
      timezone: map.get('timezone') ?? DEFAULTS.timezone,
      dashboardPollingInterval:
        Number(map.get('dashboard_polling_interval')) ||
        DEFAULTS.dashboardPollingInterval,
    };
    this.cache = { value, expiresAt: Date.now() + CACHE_TTL_MS };
    return value;
  }
}
