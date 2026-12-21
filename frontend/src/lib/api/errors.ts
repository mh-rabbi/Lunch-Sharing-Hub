import { ApiError } from "./client";

// UI copy per backend error `code` (backend_api_reference.md §9).
// Sentence case, plain verbs, tells the user what to do next.
const MESSAGES: Record<string, string> = {
  // network / generic
  NETWORK_ERROR: "Can't reach the server. Check your connection and try again.",
  VALIDATION_ERROR: "Some details aren't valid. Check the form and try again.",
  BAD_REQUEST: "That request wasn't valid. Refresh and try again.",
  UNAUTHORIZED: "Your session has ended. Sign in again.",
  SESSION_EXPIRED: "Your session has ended. Sign in again.",
  FORBIDDEN: "You don't have access to that.",
  NOT_FOUND: "We couldn't find that.",
  CONFLICT: "That changed while you were looking. Refresh and try again.",
  TOO_MANY_REQUESTS: "Too many attempts. Wait a minute and try again.",
  INTERNAL_ERROR: "Something went wrong on our side. Try again.",
  SERVICE_UNAVAILABLE: "The server is unavailable. Try again shortly.",
  DB_DOWN: "The server is unavailable. Try again shortly.",

  // auth
  INVALID_CREDENTIALS: "Enroll ID or password is incorrect.",
  ACCOUNT_INACTIVE: "This account is inactive. Ask an admin for access.",
  INVALID_REFRESH_TOKEN: "Your session has ended. Sign in again.",
  PASSWORD_CHANGE_REQUIRED: "Choose a new password to continue.",
  PASSWORD_MISMATCH: "Passwords don't match.",
  INVALID_CURRENT_PASSWORD: "Current password is incorrect.",
  PASSWORD_REUSE: "Choose a password different from your current one.",

  // meals
  LISTING_CLOSED: "Meals can only be shared before the deadline.",
  ALREADY_SHARED_TODAY: "This meal is already shared today.",
  EMPLOYEE_INACTIVE: "This employee is inactive.",
  MEAL_NOT_FOUND: "That meal no longer exists. List refreshed.",

  // bookings
  MEAL_NOT_TODAY: "That meal isn't for today. List refreshed.",
  BOOKING_CLOSED: "Booking is closed for today.",
  CANNOT_BOOK_OWN_MEAL: "You can't book your own meal.",
  MEAL_NOT_AVAILABLE: "Someone booked it first.",
  ALREADY_BOOKED_TODAY: "You already booked a meal today.",
  BOOKING_NOT_FOUND: "That booking no longer exists.",
  NOT_YOUR_BOOKING: "You can only cancel your own booking.",
  CANCELLATION_CLOSED:
    "Cancellation closed at 12:00 PM. Ask an admin if you can't collect.",
  BOOKING_NOT_TODAY: "Only today's bookings can be cancelled.",
  BOOKING_NOT_ACTIVE: "This booking is already cancelled.",

  // calendar
  INVALID_DATE: "That date isn't valid.",

  // admin · employees
  EMPLOYEE_NOT_FOUND: "That employee no longer exists.",
  DUPLICATE_ENROLL_ID: "This Enroll ID is already in use.",
  DUPLICATE_EMAIL: "This email is already in use.",
  CANNOT_DEACTIVATE_SELF: "You can't deactivate your own account.",
  INVALID_IMPORT_FILE:
    "This file can't be imported. Use the template columns: Employee Name, Email, Enroll.",
  PAYLOAD_TOO_LARGE: "This file is larger than 1 MB.",
  IMPORT_NOT_FOUND: "That import no longer exists.",

  // counter
  INVALID_COUNTER_KEY: "This counter link isn't valid.",
};

const FALLBACK = "Something went wrong. Try again.";

/** User-facing sentence for any thrown value. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return MESSAGES[error.code] ?? FALLBACK;
  return FALLBACK;
}

/** Error code of a thrown value, if it came from the API. */
export const errorCode = (error: unknown): string | undefined =>
  error instanceof ApiError ? error.code : undefined;

/** UI copy for a specific error code. */
export const messageFor = (code: string): string => MESSAGES[code] ?? FALLBACK;
