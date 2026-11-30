import { Role } from '@prisma/client';

/** Authenticated user attached to `req.user` by JwtStrategy. */
export interface AuthUser {
  id: string;
  enrollId: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
}

/** JWT payload. `tv` = employee.tokenVersion at issue time. */
export interface JwtPayload {
  sub: string;
  role: Role;
  tv: number;
}
