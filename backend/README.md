# LunchShare API

NestJS 11 + Prisma 6 + PostgreSQL backend for Neoscoder LunchShare (internal meal sharing & booking).

- API base: `/api/v1` · Swagger UI: `/api/docs` · Health: `/api/v1/health`
- Requirements: [`../.project_docs/Project_SRS.md`](../.project_docs/Project_SRS.md)
- Context & conventions: [`../.project_docs/AGENTS.md`](../.project_docs/AGENTS.md)
- Deploy & operations: [`../.project_docs/backend_deployment.md`](../.project_docs/backend_deployment.md)
- Acceptance tests: [`../.project_docs/backend_test_matrix.md`](../.project_docs/backend_test_matrix.md)

## Quick start

```bash
nvm use                                 # Node 22
docker compose up -d                    # Postgres 16 on :5432
cp .env.example .env                    # set JWT secrets (≥ 32 chars, different)
npm install                             # also runs prisma generate
npm run db:migrate && npm run db:seed   # schema + settings + first admin (from SEED_ADMIN_* in .env)
npm run start:dev                       # http://localhost:3000/api/docs
```

First login as the seeded admin, then `PATCH /api/v1/auth/change-password` (required before other routes work).

## Scripts

| Script | Purpose |
|---|---|
| `start:dev` / `build` / `start:prod` | Run / compile / run compiled |
| `test` | Unit tests |
| `test:e2e` | E2E tests against `lunchshare_test` (auto-migrated & wiped; see `.env.test`) |
| `lint` / `format` | ESLint (auto-fix) / Prettier |
| `db:migrate` / `db:deploy` | Create+apply migration (dev) / apply migrations (prod) |
| `db:seed` / `db:studio` / `db:reset` | Seed admin + settings / Prisma Studio / reset dev DB |
| `db:backup` | `pg_dump` via Docker into `./backups` (needs `DIRECT_URL`) |

## Modules

| Module | Routes |
|---|---|
| auth | `/auth/login`, `/refresh`, `/logout`, `/me`, `/change-password` |
| employees | `/admin/employees` (CRUD, status, bulk import, template, import history) |
| meals | `/meals/share`, `/today`, `/my-shares`, `/history`, `/:id`; `/admin/meals` |
| bookings | `/bookings`, `/my`, `/history`, `/:id/cancel`; `/admin/bookings` |
| calendar | `/calendar?month=`, `/calendar/:date` |
| reports | `/dashboard/me`, `/admin/dashboard`, `/admin/reports/daily`, `/counter/today` (counter key) |
| audit | `/admin/audit-logs` |
| settings | `/settings` (public) |

## Key rules (enforced server-side)

All times Asia/Dhaka. Listing & booking before **13:45**; cancellation before **12:00** (exclusive). Today only. One listing and one booking per employee per day; no booking own meal. Booking is a row-locked transaction backed by partial unique indexes — the loser of a race gets `409`.
