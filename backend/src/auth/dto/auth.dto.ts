import { Role } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import {
  PASSWORD_REGEX,
  PASSWORD_RULE_MESSAGE,
} from '../../common/utils/password.util';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class LoginDto {
  /** @example "1025" */
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  enrollId!: string;

  /** @example "Lsh@1234" */
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password!: string;
}

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;

  /** 8-64 chars, upper + lower + digit + symbol. */
  @IsString()
  @Matches(PASSWORD_REGEX, { message: PASSWORD_RULE_MESSAGE })
  newPassword!: string;

  @IsString()
  @IsNotEmpty()
  confirmPassword!: string;
}

// ---- Response shapes (documented in Swagger) ----

export class AuthUserDto {
  id!: string;
  enrollId!: string;
  name!: string;
  email!: string;
  role!: Role;
  mustChangePassword!: boolean;
}

export class TokensDto {
  accessToken!: string;
  refreshToken!: string;
}

export class LoginResponseDto extends TokensDto {
  user!: AuthUserDto;
}

export class MeResponseDto extends AuthUserDto {
  /** Dashboard polling interval in ms (from system settings). */
  pollingInterval!: number;
}
