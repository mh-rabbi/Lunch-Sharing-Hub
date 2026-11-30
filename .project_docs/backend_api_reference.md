# LunchShare Backend — API Reference (for Frontend)

> Source of truth for frontend planning/implementation. Derived from `backend/src` (NestJS 11). If code and this doc disagree, code wins — update this doc.
> Live schema: Swagger UI at `{API_ORIGIN}/api/docs` (when `SWAGGER_ENABLED=true`).

---

## 1. Global Conventions

| Item | Value |
|---|---|
| Base URL | `{API_ORIGIN}/api/v1` (local: `http://localhost:3000/api/v1`) |
| Content type | `application/json` (except file upload / CSV downloads) |
| Auth | `Authorization: Bearer <accessToken>` on every route unless marked **Public** |
| CORS | Origin must be in backend `CORS_ORIGIN` (local frontend: `http://localhost:3001`) |
| Timezone | All business dates/deadlines are **Asia/Dhaka** (UTC+6, no DST) |
| Date-only fields | `YYYY-MM-DD` strings (e.g. `mealDate`, `date`), already in Dhaka time — display as-is, **do not** convert with `new Date()` |
| Timestamps | ISO-8601 UTC strings (e.g. `createdAt`, `bookedAt`, `cancelledAt`) — format in `Asia/Dhaka` for display |
| Time-of-day | `HH:mm` strings (deadlines) |
| IDs | UUID v4 strings. Invalid UUID in path → `400` |
| Body validation | Unknown fields are **rejected** (`400 VALIDATION_ERROR`). Send only documented fields |
| Privacy | Meal/booking/counter responses expose people only as `{ enrollId, name }` |

### 1.1 Error shape (every error)
```json
{ "statusCode": 409, "code": "MEAL_NOT_AVAILABLE", "message": "This meal has already been booked." }
```
- `code`: stable machine-readable string — **branch UI logic on `code`, not `message`**.
- `message`: human-readable; for validation errors it is a **string array**:
```json
{ "statusCode": 400, "code": "VALIDATION_ERROR", "message": ["enrollId should not be empty"] }
```
- Generic codes by status: `400 BAD_REQUEST`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `413 PAYLOAD_TOO_LARGE`, `429 TOO_MANY_REQUESTS`, `500 INTERNAL_ERROR`, `503 SERVICE_UNAVAILABLE`.

### 1.2 Pagination (list endpoints)
Query: `page` (int ≥ 1, default `1`), `limit` (int 1–100, default `20`).
Response:
```ts
interface Paginated<T> { data: T[]; total: number; page: number; limit: number }
```
Date-range lists also accept `from` / `to` (`YYYY-MM-DD`, inclusive, real calendar dates only).

### 1.3 Access levels used below
| Tag | Meaning |
|---|---|
| **Public** | No token needed |
| **Auth** | Any logged-in user (EMPLOYEE or ADMIN) whose `mustChangePassword` is `false` |
| **Auth\*** | Any logged-in user, **even if** `mustChangePassword` is `true` |
| **Admin** | Role `ADMIN` only (also requires `mustChangePassword=false`) |
| **Counter key** | `x-counter-key: <key>` header or `?key=<key>` query; no JWT |

---

## 2. Shared Types (TypeScript)

```ts
type Role = 'EMPLOYEE' | 'ADMIN';
type MealStatus = 'AVAILABLE' | 'BOOKED' | 'CANCELLED'; // CANCELLED is reserved; not produced by current flows
type BookingStatus = 'CONFIRMED' | 'CANCELLED';

interface Person { enrollId: string; name: string }

interface AuthUser {
  id: string; enrollId: string; name: string; email: string;
  role: Role; mustChangePassword: boolean;
}
interface Tokens { accessToken: string; refreshToken: string }
interface LoginResponse extends Tokens { user: AuthUser }
interface MeResponse extends AuthUser { pollingInterval: number } // ms

interface Employee {
  id: string; enrollId: string; name: string; email: string; role: Role;
  isActive: boolean; mustChangePassword: boolean;
  createdAt: string; updatedAt: string;
}

interface ActiveBooking { id: string; bookedAt: string; bookedBy: Person }

interface Meal {
  id: string;
  mealDate: string;            // YYYY-MM-DD
  status: MealStatus;
  createdAt: string;           // listing time
  owner: Person;               // counter serves by owner.enrollId
  createdBy: Person;           // owner, or the admin who listed it
  booking: ActiveBooking | null; // current CONFIRMED booking
}
interface MealDetail extends Meal {
  bookings: { id: string; status: BookingStatus; bookedAt: string; cancelledAt: string | null; bookedBy: Person }[]; // all, oldest first
}
interface MealCounts { shared: number; available: number; booked: number }

interface Booking {
  id: string;
  status: BookingStatus;
  mealDate: string;            // YYYY-MM-DD
  bookedAt: string;
  cancelledAt: string | null;
  cancelledByAdmin: boolean;
  cancelReason: string | null; // set only on admin cancellation
  bookedBy: Person;
  meal: { id: string; status: MealStatus; owner: Person };
  cancellable: boolean;        // server-computed: CONFIRMED && today && before cancellation deadline
}

interface DaySummary { shared: number; booked: number; available: number; cancelled: number }
```

