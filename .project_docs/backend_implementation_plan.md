# LunchShare Backend — Phase-wise Implementation Plan

> Source of truth: [Project_SRS.md](Project_SRS.md) · Context tracker: [AGENTS.md](AGENTS.md)
> Principle: build exactly what the SRS asks for. No microservices, no queues, no WebSockets, no Redis.

---

## 0. Tech Stack (fixed)

| Concern | Choice |
|---|---|
| Framework | NestJS 11 + TypeScript |
| DB / ORM | PostgreSQL (Neon) + Prisma |
| Auth | `@nestjs/jwt` + `passport-jwt`, `argon2` |
| Validation | `class-validator` + `class-transformer` (global `ValidationPipe`, `whitelist: true`) |
| API docs | `@nestjs/swagger` at `/api/docs` (Bearer auth, Nest CLI swagger plugin) |
| Rate limit | `@nestjs/throttler` (login only) |
| File upload | Multer (memory storage, 1 MB limit) |
| CSV / XLSX | `papaparse` (CSV), `exceljs` (XLSX + template generation) |
| Time | `dayjs` + `utc` + `timezone` plugins, all business time in `Asia/Dhaka` |
| Tests | Jest + Supertest |
| Hosting | Render (API) + Neon (DB) |

Global prefix: `/api/v1`. Swagger UI: `/api/docs`. Health: `GET /api/v1/health`.

---

## 1. Folder Structure

```
backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts                  # first admin + system_settings
├── src/
│   ├── main.ts                  # prefix, CORS, ValidationPipe, Swagger, helmet
│   ├── app.module.ts
│   ├── common/
│   │   ├── decorators/          # @CurrentUser(), @Roles(), @Public(), @AllowPasswordChangePending()
│   │   ├── guards/              # JwtAuthGuard (global), RolesGuard, MustChangePasswordGuard
│   │   ├── filters/             # AllExceptionsFilter ({statusCode, code, message}; P2002 -> 409, P2025 -> 404)
│   │   └── utils/time.util.ts   # dhakaToday(), dhakaNow(), isBefore(hh:mm)
│   ├── prisma/                  # PrismaModule + PrismaService (global)
│   ├── auth/
│   ├── employees/               # admin CRUD + bulk import (import.service.ts)
│   ├── meals/                   # employee + admin listing
│   ├── bookings/                # book / cancel / admin resolution
│   ├── calendar/
│   ├── reports/                 # admin dashboard, daily report, counter board
│   ├── settings/                # read deadlines from system_settings (in-memory cache)
│   └── audit/                   # AuditService.log() + admin audit list
└── test/                        # e2e tests
```

> SRS lists 10 modules; `AdminModule` and `EmployeeImportModule` are folded into their domain modules (admin controllers live beside employee controllers) to avoid duplication.

---

## 2. Data Model (Prisma)

