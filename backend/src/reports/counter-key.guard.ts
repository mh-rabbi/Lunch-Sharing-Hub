import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'crypto';
import { Request } from 'express';

export const COUNTER_KEY_HEADER = 'x-counter-key';

/** Lunch counter screen auth: shared key via `x-counter-key` header or `?key=` query. */
@Injectable()
export class CounterKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const header = req.headers[COUNTER_KEY_HEADER];
    const provided =
      (typeof header === 'string' && header) ||
      (typeof req.query.key === 'string' && req.query.key) ||
      '';
    const expected = this.config.getOrThrow<string>('COUNTER_ACCESS_KEY');
    // Compare fixed-length digests in constant time.
    const digest = (s: string) => createHash('sha256').update(s).digest();
    if (!provided || !timingSafeEqual(digest(provided), digest(expected))) {
      throw new UnauthorizedException({
        code: 'INVALID_COUNTER_KEY',
        message: 'A valid counter access key is required.',
      });
    }
    return true;
  }
}