---

## 3. Business Rules the UI Must Reflect

Backend enforces all of these; the UI should pre-disable actions using server-provided flags (`listingOpen`, `cancellationOpen`, `cancellable`) and still handle the error codes.

1. **Today only.** Sharing and booking apply to the current Dhaka date. The client never sends a date.
2. **Listing + booking deadline:** before `mealListingDeadline` (default `13:45`).
3. **Cancellation deadline:** before `bookingCancellationDeadline` (default `12:00`, exclusive), only on the meal day, only by the booker.
4. One share per owner per day. **No un-share** (owner cannot withdraw a listing).
5. One active booking per employee per day; one active booking per meal; cannot book own meal. Admins follow the same booking rules.
6. Cancelling a booking returns the meal to `AVAILABLE` (owner unchanged).
7. Admin can list a meal for an employee (employee stays owner) and cancel any of **today's** bookings ignoring the noon cutoff (reason required).
8. No signup. New accounts get a default password and `mustChangePassword=true` → user must change it before using anything else.
9. Booking races: the loser receives `409 MEAL_NOT_AVAILABLE` → refresh the list and show a toast.

---

## 4. Authentication Flow

```
Login ──► store tokens + user
  │ user.mustChangePassword ? ──► force /change-password screen (only Auth* routes work)
  ▼
Normal app ──► any 401 on a protected call ──► POST /auth/refresh once
                    ├─ success → retry original request with new accessToken
                    └─ fail (401 INVALID_REFRESH_TOKEN) → clear tokens → /login
```
- Access token TTL **15 min**, refresh token TTL **7 days** (env-configurable). Refresh tokens are reusable until the session is killed.
- Sessions are killed server-side (both tokens invalid immediately) on: logout, password change (other sessions), account deactivation.
- `403 PASSWORD_CHANGE_REQUIRED` on any route ⇒ redirect to change-password screen.
- Expired/invalid access token ⇒ `401 UNAUTHORIZED`; killed session/inactive account ⇒ `401 SESSION_EXPIRED`. Treat both as "try refresh once".
- Serialize refresh calls (single in-flight refresh shared by concurrent 401s).
- Route guarding by role: `user.role === 'ADMIN'` unlocks admin screens. Non-admin calling admin routes ⇒ `403 FORBIDDEN`.

---

## 5. Endpoints

### 5.1 Health & Settings

#### `GET /health` — Public
`200 { "status": "ok", "db": "up" }` · `503 DB_DOWN`.

#### `GET /settings` — Public
Business settings (cached 60 s server-side). Use on login page / counter / for polling interval.
```json
{ "mealListingDeadline": "13:45", "bookingCancellationDeadline": "12:00", "timezone": "Asia/Dhaka", "dashboardPollingInterval": 5000 }
```

---

### 5.2 Auth — `/auth`

#### `POST /auth/login` — Public · rate-limited 5 req/min/IP
Body:
```json
{ "enrollId": "1025", "password": "Lsh@1234" }
```
- `enrollId`: string (number also accepted), trimmed, ≤ 50. `password`: ≤ 128.

