import { Prisma } from '@prisma/client';

/** Shared by manual creation and bulk import so both apply identical rules. */
export const ENROLL_ID_REGEX = /^[A-Za-z0-9_-]{1,20}$/;
export const ENROLL_ID_MESSAGE =
  'Enroll ID must be 1-20 characters (letters, numbers, - or _).';
export const NAME_MAX = 100;
export const EMAIL_MAX = 254;

/** Public employee fields — never select passwordHash or tokenVersion. */
export const EMPLOYEE_SELECT = {
  id: true,
  enrollId: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  mustChangePassword: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.EmployeeSelect;