```prisma
enum Role          { EMPLOYEE ADMIN }
enum MealStatus    { AVAILABLE BOOKED CANCELLED }
enum BookingStatus { CONFIRMED CANCELLED }

model Employee {
  id                 String   @id @default(uuid()) @db.Uuid
  enrollId           String   @unique @map("enroll_id")
  name               String
  email              String   @unique            // stored lowercase
  passwordHash       String   @map("password_hash")
  role               Role     @default(EMPLOYEE)
  isActive           Boolean  @default(true) @map("is_active")
  mustChangePassword Boolean  @default(true) @map("must_change_password")
  tokenVersion       Int      @default(0) @map("token_version") // bump = kill all sessions
  createdAt          DateTime @default(now()) @map("created_at") @db.Timestamptz
  updatedAt          DateTime @updatedAt @map("updated_at") @db.Timestamptz
  ownedMeals    MealShare[]   @relation("owner")
  createdMeals  MealShare[]   @relation("creator")
  bookings      MealBooking[]
  @@map("employees")
}

model MealShare {
  id        String     @id @default(uuid()) @db.Uuid
  ownerId   String     @map("owner_id") @db.Uuid
  createdBy String     @map("created_by") @db.Uuid
  mealDate  DateTime   @map("meal_date") @db.Date
  status    MealStatus @default(AVAILABLE)
  createdAt DateTime   @default(now()) @map("created_at") @db.Timestamptz
  updatedAt DateTime   @updatedAt @map("updated_at") @db.Timestamptz
  owner    Employee @relation("owner",   fields: [ownerId],   references: [id])
  creator  Employee @relation("creator", fields: [createdBy], references: [id])
  bookings MealBooking[]
  @@unique([ownerId, mealDate])
  @@index([mealDate])
  @@map("meal_shares")
}

model MealBooking {
  id          String        @id @default(uuid()) @db.Uuid
  mealShareId String        @map("meal_share_id") @db.Uuid
  bookedBy    String        @map("booked_by") @db.Uuid
  mealDate    DateTime      @map("meal_date") @db.Date   // denormalized for the per-day partial index
  status      BookingStatus @default(CONFIRMED)
  bookedAt    DateTime      @default(now()) @map("booked_at") @db.Timestamptz
  cancelledAt DateTime?     @map("cancelled_at") @db.Timestamptz
  cancelledBy String?       @map("cancelled_by") @db.Uuid // booker or admin
  cancelReason String?      @map("cancel_reason")         // required for admin resolution
  mealShare MealShare @relation(fields: [mealShareId], references: [id])
  booker    Employee  @relation(fields: [bookedBy],    references: [id])
  @@index([mealDate])
  @@map("meal_bookings")
}

model SystemSetting { id String @id @default(uuid()) @db.Uuid; settingKey String @unique @map("setting_key"); settingValue String @map("setting_value"); updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz; @@map("system_settings") }

model AuditLog { id String @id @default(uuid()) @db.Uuid; actorId String @map("actor_id") @db.Uuid; action String; entityType String @map("entity_type"); entityId String? @map("entity_id") @db.Uuid; metadata Json?; createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz; @@index([createdAt]); @@map("audit_logs") }

model ImportBatch { id String @id @default(uuid()) @db.Uuid; uploadedBy String @map("uploaded_by") @db.Uuid; fileName String @map("file_name"); totalRows Int @map("total_rows"); successfulRows Int @map("successful_rows"); failedRows Int @map("failed_rows"); errors Json?; createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz; @@map("import_batches") }
```

