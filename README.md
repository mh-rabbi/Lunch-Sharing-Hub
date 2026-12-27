<div align="center">

# 🍱 Neoscoder LunchShare

**Share the lunch you can't eat. Book the one you need. No more chat-group chaos.**

An internal web app that digitizes daily employee meal sharing and booking: employees list their allocated meal when they're away, colleagues book it, and the lunch counter sees exactly who collects what.

[![Backend CI](https://github.com/mh-rabbi/Lunch-Sharing-Hub/actions/workflows/backend-ci.yml/badge.svg)](https://github.com/mh-rabbi/Lunch-Sharing-Hub/actions/workflows/backend-ci.yml)
[![Frontend CI](https://github.com/mh-rabbi/Lunch-Sharing-Hub/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/mh-rabbi/Lunch-Sharing-Hub/actions/workflows/frontend-ci.yml)
![Node](https://img.shields.io/badge/node-22-339933?logo=node.js&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Stars](https://img.shields.io/github/stars/mh-rabbi/Lunch-Sharing-Hub?style=social)](https://github.com/mh-rabbi/Lunch-Sharing-Hub/stargazers)

[✨ Features](#-features) · [🏗️ Architecture](#️-architecture) · [🚀 Quick Start](#-quick-start) · [☁️ Deployment](#️-deployment) · [📚 Docs](#-documentation) · [🍴 Fork & Customize](#-fork-customize--support)

</div>

---

## 📖 Table of Contents

- [The Problem](#-the-problem)
- [Features](#-features)
- [Business Rules](#-business-rules)
- [Tech Stack](#️-tech-stack)
- [Architecture](#️-architecture)
- [Repository Structure](#-repository-structure)
- [Quick Start](#-quick-start)
- [Environment Variables](#-environment-variables)
- [Testing & CI](#-testing--ci)
- [Deployment](#️-deployment)
- [Documentation](#-documentation)
- [Fork, Customize & Support](#-fork-customize--support)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🤔 The Problem

Employees used to coordinate meal sharing through a chat group: someone away from the office posts their Enroll ID, and whoever sees it first collects the meal. That led to:

- ❌ Several people trying to claim the same meal
- ❌ No booking confirmation or central list of available meals
- ❌ No record of who owned or collected a meal
- ❌ No admin tooling or history

**LunchShare** replaces that with one place to share, book, cancel and track meals, with server-enforced deadlines and race-safe booking.

---

## ✨ Features

### 👤 Employees
- 🔐 Login with **Enroll ID + password**; forced password change on first login
- 🍽️ **Share** today's allocated meal in one click
- 🛒 **Book** an available meal (first come, first served, with no double bookings)
- ↩️ **Cancel** a booking before the cancellation deadline
- 📅 **Monthly calendar** with color-coded daily activity
- 📊 Personal dashboard, booking history and share history

### 🛡️ Administrators
- 👥 Employee management: manual create, edit, activate/deactivate
- 📥 **Bulk import** from CSV/Excel with validation, template download and import history
- 🍱 List meals **on behalf of** employees
- 📋 View and cancel bookings, filter by date and employee
- 📈 Admin dashboard and **daily reports** with CSV export
- 🧾 **Audit logs** for every sensitive action

### 🖥️ Lunch Counter
- 📺 Full-screen, auto-refreshing **counter display** showing owner → booker pairs for today
- 🔑 Protected by a revocable access key (no login needed on the counter PC)

### ⚙️ Platform
- 🔄 Live-ish updates through polling (TanStack Query)
- 🧩 Swagger / OpenAPI docs at `/api/docs`
- 🛡️ Helmet, rate limiting, strict CORS, Argon2 password hashing, JWT access/refresh tokens
- 💸 Runs entirely on **free-tier** infrastructure

---

## 📏 Business Rules

All times are **Asia/Dhaka** and enforced server-side.

| Rule | Value |
|---|---|
| ⏰ Listing & booking deadline | Before **13:45** |
| ⛔ Cancellation deadline | Before **12:00** |
| 📆 Scope | Today only |
| 1️⃣ Limits | One listing and one booking per employee per day |
| 🚫 Self-booking | You can't book your own meal |
| ⚔️ Race safety | Row-locked transaction + partial unique indexes; the loser of a race gets `409 Conflict` |

> 💡 Deadlines are stored as system settings, so you can change them without touching code. See [backend_deployment.md § Changing business settings](.project_docs/backend_deployment.md).

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| 🎨 **Frontend** | [Next.js 16](https://nextjs.org/) (static export) · [React 19](https://react.dev/) · [TypeScript](https://www.typescriptlang.org/) · [Tailwind CSS 4](https://tailwindcss.com/) · [TanStack Query](https://tanstack.com/query) · [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) · [Radix UI](https://www.radix-ui.com/) · [GSAP](https://gsap.com/) · [Lucide](https://lucide.dev/) |
| ⚙️ **Backend** | [NestJS 11](https://nestjs.com/) · [Prisma 6](https://www.prisma.io/) · [Passport JWT](https://www.passportjs.org/) · [Argon2](https://github.com/ranisalt/node-argon2) · [ExcelJS](https://github.com/exceljs/exceljs) · [Papa Parse](https://www.papaparse.com/) · [Swagger](https://swagger.io/) |
| 🗄️ **Database** | [PostgreSQL 16](https://www.postgresql.org/) (Docker locally, [Neon](https://neon.tech/) in production) |
| 🧪 **Testing** | [Jest](https://jestjs.io/) + [Supertest](https://github.com/ladjs/supertest) (backend) · [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) (frontend) |
| ☁️ **Hosting** | [Cloudflare Pages](https://pages.cloudflare.com/) (frontend) · [Render](https://render.com/) (API) · [Neon](https://neon.tech/) (DB) |
| 🔁 **CI** | [GitHub Actions](https://github.com/features/actions) |

---

## 🏗️ Architecture

```
┌──────────────────────┐        HTTPS / JSON         ┌──────────────────────┐        SQL        ┌──────────────────┐
│  Next.js static app  │  ─────────────────────────▶ │   NestJS REST API    │ ────────────────▶ │  PostgreSQL 16   │
│  Cloudflare Pages    │   JWT (access + refresh)    │   Render (/api/v1)   │   Prisma ORM      │  Neon (pooled)   │
└──────────────────────┘                             └──────────────────────┘                   └──────────────────┘
          ▲                                                    ▲
          │  /counter?key=…                                    │  x-counter-key header
   ┌──────┴──────┐                                             │
   │ Counter PC  │ ────────────────────────────────────────────┘
   └─────────────┘
```

**API modules:** `auth` · `employees` · `meals` · `bookings` · `calendar` · `reports` · `audit` · `settings` · `health`
Full route list: [backend/README.md](backend/README.md#modules) and [backend_api_reference.md](.project_docs/backend_api_reference.md).

---

## 📁 Repository Structure

```
.
├── 📂 backend/                 # NestJS API
│   ├── prisma/                 # Schema, migrations, seed
│   ├── scripts/                # DB backup / restore
│   ├── src/                    # Feature modules (auth, meals, bookings, …)
│   ├── test/                   # E2E tests
│   └── docker-compose.yml      # Local Postgres 16
├── 📂 frontend/                # Next.js app (static export)
│   ├── design/                 # Design system notes & mockup
│   ├── public/_headers         # Security headers for Cloudflare Pages
│   └── src/
│       ├── app/                # Routes: (auth), (employee), (admin), counter
│       └── components/         # UI components
├── 📂 .project_docs/           # SRS, API reference, plans, deployment guides
├── 📂 .github/workflows/       # Backend & frontend CI
└── render.yaml                 # Render Blueprint for the API
```

---

## 🚀 Quick Start

### ✅ Prerequisites

- [Node.js 22](https://nodejs.org/) (use [`nvm`](https://github.com/nvm-sh/nvm); both apps ship an `.nvmrc`)
- [Docker](https://www.docker.com/) for local PostgreSQL
- [Git](https://git-scm.com/)

### 1️⃣ Clone

```bash
git clone https://github.com/mh-rabbi/Lunch-Sharing-Hub.git
cd Lunch-Sharing-Hub
```

### 2️⃣ Start the backend

```bash
cd backend
nvm use                                 # Node 22
docker compose up -d                    # Postgres 16 on :5432
cp .env.example .env                    # set JWT secrets (≥ 32 chars, different from each other)
npm install                             # also runs prisma generate
npm run db:migrate && npm run db:seed   # schema + settings + first admin (SEED_ADMIN_* in .env)
npm run start:dev                       # API on http://localhost:3000
```

🔗 Swagger UI: <http://localhost:3000/api/docs> · Health: <http://localhost:3000/api/v1/health>

### 3️⃣ Start the frontend

In a second terminal:

```bash
cd frontend
nvm use
cp .env.example .env.local              # NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
npm install
npm run dev                             # App on http://localhost:3001
```

### 4️⃣ First login

1. Open <http://localhost:3001/login>.
2. Sign in with the seeded admin (`SEED_ADMIN_ENROLL_ID` / `SEED_ADMIN_PASSWORD` from `backend/.env`).
3. Change the password when prompted. Other routes stay locked until you do.
4. Add employees manually or through **Admin → Employees → Import**.

> 🖥️ **Counter screen:** open `http://localhost:3001/counter/?key=<COUNTER_ACCESS_KEY>`.

---

## 🔐 Environment Variables

### Backend ([`backend/.env.example`](backend/.env.example))

| Variable | Description |
|---|---|
| `PORT` | API port (default `3000`) |
| `CORS_ORIGIN` | Exact frontend origin, no trailing slash |
| `DATABASE_URL` | Runtime connection (pooled on Neon) |
| `DATABASE_URL_UNPOOLED` | Direct connection used by Prisma migrations |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | ≥ 32 characters each, and different |
| `JWT_ACCESS_TTL` / `JWT_REFRESH_TTL` | Token lifetimes (e.g. `15m`, `7d`) |
| `DEFAULT_EMPLOYEE_PASSWORD` | Initial password for new and imported employees |
| `COUNTER_ACCESS_KEY` | Secret for the lunch counter screen |
| `SEED_ADMIN_*` | First admin account created by `npm run db:seed` |
| `SWAGGER_ENABLED` | `true` / `false` |

### Frontend ([`frontend/.env.example`](frontend/.env.example))

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL including `/api/v1`. Inlined at **build time**. |

> ⚠️ Never commit real `.env` files or secrets.

---

## 🧪 Testing & CI

| Command | Where | What it runs |
|---|---|---|
| `npm test` | `backend/` | Unit tests (Jest) |
| `npm run test:e2e` | `backend/` | E2E tests against `lunchshare_test` (auto-migrated and wiped) |
| `npm run lint` / `npm run format` | both | ESLint / Prettier |
| `npm test` | `frontend/` | Component tests (Vitest + Testing Library) |
| `npm run typecheck` | `frontend/` | TypeScript check |
| `npm run build` | `frontend/` | Static export to `frontend/out/` |

GitHub Actions ([`.github/workflows`](.github/workflows)) runs format, lint, type-check, build and tests on every push and pull request that touches `backend/**` or `frontend/**`.

---

## ☁️ Deployment

A **$0** production setup:

| Part | Platform | Guide |
|---|---|---|
| 🗄️ Database | Neon (PostgreSQL) | [backend_deployment.md § 1](.project_docs/backend_deployment.md) |
| ⚙️ API | Render, via [`render.yaml`](render.yaml) Blueprint | [backend_deployment.md § 2](.project_docs/backend_deployment.md) |
| 🎨 Frontend | Cloudflare Pages (static export) | [frontend_deployment.md](.project_docs/frontend_deployment.md) |

**Order:** database → API → frontend → set `CORS_ORIGIN` on Render to the Pages URL → seed the first admin.

> 💤 Render's free tier sleeps when idle. The first request after a pause can take up to a minute, and the frontend shows a "server is waking up" banner meanwhile.

---

## 📚 Documentation

| Document | Contents |
|---|---|
| 📘 [Project SRS](.project_docs/Project_SRS.md) | Requirements, roles, workflows, data model |
| 🔌 [Backend API Reference](.project_docs/backend_api_reference.md) | Endpoints, payloads, error codes |
| 🧭 [Backend Implementation Plan](.project_docs/backend_implementation_plan.md) | Backend design and milestones |
| 🧭 [Frontend Implementation Plan](.project_docs/frontend_implementation_plan.md) | Frontend design and milestones |
| ✅ [Backend Test Matrix](.project_docs/backend_test_matrix.md) | Acceptance test coverage |
| 🚢 [Backend Deployment](.project_docs/backend_deployment.md) | Neon + Render, backups, troubleshooting |
| 🚢 [Frontend Deployment](.project_docs/frontend_deployment.md) | Cloudflare Pages, counter link, headers |
| 🎨 [Design System](frontend/design/design.md) | Colors, typography, components |
| ⚙️ [Backend README](backend/README.md) | Scripts, modules, key rules |

---

## 🍴 Fork, Customize & Support

**Want to run LunchShare for your own team, office or canteen?** You're welcome to.

1. 🍴 **[Fork this repo](https://github.com/mh-rabbi/Lunch-Sharing-Hub/fork)** or clone it:
   ```bash
   git clone https://github.com/mh-rabbi/Lunch-Sharing-Hub.git
   ```
2. 🎨 Make it yours: change branding, deadlines, time zone, roles or import columns.
3. ☁️ Deploy it free using the [deployment guides](#️-deployment).

### ⭐ If this project helps you, please support it

- ⭐ **[Give it a star](https://github.com/mh-rabbi/Lunch-Sharing-Hub/stargazers)**. It helps others find the project.
- 💬 **Leave a comment** in [Discussions](https://github.com/mh-rabbi/Lunch-Sharing-Hub/discussions) or [Issues](https://github.com/mh-rabbi/Lunch-Sharing-Hub/issues): tell us how you're using it, what you changed or what you'd like to see next.
- 🐛 **Report bugs** or 💡 **suggest features** through [Issues](https://github.com/mh-rabbi/Lunch-Sharing-Hub/issues/new).

> 🙏 Every star, fork and comment is genuinely appreciated and makes a real difference. Thank you!

---

## 🤝 Contributing

1. Fork the repo and create a branch: `git checkout -b feature/my-change`
2. Follow the existing conventions (see [`.project_docs/AGENTS.md`](.project_docs/AGENTS.md)).
3. Make sure lint, type-check and tests pass in the app you touched.
4. Commit with a clear message (e.g. `feat: …`, `fix: …`) and open a pull request against `main`.

---

## 📄 License

Released under the [MIT License](LICENSE). You're free to use, modify and distribute this project, as long as you keep the copyright notice.

---

<div align="center">

Built with ❤️ by **[Md. Mahmudul Hasan Rabbi](https://github.com/mh-rabbi)** for **Neoscoder**

⭐ **Star this repo if you find it useful!** ⭐

</div>
