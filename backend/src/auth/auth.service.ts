import {
  BadRequestException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { Employee } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { AuthUser, JwtPayload } from '../common/types/auth-user';
import { hashPassword, verifyPassword } from '../common/utils/password.util';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import {
  AuthUserDto,
  ChangePasswordDto,
  LoginDto,
  LoginResponseDto,
  MeResponseDto,
  TokensDto,
} from './dto/auth.dto';

const INVALID_CREDENTIALS = {
  code: 'INVALID_CREDENTIALS',
  message: 'Invalid Enroll ID or password.',
};
const INVALID_REFRESH = {
  code: 'INVALID_REFRESH_TOKEN',
  message: 'Refresh token is invalid or expired. Please sign in again.',
};

type Expiry = JwtSignOptions['expiresIn'];

@Injectable()
export class AuthService implements OnModuleInit {
  /** Used to equalize timing when the Enroll ID doesn't exist. */
  private dummyHash = '';

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
  ) {}

  async onModuleInit() {
    this.dummyHash = await hashPassword('dummy-password-for-timing');
  }

  async login(dto: LoginDto): Promise<LoginResponseDto> {
    const employee = await this.prisma.employee.findUnique({
      where: { enrollId: dto.enrollId },
    });
    const valid = await verifyPassword(
      employee?.passwordHash ?? this.dummyHash,
      dto.password,
    );
    if (!employee || !valid) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    if (!employee.isActive) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_INACTIVE',
        message: 'Your account is inactive. Please contact an administrator.',
      });
    }
    return { ...(await this.issueTokens(employee)), user: toUser(employee) };
  }

  async refresh(refreshToken: string): Promise<TokensDto> {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException(INVALID_REFRESH);
    }
    const employee = await this.prisma.employee.findUnique({
      where: { id: payload.sub },
    });
    if (
      !employee ||
      !employee.isActive ||
      employee.tokenVersion !== payload.tv
    ) {
      throw new UnauthorizedException(INVALID_REFRESH);
    }
    return this.issueTokens(employee);
  }

  /** Ends all sessions of the user by bumping tokenVersion. */
  async logout(userId: string): Promise<void> {
    await this.prisma.employee.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });
  }

  async me(user: AuthUser): Promise<MeResponseDto> {
    const { dashboardPollingInterval } = await this.settings.get();
    return { ...user, pollingInterval: dashboardPollingInterval };
  }

  async changePassword(
    user: AuthUser,
    dto: ChangePasswordDto,
  ): Promise<LoginResponseDto> {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException({
        code: 'PASSWORD_MISMATCH',
        message: 'New password and confirmation do not match.',
      });
    }
    const employee = await this.prisma.employee.findUniqueOrThrow({
      where: { id: user.id },
    });
    if (!(await verifyPassword(employee.passwordHash, dto.currentPassword))) {
      throw new BadRequestException({
        code: 'INVALID_CURRENT_PASSWORD',
        message: 'Current password is incorrect.',
      });
    }
    if (dto.newPassword === dto.currentPassword) {
      throw new BadRequestException({
        code: 'PASSWORD_REUSE',
        message: 'New password must be different from the current password.',
      });
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.employee.update({
        where: { id: user.id },
        data: {
          passwordHash: await hashPassword(dto.newPassword),
          mustChangePassword: false,
          tokenVersion: { increment: 1 }, // invalidates all other sessions
        },
      });
      await this.audit.log(
        {
          actorId: user.id,
          action: 'PASSWORD_CHANGED',
          entityType: 'employee',
          entityId: user.id,
        },
        tx,
      );
      return result;
    });

    return { ...(await this.issueTokens(updated)), user: toUser(updated) };
  }

  private async issueTokens(employee: Employee): Promise<TokensDto> {
    const payload: JwtPayload = {
      sub: employee.id,
      role: employee.role,
      tv: employee.tokenVersion,
    };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.config.getOrThrow<string>('JWT_ACCESS_TTL') as Expiry,
      }),
      this.jwt.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.config.getOrThrow<string>('JWT_REFRESH_TTL') as Expiry,
      }),
    ]);
    return { accessToken, refreshToken };
  }
}

function toUser(e: Employee): AuthUserDto {
  return {
    id: e.id,
    enrollId: e.enrollId,
    name: e.name,
    email: e.email,
    role: e.role,
    mustChangePassword: e.mustChangePassword,
  };
}