`200 LoginResponse`.
Errors: `401 INVALID_CREDENTIALS` (generic — don't reveal which field), `401 ACCOUNT_INACTIVE`, `429 TOO_MANY_REQUESTS`, `400 VALIDATION_ERROR`.

#### `POST /auth/refresh` — Public
Body `{ "refreshToken": "<jwt>" }` → `200 Tokens` (new pair; replace both).
Errors: `401 INVALID_REFRESH_TOKEN`.

#### `POST /auth/logout` — Auth\*
No body → `204`. Ends **all** sessions of the user. Clear local tokens regardless of result.

#### `GET /auth/me` — Auth\*
`200 MeResponse`. Use on app load to restore session and read `pollingInterval` (ms).

#### `PATCH /auth/change-password` — Auth\*
Body:
```json
{ "currentPassword": "Lsh@1234", "newPassword": "N3w@Pass", "confirmPassword": "N3w@Pass" }
```
- `newPassword`: 8–64 chars, must include upper, lower, digit, symbol. Regex: `^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$`

`200 LoginResponse` — **replace stored tokens** (old ones are invalidated); `user.mustChangePassword` is now `false`.
Errors: `400 VALIDATION_ERROR` (weak password), `400 PASSWORD_MISMATCH`, `400 INVALID_CURRENT_PASSWORD`, `400 PASSWORD_REUSE`.

---

### 5.3 Meals — `/meals` (Auth)

#### `POST /meals/share`
Share **my own** meal for today. No body.
`201 Meal` (status `AVAILABLE`).
Errors: `400 LISTING_CLOSED`, `409 ALREADY_SHARED_TODAY`.

#### `GET /meals/today` — **poll this** (every `pollingInterval` ms)
```ts
interface TodayMeals {
  date: string;                  // today, YYYY-MM-DD
  listingDeadline: string;       // HH:mm (also the booking deadline)
  cancellationDeadline: string;  // HH:mm
  listingOpen: boolean;          // share + book allowed now
  cancellationOpen: boolean;     // cancel allowed now
  counts: MealCounts;
  meals: Meal[];                 // AVAILABLE first, then BOOKED; oldest listing first
}
```
UI: "Book" button enabled when `listingOpen && meal.status==='AVAILABLE' && meal.owner.enrollId !== me.enrollId` and I have no active booking today.

#### `GET /meals/my-shares`
My sharing history. Query: `page, limit, from, to, status?: MealStatus` → `200 Paginated<Meal>` (newest date first).

#### `GET /meals/history`
All listings org-wide. Same query/response as `my-shares`.

#### `GET /meals/:id`
`200 MealDetail` (includes cancelled bookings). Errors: `404 MEAL_NOT_FOUND`.

---

### 5.4 Bookings — `/bookings` (Auth)

#### `POST /bookings`
Body `{ "mealShareId": "<uuid>" }` (id from `/meals/today`).
`201 Booking`.
Errors (checked in this order):
| Status | code | UI handling |
|---|---|---|
| 404 | `MEAL_NOT_FOUND` | refresh list |
| 400 | `MEAL_NOT_TODAY` | refresh list |
| 400 | `BOOKING_CLOSED` | disable booking |
| 400 | `CANNOT_BOOK_OWN_MEAL` | hide Book on own meal |
| 409 | `MEAL_NOT_AVAILABLE` | "Someone booked it first" + refresh |
| 409 | `ALREADY_BOOKED_TODAY` | "You already booked today" |

#### `GET /bookings/my`
My bookings (all statuses). Query: `page, limit, from, to, status?: BookingStatus` → `200 Paginated<Booking>` (newest first).

#### `GET /bookings/history`
All bookings org-wide. Same query/response.

#### `POST /bookings/:id/cancel`
Cancel my own booking. No body. `200 Booking` (status `CANCELLED`; meal returns to `AVAILABLE`).
Show button only when `booking.cancellable === true`.
Errors: `404 BOOKING_NOT_FOUND`, `403 NOT_YOUR_BOOKING`, `400 CANCELLATION_CLOSED`, `400 BOOKING_NOT_ACTIVE` (already cancelled).

---

### 5.5 Calendar — `/calendar` (Auth)

#### `GET /calendar?month=YYYY-MM`
`month` optional (default current Dhaka month). Invalid → `400 VALIDATION_ERROR`.
```ts
interface CalendarMonth {
  month: string; // YYYY-MM
  days: (DaySummary & {
    date: string;       // every day of month, in order (zeros included)
    hasShared: boolean; // ORANGE indicator
    hasBooked: boolean; // GREEN indicator (cancelled-only days are NOT green)
  })[];
}
```

#### `GET /calendar/:date` (`YYYY-MM-DD`)
```ts
interface CalendarDate {
  date: string;
  summary: DaySummary;
  meals: Meal[];               // owner + active booker
  cancelledBookings: Booking[]; // history of cancellations that day
}
```
Errors: `400 INVALID_DATE`.

---

### 5.6 Dashboards & Counter

#### `GET /dashboard/me` — Auth · poll
```ts
interface EmployeeDashboard {
  date: string;
  user: Person;
  listingDeadline: string; cancellationDeadline: string;
  listingOpen: boolean; cancellationOpen: boolean;
  counts: MealCounts;            // org-wide today
  myShare: Meal | null;          // my listing today (with booker)
  myBooking: Booking | null;     // my CONFIRMED booking today
  recentActivity: {
    type: 'SHARED' | 'BOOKED';   // SHARED = I shared; BOOKED = I booked someone's
    at: string;
    mealDate: string;
    status: string;              // MealStatus (SHARED) or BookingStatus (BOOKED)
    owner: Person;
    bookedBy: Person | null;
  }[];                           // latest 10, newest first
}
```
UI: "Share my meal" enabled when `listingOpen && !myShare`. Today's meal list comes from `/meals/today` (poll both).

#### `GET /admin/dashboard` — Admin
```json
{ "date": "2026-11-30", "employees": { "total": 45, "active": 44 }, "today": { "shared": 6, "booked": 4, "available": 2, "cancelled": 1 } }
```

#### `GET /counter/today` — Counter key (no JWT) · poll every ~5 s
Auth: header `x-counter-key: <key>` or bookmarkable `?key=<key>`.
```ts
interface CounterBoard {
  date: string;
  counts: MealCounts;
  meals: { ownerEnrollId: string; ownerName: string; bookerEnrollId: string | null; bookerName: string | null; status: MealStatus }[];
  // sorted by ownerEnrollId (numeric-aware). Serve meal against OWNER enroll ID.
}
```
Errors: `401 INVALID_COUNTER_KEY`. Read-only, fullscreen-friendly page; no login UI.

---

### 5.7 Admin · Employees — `/admin/employees` (Admin)

#### `GET /admin/employees`
Query: `page, limit, search?` (partial, case-insensitive on enrollId/name/email, ≤100), `isActive?` (`true|false`).
`200 Paginated<Employee>` sorted by `enrollId` asc.

#### `POST /admin/employees`
Body:
```json
{ "name": "Employee A", "email": "employee.a@neoscoder.com", "enrollId": "1025" }
```
- `name` 1–100 · `email` valid, ≤254, stored lowercase · `enrollId` 1–20 chars `[A-Za-z0-9_-]`.

`201 Employee` (default password, `mustChangePassword=true`). Errors: `409 DUPLICATE_ENROLL_ID`, `409 DUPLICATE_EMAIL`, `400 VALIDATION_ERROR`.
No password field exists anywhere in admin UI.

#### `PATCH /admin/employees/:id`
Body: any subset of `{ name, email, enrollId }` (same rules). `200 Employee`.
Errors: `404 EMPLOYEE_NOT_FOUND`, `409 DUPLICATE_ENROLL_ID`, `409 DUPLICATE_EMAIL`.

#### `PATCH /admin/employees/:id/status`
Body `{ "isActive": false }` → `200 Employee`. Deactivation logs the user out immediately.
Errors: `400 CANNOT_DEACTIVATE_SELF`, `404 EMPLOYEE_NOT_FOUND`.

#### `GET /admin/employees/import-template`
Downloads `employee-import-template.csv` (header row only: `Employee Name,Email,Enroll`).

#### `POST /admin/employees/bulk-import?dryRun=true|false`
`multipart/form-data`, field **`file`** (`.csv` or `.xlsx`, ≤ 1 MB, ≤ 1000 data rows). Headers matched case-insensitively, any order, extra columns ignored.
Recommended UX: upload with `dryRun=true` → show preview table → confirm → re-upload same file with `dryRun=false`.
```ts
interface BulkImportResult {
  dryRun: boolean;
  batchId?: string;      // only when dryRun=false
  fileName: string;
  totalRows: number;
  validRows: number;
  importedRows: number;  // 0 on dry run
  failedRows: number;
  duplicateRows: number;
  rows: ImportRow[];
}
interface ImportRow {
  row: number;           // row number in file (header = 1)
  name: string; email: string; enrollId: string;
  valid: boolean;
  errors: { field: 'name' | 'email' | 'enrollId'; message: string; duplicate?: boolean }[];
}
```
Invalid rows never block valid ones; existing employees are never overwritten.
Errors: `400 INVALID_IMPORT_FILE` (no file, wrong type, empty, bad headers, too many rows, malformed), `413 PAYLOAD_TOO_LARGE`.

#### `GET /admin/employees/imports`
Import history (latest 100, newest first):
```ts
interface ImportBatch { id: string; fileName: string; totalRows: number; successfulRows: number; failedRows: number; createdAt: string; uploadedBy: Person }
```

#### `GET /admin/employees/imports/:id`
`200 ImportBatch & { errors: ImportRow[] }` (failed rows only). Errors: `404 IMPORT_NOT_FOUND`.

#### `GET /admin/employees/imports/:id/errors.csv`
Downloads failed rows CSV (`Row,Employee Name,Email,Enroll,Errors`).

---

### 5.8 Admin · Meals — `/admin/meals` (Admin)

#### `GET /admin/meals`
Query: `page, limit, from, to, status?: MealStatus, ownerEnrollId?` (exact) → `200 Paginated<Meal>`.

#### `POST /admin/meals/share`
List today's meal on behalf of an employee. Body `{ "ownerId": "<employee uuid>" }` (from `/admin/employees`).
`201 Meal` (`owner` = employee, `createdBy` = admin). Audited.
Errors: `404 EMPLOYEE_NOT_FOUND`, `400 EMPLOYEE_INACTIVE`, `400 LISTING_CLOSED`, `409 ALREADY_SHARED_TODAY`.

---

### 5.9 Admin · Bookings — `/admin/bookings` (Admin)

#### `GET /admin/bookings`
Query: `page, limit, from, to, status?: BookingStatus, bookerEnrollId?, ownerEnrollId?` (exact) → `200 Paginated<Booking>`.

#### `POST /admin/bookings/:id/cancel`
Body `{ "reason": "Employee left early" }` (trimmed, 3–500 chars). Ignores the 12:00 cutoff; today's bookings only.
`200 Booking` (`cancelledByAdmin: true`, `cancelReason` set). Audited.
Errors: `404 BOOKING_NOT_FOUND`, `400 BOOKING_NOT_TODAY`, `400 BOOKING_NOT_ACTIVE`.

---

### 5.10 Admin · Reports — `/admin/reports` (Admin)

#### `GET /admin/reports/daily?date=YYYY-MM-DD&format=json|csv`
`date` default today; `format` default `json`.
```ts
interface DailyReport {
  date: string;
  summary: DaySummary;
  meals: { ownerEnrollId: string; ownerName: string; status: MealStatus; listedByEnrollId: string; listedByName: string; listedAt: string; bookerEnrollId: string | null; bookerName: string | null; bookedAt: string | null }[];
  cancelledBookings: { ownerEnrollId: string; ownerName: string; bookerEnrollId: string; bookerName: string; status: BookingStatus; bookedAt: string; cancelledAt: string | null; cancelledByAdmin: boolean; cancelReason: string | null }[];
}
```
`format=csv` → file download `lunchshare-daily-YYYY-MM-DD.csv` (Dhaka local times).

---

### 5.11 Admin · Audit Logs — `/admin/audit-logs` (Admin)

#### `GET /admin/audit-logs`
Query: `page, limit, from, to` (Dhaka days on `createdAt`), `action?`, `actorEnrollId?` (exact).
`action` ∈ `EMPLOYEE_CREATED | EMPLOYEE_UPDATED | EMPLOYEE_STATUS_CHANGED | BULK_IMPORT | ADMIN_MEAL_LISTED | ADMIN_BOOKING | ADMIN_BOOKING_CANCELLED | PASSWORD_CHANGED`.
```ts
interface AuditLog { id: string; action: string; entityType: string; entityId: string | null; metadata: unknown; createdAt: string; actor: Person }
```
→ `200 Paginated<AuditLog>` newest first. Render `metadata` as key/value JSON.

---

## 6. File Downloads (CSV)

CSV endpoints require the Bearer header, so a plain `<a href>` will not work. Fetch with auth → `blob()` → object URL → trigger download. Use the filename from `Content-Disposition`.

| Endpoint | Filename |
|---|---|
| `GET /admin/employees/import-template` | `employee-import-template.csv` |
| `GET /admin/employees/imports/:id/errors.csv` | `import-<id>-errors.csv` |
| `GET /admin/reports/daily?format=csv` | `lunchshare-daily-<date>.csv` |

---

## 7. Polling & Real-time

No websockets. Poll with TanStack Query `refetchInterval = pollingInterval` (from `/auth/me` or `/settings`, default 5000 ms):
- Employee: `/meals/today`, `/dashboard/me`
- Admin: `/admin/dashboard`, `/meals/today`
- Counter: `/counter/today`

After any mutation (share, book, cancel, admin actions) invalidate: `meals/today`, `dashboard/me`, `admin/dashboard`, `calendar`, relevant history lists. Pause polling when tab is hidden.

---

## 8. Screen → Endpoint Map

| Screen | Role | Endpoints |
|---|---|---|
| Login | Public | `POST /auth/login`, `GET /settings` |
| Change password (forced/voluntary) | Auth\* | `PATCH /auth/change-password` |
| App bootstrap / header | Auth\* | `GET /auth/me`, `POST /auth/logout` |
| Employee dashboard | Auth | `GET /dashboard/me`, `GET /meals/today`, `POST /meals/share`, `POST /bookings`, `POST /bookings/:id/cancel` |
| Today's meals | Auth | `GET /meals/today`, `POST /bookings` |
| Meal detail | Auth | `GET /meals/:id` |
| My shares / My bookings | Auth | `GET /meals/my-shares`, `GET /bookings/my` |
| History (org-wide) | Auth | `GET /meals/history`, `GET /bookings/history` |
| Calendar | Auth | `GET /calendar?month=`, `GET /calendar/:date` |
| Admin dashboard | Admin | `GET /admin/dashboard`, `GET /meals/today` |
| Employees | Admin | `GET/POST /admin/employees`, `PATCH /admin/employees/:id`, `PATCH /admin/employees/:id/status` |
| Bulk import | Admin | `GET …/import-template`, `POST …/bulk-import?dryRun=`, `GET …/imports`, `GET …/imports/:id`, `GET …/imports/:id/errors.csv` |
| Admin meals | Admin | `GET /admin/meals`, `POST /admin/meals/share` |
| Admin bookings | Admin | `GET /admin/bookings`, `POST /admin/bookings/:id/cancel` |
| Reports | Admin | `GET /admin/reports/daily` |
| Audit logs | Admin | `GET /admin/audit-logs` |
| Lunch counter board | Counter key | `GET /counter/today` |

---

## 9. Error Code Index

| Code | Status | Endpoint(s) |
|---|---|---|
| `VALIDATION_ERROR` | 400 | any body/query validation (message is `string[]`) |
| `INVALID_DATE` | 400 | `GET /calendar/:date` |
| `INVALID_CREDENTIALS` | 401 | login |
| `ACCOUNT_INACTIVE` | 401 | login |
| `INVALID_REFRESH_TOKEN` | 401 | refresh |
| `UNAUTHORIZED` | 401 | missing/expired access token |
| `SESSION_EXPIRED` | 401 | session killed / account deactivated |
| `INVALID_COUNTER_KEY` | 401 | counter |
| `PASSWORD_CHANGE_REQUIRED` | 403 | any non-Auth\* route while `mustChangePassword` |
| `FORBIDDEN` | 403 | admin route as employee |
| `PASSWORD_MISMATCH` / `INVALID_CURRENT_PASSWORD` / `PASSWORD_REUSE` | 400 | change-password |
| `LISTING_CLOSED` | 400 | share (own/admin) |
| `ALREADY_SHARED_TODAY` | 409 | share (own/admin) |
| `EMPLOYEE_INACTIVE` | 400 | admin share |
| `MEAL_NOT_FOUND` | 404 | meal detail, book |
| `MEAL_NOT_TODAY` / `BOOKING_CLOSED` / `CANNOT_BOOK_OWN_MEAL` | 400 | book |
| `MEAL_NOT_AVAILABLE` / `ALREADY_BOOKED_TODAY` | 409 | book |
| `BOOKING_NOT_FOUND` | 404 | cancel (own/admin) |
| `NOT_YOUR_BOOKING` | 403 | own cancel |
| `CANCELLATION_CLOSED` | 400 | own cancel |
| `BOOKING_NOT_TODAY` | 400 | admin cancel |
| `BOOKING_NOT_ACTIVE` | 400 | cancel (own/admin) |
| `EMPLOYEE_NOT_FOUND` | 404 | admin employees, admin share |
| `DUPLICATE_ENROLL_ID` / `DUPLICATE_EMAIL` | 409 | create/update employee |
| `CANNOT_DEACTIVATE_SELF` | 400 | employee status |
| `INVALID_IMPORT_FILE` | 400 | bulk import |
| `PAYLOAD_TOO_LARGE` | 413 | bulk import > 1 MB |
| `IMPORT_NOT_FOUND` | 404 | import detail / errors.csv |
| `TOO_MANY_REQUESTS` | 429 | login throttle |
| `DB_DOWN` | 503 | health |
| `INTERNAL_ERROR` | 500 | unexpected |