**Partial unique indexes** (Prisma can't express them → add by hand to the first migration SQL):

```sql
CREATE UNIQUE INDEX uq_active_booking_per_meal
  ON meal_bookings (meal_share_id) WHERE status = 'CONFIRMED';
CREATE UNIQUE INDEX uq_active_booking_per_employee_day
  ON meal_bookings (booked_by, meal_date) WHERE status = 'CONFIRMED';
```

**Seed:** settings (`meal_listing_deadline=13:45`, `booking_cancellation_deadline=12:00`, `timezone=Asia/Dhaka`, `dashboard_polling_interval=5000`) + first admin from env (`SEED_ADMIN_ENROLL_ID`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_NAME`, `SEED_ADMIN_PASSWORD`).

---

## 3. Phases

Each phase ends with: endpoints visible + testable in Swagger, and the AGENTS.md progress tracker updated.

### Phase 1 — Foundation
- [ ] `nest new backend` (strict TS), install deps from §0.
- [ ] `ConfigModule` (global) + `.env.example`: `DATABASE_URL`, `DIRECT_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_TTL=15m`, `JWT_REFRESH_TTL=7d`, `DEFAULT_EMPLOYEE_PASSWORD=Lsh@1234`, `CORS_ORIGIN`, `COUNTER_ACCESS_KEY`, `SEED_ADMIN_*`, `PORT`.
- [ ] **Database connection setup** (see 1.1 below).
- [ ] Schema from §2 → first migration (`prisma migrate dev --name init`) + hand-added partial indexes → seed script (`prisma db seed`).
- [ ] `main.ts`: global prefix `api/v1`, `helmet`, CORS (`CORS_ORIGIN`), global `ValidationPipe({ whitelist, forbidNonWhitelisted, transform })`, `AllExceptionsFilter`.
- [ ] **Swagger**: `DocumentBuilder().setTitle('LunchShare API').addBearerAuth()`, mounted at `/api/docs`; enable `@nestjs/swagger` plugin in `nest-cli.json` so DTOs are documented without manual `@ApiProperty`. Tag every controller (`@ApiTags`), `@ApiBearerAuth()` on protected ones.
- [ ] `time.util.ts`: `dhakaToday(): string (YYYY-MM-DD)`, `dhakaNow()`, `isBeforeCutoff('13:45')`.
- [ ] `GET /health` → `{ status: 'ok', db: 'up' }` (runs `SELECT 1` via Prisma).

#### 1.1 Database Connection Setup
1. **Provision DB**
   - Local dev: Postgres 16 via Docker
     `docker run -d --name lunchshare-db -e POSTGRES_USER=lunchshare -e POSTGRES_PASSWORD=lunchshare -e POSTGRES_DB=lunchshare -p 5432:5432 postgres:16`
   - Cloud (staging/prod): Neon project → database `lunchshare`, region closest to Render (e.g. Singapore). Copy **pooled** and **direct** connection strings.
2. **Env vars** (`backend/.env`, never committed; `.env.example` committed with placeholders):
   ```env
   # Local
   DATABASE_URL="postgresql://lunchshare:lunchshare@localhost:5432/lunchshare?schema=public"
   DIRECT_URL="postgresql://lunchshare:lunchshare@localhost:5432/lunchshare?schema=public"
   # Neon
   # DATABASE_URL="postgresql://USER:PASS@ep-xxx-pooler.REGION.aws.neon.tech/lunchshare?sslmode=require&pgbouncer=true&connect_timeout=15"
   # DIRECT_URL="postgresql://USER:PASS@ep-xxx.REGION.aws.neon.tech/lunchshare?sslmode=require"
   ```
   `DATABASE_URL` = app runtime (pooled on Neon); `DIRECT_URL` = migrations (Neon's pooler can't run them).
3. **Prisma datasource** (`prisma/schema.prisma`):
   ```prisma
   generator client { provider = "prisma-client-js" }
   datasource db {
     provider  = "postgresql"
     url       = env("DATABASE_URL")
     directUrl = env("DIRECT_URL")
   }
   ```
4. **PrismaService / PrismaModule** (`src/prisma/`):
   ```ts
   @Injectable()
   export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
     async onModuleInit() { await this.$connect(); }      // fail fast on bad DATABASE_URL
     async onModuleDestroy() { await this.$disconnect(); }
   }
   @Global() @Module({ providers: [PrismaService], exports: [PrismaService] })
   export class PrismaModule {}
   ```
   Enable `app.enableShutdownHooks()` in `main.ts`.
5. **Scripts** (`package.json`):
   `"prisma": { "seed": "ts-node prisma/seed.ts" }`,
   `db:migrate` → `prisma migrate dev`, `db:deploy` → `prisma migrate deploy`, `db:seed` → `prisma db seed`, `db:studio` → `prisma studio`.
6. **Verify**: `npx prisma migrate dev --name init` succeeds → `npx prisma db seed` creates admin + settings → `GET /api/v1/health` returns `db: 'up'`.

**Done when:** `npm run start:dev` boots, DB connects, `/api/docs` loads, migration + seed run against local Postgres and Neon.

### Phase 2 — Authentication
| Method | Endpoint | Notes |
|---|---|---|
| POST | `/auth/login` | `{ enrollId, password }` → `{ accessToken, refreshToken, user }`; throttled 5 req/min/IP; inactive → 401 |
| POST | `/auth/refresh` | `{ refreshToken }` → new pair; reject if `tokenVersion` mismatch or inactive |
| POST | `/auth/logout` | bump `tokenVersion` (ends all sessions — acceptable for 45 users) |
| GET | `/auth/me` | profile + `mustChangePassword` |
| PATCH | `/auth/change-password` | `{ currentPassword, newPassword, confirmPassword }`; strength: ≥8 chars, upper, lower, digit, symbol; must differ from current; sets `mustChangePassword=false`, bumps `tokenVersion`, returns fresh tokens; audit `PASSWORD_CHANGED` |

- JWT payload: `{ sub, role, tv }` (tv = tokenVersion). `JwtStrategy` loads employee each request → rejects inactive / version mismatch (cheap at this scale; gives instant deactivation).
- Global guards order: `JwtAuthGuard` (skip on `@Public()`) → `MustChangePasswordGuard` (403 `PASSWORD_CHANGE_REQUIRED` unless route has `@AllowPasswordChangePending()`: me, change-password, logout) → `RolesGuard` (`@Roles('ADMIN')`).
- No signup endpoint exists.

**Done when:** login with seeded admin works in Swagger "Authorize", forced password change works, employee hitting `/admin/*` → 403.

### Phase 3 — Employee Management (Admin)
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/admin/employees` | `?search=&isActive=&page=&limit=`; search enroll/name/email |
| POST | `/admin/employees` | `{ name, email, enrollId }`; default password hashed; audit `EMPLOYEE_CREATED` |
| PATCH | `/admin/employees/:id` | name/email/enrollId (uniqueness re-checked); never password |
| PATCH | `/admin/employees/:id/status` | `{ isActive }`; bump `tokenVersion` on deactivate; admin can't deactivate self; audit |
| GET | `/admin/employees/import-template` | CSV download: `Employee Name,Email,Enroll` |
| POST | `/admin/employees/bulk-import?dryRun=true` | multipart `file`; dryRun=true → preview only, false → import |
| GET | `/admin/employees/imports` | import history |
| GET | `/admin/employees/imports/:id` | batch result |
| GET | `/admin/employees/imports/:id/errors.csv` | error report download |

Bulk import logic (`import.service.ts`):
1. Validate file: extension `.csv/.xlsx`, mimetype, ≤1 MB, ≤1000 rows.
2. Parse → rows; header must exactly match `Employee Name`, `Email`, `Enroll` (trimmed, case-insensitive) else 400.
3. Per row (row number = file row): required fields, email format, trim + lowercase email, duplicate enroll/email **within file**, duplicate against **DB** (one `findMany` with `in`).
4. Response: `{ total, valid, failed, duplicates, errors: [{ row, field, message }], preview: [...] }`.
5. If not dryRun: hash default password **once**, `createMany({ skipDuplicates: true })` valid rows, save `ImportBatch` (errors JSON), audit `BULK_IMPORT`. Invalid rows never block valid ones.

**Done when:** valid CSV/XLSX imports, duplicates and bad rows reported with row numbers, error CSV downloads.

### Phase 4 — Meal Sharing
| Method | Endpoint | Notes |
|---|---|---|
| POST | `/meals/share` | share own meal for today |
| POST | `/admin/meals/share` | `{ ownerId }` (no date — today only); `ownerId` = employee, `createdBy` = admin; audit `ADMIN_MEAL_LISTED` |
| GET | `/meals/today` | all today's listings with owner + active booker (counts included) |
| GET | `/meals/my-shares` | own history (owner = me), paginated |
| GET | `/meals/history` | `?from=&to=` all listings, paginated |
| GET | `/meals/:id` | detail (declare static routes **before** `:id`) |

Rules (service-level, backend authority):
- **Today only:** `mealDate` is always server `dhakaToday()`. Request bodies never contain a date; past and future listings are impossible by design.
- **No withdrawal:** once shared, a listing cannot be withdrawn by the employee (no delete/unshare endpoint).
- Reject if now ≥ listing deadline (13:45) → 400 `LISTING_CLOSED`.
- Owner must exist + be active.
- One listing per owner per day → unique `(owner_id, meal_date)` → 409.
- Response DTO exposes only `enrollId` + `name` of owner/creator/booker (no email, no hashes).

### Phase 5 — Booking Engine
| Method | Endpoint | Notes |
|---|---|---|
| POST | `/bookings` | `{ mealShareId }` |
| GET | `/bookings/my` | own bookings, newest first |
| POST | `/bookings/:id/cancel` | own booking only |
| GET | `/bookings/history` | `?from=&to=`, paginated |
| POST | `/admin/bookings/:id/cancel` | `{ reason }` admin resolution, ignores noon cutoff, audit `ADMIN_BOOKING_CANCELLED` |

Booking transaction (`prisma.$transaction`):
1. `SELECT * FROM meal_shares WHERE id = $1 FOR UPDATE` (`$queryRaw`).
2. Not found → 404. `mealDate ≠ today` → 400. Now ≥ 13:45 → 400 `BOOKING_CLOSED`.
3. `ownerId === me` → 400 `CANNOT_BOOK_OWN_MEAL`.
4. `status ≠ AVAILABLE` → **409** `MEAL_NOT_AVAILABLE`.
5. Existing CONFIRMED booking for me today → 409 `ALREADY_BOOKED_TODAY`.
6. Insert booking (`mealDate` copied), update meal → `BOOKED`. Commit.
7. Unique-violation from partial indexes (P2002) → 409 (safety net for races).
8. If actor is ADMIN → audit `ADMIN_BOOKING`.

Cancellation transaction:
- Booking must belong to me and be CONFIRMED (else 403/400).
- Now must be < 12:00 Dhaka on `mealDate` → else 400 `CANCELLATION_CLOSED` (covers "booked after noon = non-cancellable" automatically).
- Booking → CANCELLED (`cancelledAt`, `cancelledBy`), meal → AVAILABLE. Owner unchanged.

### Phase 6 — Calendar, Dashboards, Counter
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/calendar?month=YYYY-MM` | per day: `{ date, shared, booked, available, cancelled, hasShared, hasBooked }` |
| GET | `/calendar/:date` | summary + meal list with owner, active booker, status, cancelled bookings |
| GET | `/dashboard/me` | employee: today counts, my share status, my booking status, recent activity (last 10) |
| GET | `/admin/dashboard` | totals: employees, active, today's shared/booked/available/cancelled |
| GET | `/counter/today` | `@Public()` + header `x-counter-key` (or `?key=`) = `COUNTER_ACCESS_KEY`; returns only owner/booker enroll+name+status |

- Monthly calendar = two `groupBy` queries (meal_shares by date/status, meal_bookings cancelled by date). `hasBooked` = any meal with status BOOKED (cancelled-only days ≠ green).
- Polling: endpoints are read-only, indexed by `meal_date`, ~45 users × 5 s ≈ 9 req/s → fine without caching. Return `pollingInterval` from settings in `/auth/me` so frontend uses it.

### Phase 7 — Admin Lists, Reports, Audit
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/admin/meals` | `?date=&status=&ownerEnrollId=` paginated |
| GET | `/admin/bookings` | `?date=&status=` paginated |
| GET | `/admin/reports/daily?date=` | summary counts + full owner→booker table (JSON; `?format=csv` for download) |
| GET | `/admin/audit-logs` | `?action=&from=&to=` paginated |
| GET | `/settings` | public read of deadlines/polling (no secrets) |

Audit events (via `AuditService.log(actorId, action, entityType, entityId, metadata)`): `EMPLOYEE_CREATED`, `EMPLOYEE_UPDATED`, `EMPLOYEE_STATUS_CHANGED`, `BULK_IMPORT`, `ADMIN_MEAL_LISTED`, `ADMIN_BOOKING`, `ADMIN_BOOKING_CANCELLED`, `PASSWORD_CHANGED`. Never log passwords or tokens.

### Phase 8 — Testing & Deployment
**Tests (cover SRS §19 acceptance table):**
- Unit: time util cutoffs (11:59:59 ok, 12:00:00 reject, 13:44:59 ok, 13:45:00 reject) — mock clock via `jest.useFakeTimers().setSystemTime()`.
- Unit: import validator (missing fields, bad email, in-file dupes, DB dupes).
- E2E (test DB): login/forced change, RBAC 403, share/book/cancel flows, book own → 400, book booked → 409.
- Concurrency: fire 2 parallel `POST /bookings` for same meal → exactly one 201, one 409; same user booking 2 meals in parallel → one 409.

**Deploy:**
- Neon: create DB; use pooled URL for `DATABASE_URL`, direct URL for `DIRECT_URL` (migrations).
- Render web service: build `npm ci && npx prisma generate && npm run build`, start `npx prisma migrate deploy && node dist/main`. Run seed once manually.
- Set env vars, `CORS_ORIGIN=https://lunchshare.pages.dev`. HTTPS is provided by Render.
- Optional free keep-alive ping on `/health` during office hours to soften Render cold starts.
- Backups: Neon point-in-time restore (free tier window) + weekly manual `pg_dump`.

---

## 4. Error Code Convention

Standard Nest error body + a machine code the frontend can switch on:
```json
{ "statusCode": 409, "code": "MEAL_NOT_AVAILABLE", "message": "This meal has already been booked." }
```
Codes: `INVALID_CREDENTIALS`, `ACCOUNT_INACTIVE`, `PASSWORD_CHANGE_REQUIRED`, `LISTING_CLOSED`, `BOOKING_CLOSED`, `CANCELLATION_CLOSED`, `ALREADY_SHARED_TODAY`, `CANNOT_BOOK_OWN_MEAL`, `MEAL_NOT_AVAILABLE`, `ALREADY_BOOKED_TODAY`, `DUPLICATE_ENROLL_ID`, `DUPLICATE_EMAIL`, `INVALID_IMPORT_FILE`.

## 5. Out of Scope (do not build)
Listing withdrawal/unshare, future-date or past-date listings/bookings, password reset, email, notifications, WebSockets, payments, attendance/HR integration, menu selection, QR verification, multi-tenant, Redis/caching layers, settings-edit UI (settings change via DB/seed for MVP).
