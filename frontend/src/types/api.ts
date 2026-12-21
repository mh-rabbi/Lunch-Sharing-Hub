// API types — mirror .project_docs/backend_api_reference.md §2 and §5.
// Date-only fields are 'YYYY-MM-DD' (Dhaka); timestamps are ISO UTC strings.

export type Role = "EMPLOYEE" | "ADMIN";
export type MealStatus = "AVAILABLE" | "BOOKED" | "CANCELLED";
export type BookingStatus = "CONFIRMED" | "CANCELLED";

export interface Person {
  enrollId: string;
  name: string;
}

export interface AuthUser {
  id: string;
  enrollId: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
}
export interface Tokens {
  accessToken: string;
  refreshToken: string;
}
export interface LoginResponse extends Tokens {
  user: AuthUser;
}
export interface MeResponse extends AuthUser {
  pollingInterval: number;
}

export interface Settings {
  mealListingDeadline: string;
  bookingCancellationDeadline: string;
  timezone: string;
  dashboardPollingInterval: number;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
export interface PageQuery {
  page?: number;
  limit?: number;
}
export interface DateRangeQuery extends PageQuery {
  from?: string;
  to?: string;
}

export interface Employee {
  id: string;
  enrollId: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActiveBooking {
  id: string;
  bookedAt: string;
  bookedBy: Person;
}

export interface Meal {
  id: string;
  mealDate: string;
  status: MealStatus;
  createdAt: string;
  owner: Person;
  createdBy: Person;
  booking: ActiveBooking | null;
}
export interface MealDetail extends Meal {
  bookings: {
    id: string;
    status: BookingStatus;
    bookedAt: string;
    cancelledAt: string | null;
    bookedBy: Person;
  }[];
}
export interface MealCounts {
  shared: number;
  available: number;
  booked: number;
}

export interface Booking {
  id: string;
  status: BookingStatus;
  mealDate: string;
  bookedAt: string;
  cancelledAt: string | null;
  cancelledByAdmin: boolean;
  cancelReason: string | null;
  bookedBy: Person;
  meal: { id: string; status: MealStatus; owner: Person };
  cancellable: boolean;
}

export interface DaySummary {
  shared: number;
  booked: number;
  available: number;
  cancelled: number;
}

export interface TodayMeals {
  date: string;
  listingDeadline: string;
  cancellationDeadline: string;
  listingOpen: boolean;
  cancellationOpen: boolean;
  counts: MealCounts;
  meals: Meal[];
}

export interface ActivityItem {
  type: "SHARED" | "BOOKED";
  at: string;
  mealDate: string;
  status: string;
  owner: Person;
  bookedBy: Person | null;
}
export interface EmployeeDashboard {
  date: string;
  user: Person;
  listingDeadline: string;
  cancellationDeadline: string;
  listingOpen: boolean;
  cancellationOpen: boolean;
  counts: MealCounts;
  myShare: Meal | null;
  myBooking: Booking | null;
  recentActivity: ActivityItem[];
}

export interface AdminDashboard {
  date: string;
  employees: { total: number; active: number };
  today: DaySummary;
}

export interface CalendarDay extends DaySummary {
  date: string;
  hasShared: boolean;
  hasBooked: boolean;
}
export interface CalendarMonth {
  month: string;
  days: CalendarDay[];
}
export interface CalendarDate {
  date: string;
  summary: DaySummary;
  meals: Meal[];
  cancelledBookings: Booking[];
}

export interface CounterMeal {
  ownerEnrollId: string;
  ownerName: string;
  bookerEnrollId: string | null;
  bookerName: string | null;
  status: MealStatus;
}
export interface CounterBoard {
  date: string;
  counts: MealCounts;
  meals: CounterMeal[];
}

export interface ImportRowError {
  field: "name" | "email" | "enrollId";
  message: string;
  duplicate?: boolean;
}
export interface ImportRow {
  row: number;
  name: string;
  email: string;
  enrollId: string;
  valid: boolean;
  errors: ImportRowError[];
}
export interface BulkImportResult {
  dryRun: boolean;
  batchId?: string;
  fileName: string;
  totalRows: number;
  validRows: number;
  importedRows: number;
  failedRows: number;
  duplicateRows: number;
  rows: ImportRow[];
}
export interface ImportBatch {
  id: string;
  fileName: string;
  totalRows: number;
  successfulRows: number;
  failedRows: number;
  createdAt: string;
  uploadedBy: Person;
}
export interface ImportBatchDetail extends ImportBatch {
  errors: ImportRow[];
}

export interface DailyReport {
  date: string;
  summary: DaySummary;
  meals: {
    ownerEnrollId: string;
    ownerName: string;
    status: MealStatus;
    listedByEnrollId: string;
    listedByName: string;
    listedAt: string;
    bookerEnrollId: string | null;
    bookerName: string | null;
    bookedAt: string | null;
  }[];
  cancelledBookings: {
    ownerEnrollId: string;
    ownerName: string;
    bookerEnrollId: string;
    bookerName: string;
    status: BookingStatus;
    bookedAt: string;
    cancelledAt: string | null;
    cancelledByAdmin: boolean;
    cancelReason: string | null;
  }[];
}

export const AUDIT_ACTIONS = [
  "EMPLOYEE_CREATED",
  "EMPLOYEE_UPDATED",
  "EMPLOYEE_STATUS_CHANGED",
  "BULK_IMPORT",
  "ADMIN_MEAL_LISTED",
  "ADMIN_BOOKING",
  "ADMIN_BOOKING_CANCELLED",
  "PASSWORD_CHANGED",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: unknown;
  createdAt: string;
  actor: Person;
}
