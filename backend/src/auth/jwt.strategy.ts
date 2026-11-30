import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthUser, JwtPayload } from '../common/types/auth-user';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  /** Loads the employee on every request so deactivation/logout take effect immediately. */
  async validate(payload: JwtPayload): Promise<AuthUser> {
    const employee = await this.prisma.employee.findUnique({
      where: { id: payload.sub },
    });
    if (
      !employee ||
      !employee.isActive ||
      employee.tokenVersion !== payload.tv
    ) {
      throw new UnauthorizedException({
        code: 'SESSION_EXPIRED',
        message: 'Your session is no longer valid. Please sign in again.',
      });
    }
    return {
      id: employee.id,
      enrollId: employee.enrollId,
      name: employee.name,
      email: employee.email,
      role: employee.role,
      mustChangePassword: employee.mustChangePassword,
    };
  }
}
