# LunchShare Frontend — Implementation Plan

> **Inputs:** `frontend/design/design.md` (design spec) · `frontend/design/index.html` (approved prototype, visual source of truth) · `backend_api_reference.md` (API truth) · `Project_SRS.md` (business rules).
> **Rule:** build what the SRS and design ask for, nothing more. Backend enforces every rule; the UI follows server flags and maps error `code`s.

---

## 1. Stack (fixed)

| Concern | Choice |
|---|---|
| Framework | Next.js App Router + TypeScript (latest stable, pinned at scaffold) |
| Build/hosting | **Static export** (`output: 'export'`) → Cloudflare Pages (free) |
| Styling | Tailwind CSS v4; design tokens as CSS variables in `globals.css` (`@theme`) |
| Primitives | `@radix-ui/react-dialog` (focus trap, Esc) and `sonner` (toasts, aria-live), used directly (no shadcn CLI). Everything else hand-built from tokens |
| Server state | TanStack Query v5 (`refetchInterval` polling) |
| Forms | React Hook Form + Zod |
| Motion | GSAP + ScrollTrigger, landing route only (dynamic import, `gsap.context`/`matchMedia` cleanup); CSS keyframes for hero entrance and floating tickets |
| Icons | `lucide-react` |
| Dates | `Intl.DateTimeFormat` with `timeZone: 'Asia/Dhaka'` (no date library) |
| Tests | Vitest + Testing Library for `lib/` and key components |
| Node | 22 (same as backend, `.nvmrc`) |

**Why static export:** auth is token-in-JSON-body (no cookies), so there is no server-side auth to do. All guards run client-side. Static output hosts free on Cloudflare Pages with no runtime.
Consequences: no middleware, no dynamic `[id]` routes (use `?id=`), `useSearchParams` must sit inside `<Suspense>`.

---

## 2. Key Technical Decisions

1. **Tokens:** access token in memory; refresh token in `localStorage` when "Keep me signed in" is checked, otherwise `sessionStorage`. On load: refresh token present → `POST /auth/refresh` → `GET /auth/me`.
2. **API client** (`lib/api/client.ts`): `fetch` wrapper adding Bearer header; on `401` (`UNAUTHORIZED` / `SESSION_EXPIRED`) runs **one shared in-flight refresh**, retries once, otherwise clears tokens and redirects to `/login`. `403 PASSWORD_CHANGE_REQUIRED` → `/change-password`. Throws `ApiError { status, code, message }`.
3. **Error copy** comes from one map `lib/api/errors.ts` (`code → sentence`), never from `message`. Unknown code → "Something went wrong. Try again."
4. **Guards** in route-group layouts: `(employee)` needs a user with `mustChangePassword=false`; `(admin)` also needs `role==='ADMIN'`; `/change-password` needs any user. Show a skeleton while bootstrapping.
5. **Admins use the employee app too** (same booking rules). Admin sidebar has a "My lunch" link to `/dashboard`; the employee sidebar shows an "Admin" link when `role==='ADMIN'`.
6. **Polling:** `refetchInterval = me.pollingInterval` (default 5000), `refetchIntervalInBackground: false`. Polled: `meals/today`, `dashboard/me`, `admin/dashboard`, `counter/today`.
7. **After mutations** invalidate: `['meals','today']`, `['dashboard','me']`, `['admin','dashboard']`, `['calendar']`, and the relevant list keys.
8. **Buttons follow server flags** (`listingOpen`, `cancellationOpen`, `booking.cancellable`). No client clock logic.
9. **Dates:** `YYYY-MM-DD` shown as-is (format via string split, never `new Date()`); ISO timestamps formatted in Dhaka time.
10. **CSV downloads:** authenticated fetch → blob → object URL; filename from `Content-Disposition`.
11. **Counter:** reads `?key=` once, sends it as the `x-counter-key` header, no JWT. Page has `Referrer-Policy: no-referrer`.
12. **No org-wide history pages:** the calendar day panel covers "browse earlier days". Admin Meals/Bookings tables use admin list endpoints with date filters.
13. **Design files move** from `frontend/` to `frontend/design/` before scaffolding (so `create-next-app` runs on a clean folder).

---

## 3. Folder Structure

```
frontend/
  design/                 design.md, index.html (reference only)
  public/_headers         Cloudflare security headers
  src/
    app/
      (public)/page.tsx                    landing
      (auth)/login/page.tsx
      (auth)/change-password/page.tsx
      (employee)/layout.tsx                guard + AppShell
      (employee)/dashboard|meals|meal|my-bookings|my-shares|calendar|profile/page.tsx
      (admin)/admin/layout.tsx             role guard + AppShell
      (admin)/admin/page.tsx               overview
      (admin)/admin/employees|employees/import|meals|bookings|reports|audit-logs|calendar/page.tsx
      counter/page.tsx
      layout.tsx  providers.tsx  globals.css
    components/
      ui/        Button, Badge, Input, PasswordInput, Card, Modal, Skeleton, EmptyState, DataTable, Pagination
      brand/     Logo, MealTicket, StatTile, DeadlineBadge
      shell/     AppShell, Sidebar
      meals/     ShareCard, AvailableList, BookingCard, ActivityList
      calendar/  Calendar, DayPanel
      admin/     EmployeeForm, EmployeePicker, DropZone, ImportPreview, ImportHistory, CancelBookingDialog, AuditTable
      landing/   Hero, ProblemStory, ConnectionDiagram, StepCards, FlowStrip, DashboardMock, LandingCalendar
    lib/
      api/       client.ts, errors.ts, download.ts
      auth/      token-store.ts, AuthProvider.tsx, useMe.ts, guards.tsx
      time.ts    validation.ts (Zod schemas)    query-keys.ts
    hooks/       meals.ts, calendar.ts, admin.ts, public.ts (settings, counter), invalidate.ts
    types/api.ts copied from backend_api_reference.md §2
```

---

## 4. Phases

Each phase ends with: builds clean, lint passes, the phase's screens checked against the prototype in light and dark mode at desktop and 375px width.

### Phase F0 — Foundation (½ day)
- Move design files to `frontend/design/`. Scaffold Next.js (TS, Tailwind, ESLint, `src/`, App Router) on port **3001** (matches backend CORS).
- `next.config`: `output: 'export'`, `images.unoptimized`, `trailingSlash: true`.
- `globals.css`: all tokens (light, dark, glass), `.glass` / `.glass-dark` utilities, body colour blooms, `@supports not (backdrop-filter)` fallback, reduced-motion rules, 3px orange focus ring.
- Fonts with `next/font/google`: Bricolage Grotesque (600, 800), DM Sans (400, 500, 700), JetBrains Mono (500, 700).
- `.env.example`: `NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1`.
- Add Vitest, Prettier, `.nvmrc`, and a `frontend-ci.yml` workflow (lint, typecheck, test, build).

**Done:** blank page renders with the correct fonts, blooms and dark mode.

### Phase F1 — Core lib (1 day)
- `types/api.ts`, `lib/api/client.ts` (refresh, retry, ApiError), `errors.ts` (full code→copy map), `download.ts`.
- `token-store.ts`, `AuthProvider` (bootstrap, `login`, `logout`, `setTokens`), `useMe`, guard components.
- `providers.tsx`: QueryClient (`retry: 1` but never on 4xx), AuthProvider, Toaster.
- `time.ts`: `formatTime(iso)`, `formatDateTime(iso)`, `formatDateOnly('YYYY-MM-DD')`, `greeting()` (Dhaka hour).
- `validation.ts`: enrollId `^[A-Za-z0-9_-]{1,20}$`, password regex, reason 3–500, employee form.
- `query-keys.ts` + resource hooks.
- Unit tests: refresh serialisation (two concurrent 401s → one refresh call), error mapping, time formatting.

**Done:** tests pass; a test page can log in against the local backend and print `/auth/me`.

### Phase F2 — Design system (1 day)
Build from prototype CSS, with each component checked visually on a temporary `/dev-kit` page (deleted at the end).
- `Button` (primary/lime, forest, ghost, danger; `sm`; disabled 45%), `Badge` (available, booked, cancelled, neutral, with dot), `Input` + label + error, `PasswordInput` (Show/Hide button), `Card`, `StatTile`, `Skeleton`, `EmptyState`, `Modal` (Radix Dialog: glass card, forest scrim, blur), toast styling (bottom-centre forest pill, 2.6 s).
- **`MealTicket`**: props `owner`, `status`, `listedAt?`, `booker?`, `mine?`, `label?` ("Owner" / "Your meal" / "Collect for"), `action?`, `variant?: 'light'|'dark'`, plus a cancelled variant (red) for the day panel.
- `Calendar` (month grid, dots, selected/today, prev/next with labels, `aria-label` with date + counts, legend) and `DataTable` (overflow-x wrapper, solid `--card` background for long tables) + `Pagination`.
- `AppShell` + `Sidebar` (240px sticky forest; below 880px a wrapped top nav; "who" block + Sign out), `DeadlineBadge`, `Logo`.

**Done:** every component matches the prototype in both themes; keyboard focus is visible everywhere.

### Phase F3 — Authentication (½ day)
- `/login`: split screen (left panel hidden below 880px), Enroll ID (`inputmode=numeric`, `autocomplete=username`), PasswordInput, "Keep me signed in on this device (7 days)", states: loading "Signing in…", field errors, `INVALID_CREDENTIALS` (one generic line under password), `ACCOUNT_INACTIVE`, `TOO_MANY_REQUESTS`. Redirect: `mustChangePassword` → `/change-password`; admin → `/admin`; else `/dashboard`.
- `/change-password`: Current / New / Confirm, 4-segment strength meter, "Passwords don't match.", API codes mapped to fields. On success replace tokens and user, toast, redirect by role.
- `/profile`: same form (shared `ChangePasswordForm`), note "Other devices are signed out after you change it."
- Sign out: `POST /auth/logout`, clear tokens whatever the result, then `/login`.
- No default password or demo logins anywhere in the UI.

**Done:** full flow against the backend: seeded admin, new employee forced to change password, 401 refresh, sign out.

### Phase F4 — Employee app (2 days)
- `/dashboard`: greeting, date, `ID {enrollId}`, DeadlineBadge; 4 stats; left: **ShareCard** (4 states: open / shared (orange) / booked (green with booker) / closed), "Available now" tickets with Book; right: **BookingCard** (confirmed + Cancel if `cancellable`, closed notice otherwise, empty state), Recent activity (10), Calendar (click opens `/calendar?date=`).
- Book rules: enabled when `listingOpen && status==='AVAILABLE' && !mine && !myBooking`; own meal shows a "Your meal" badge instead of a button. `MEAL_NOT_AVAILABLE` → toast "Someone booked it first." and refetch.
- Share: confirm modal ("You won't collect your meal today. This can't be undone.") because sharing is permanent (SRS §4.1 step 4).
- Cancel booking: confirm modal, then toast "Booking cancelled."
- `/meals`: today's tickets, booked (read-only) first, then available with Book. Live "Updates every 5 seconds."
- `/calendar`: month card + DayPanel (4 stat tiles, meal tickets, separate "Cancelled bookings" group in red with reason). Month and date kept in the URL query.
- `/my-bookings`, `/my-shares`: paginated ticket lists with status badges and from/to date filter; tickets link to `/meal?id=`.
- `/meal?id=`: ticket + full booking timeline including cancelled bookings, with Dhaka timestamps.

**Done:** SRS §19 employee scenarios pass manually (share, book, own-meal hidden, race toast, cancel before noon, cancel hidden after noon, calendar dots).

### Phase F5 — Admin app (2–2½ days)
- `/admin` overview: 6 stats (`/admin/dashboard`), today's tickets (`/meals/today`), Calendar.
- `/admin/employees`: search (debounced), Active filter, paginated table (Enroll ID mono, Name + Admin badge, Email, Status, Edit / Deactivate|Activate). Add/Edit modal (name, email, Enroll ID); `DUPLICATE_*` shown inline on the field. Deactivate disabled for self. Footnote "Passwords are never shown."
- `/admin/employees/import`: 3-step flow. Upload (DropZone, client check for `.csv`/`.xlsx` ≤ 1 MB, Download template) → Preview (`dryRun=true`: 4 stats + row table) → Import (`dryRun=false`: counts, Download error report, Upload another). Import history table below. Keep the `File` object in state between steps.
- `/admin/meals`: "List a meal for an employee" (EmployeePicker → `GET /admin/employees?search=&isActive=true`, List meal, disabled when `!listingOpen`) + today's tickets showing "Listed by {ID} {name} (admin)" or "owner". Below that, a paginated `/admin/meals` table with date/status filters.
- `/admin/bookings`: table Owner / Booker / Status / Booked / action with date and status filters. Cancel opens CancelBookingDialog (reason 3–500, "Enter at least 3 characters.", *Cancel booking* danger / *Keep booking*). Cancelled rows show "Cancelled by admin" plus the reason in quotes. Cancel shown only for today's CONFIRMED rows.
- `/admin/reports`: date picker, Export CSV, 4 stats, daily table (Owner, Listed by, Booker, Status) + cancelled bookings table.
- `/admin/audit-logs`: filters (action select, actor Enroll ID, from/to), paginated table (When, Actor, Action badge, Details as mono JSON). Reports and Audit share one sidebar item, "Reports & audit", with tabs at the top of the page.
- `/admin/calendar`: reuses Calendar + DayPanel.

**Done:** SRS §19 admin scenarios pass manually (create, duplicate rejected, bulk import with errors, list for employee keeps owner, admin cancel with reason, employee blocked from `/admin`).

### Phase F6 — Lunch counter (½ day)
- `/counter`: no shell, dark `#07261B` with blooms, logo, "Serve by owner ID", live Dhaka clock, "{booked} to serve · {available} unclaimed", glass table (Owner ID large mono lime, Owner, Booker ID, Booker, Status badge), polled with the `/settings` interval. Keeps the server's sort order.
- Missing key or `INVALID_COUNTER_KEY` → plain "This counter link isn't valid" screen. Network error → keep the last data and show a small "Reconnecting…" note.

**Done:** works full-screen at 1080p; the key never appears in outgoing referrers.

### Phase F7 — Landing (1 day)
- Static sections per design §8: fixed nav (glass after 40px), Hero (canvas crumbs, 3 floating tickets, top one flips every 3.2 s), Problem (pinned 4 beats + chat; emoji removed from copy), Solution SVG, How it works (3 cards + flow strip), Product preview (DashboardMock with static sample data), Activity calendar (static November sample), Final CTA, Footer.
- GSAP loads dynamically (`lib/motion.ts` → `loadGsap()`), with `gsap.matchMedia` cleanup: no pin below 880px, nothing under reduced motion. Hero entrance and ticket bobbing are CSS keyframes. Canvas pauses when the hero is offscreen or the tab is hidden.
- Signed-in visitors still see the landing page; "Sign in" goes to their app if a session exists.

**Done:** Lighthouse performance ≥ 90 on mobile, reduced motion fully readable, no layout shift from fonts.

### Phase F8 — Polish, QA, deploy (1 day)
- States sweep: skeletons on every query, empty-state sentences, the "Waking up the server…" banner when a request takes longer than 3 s (Render cold start), toasts reuse the button's verb.
- A11y sweep: labels, focus return after modals, calendar labels, contrast of text on glass over the worst bloom, tap targets ≥ 40px.
- Responsive sweep at 375 / 880 / 1280 / 1920. Admin tables scroll horizontally (no card-per-row in MVP).
- Delete `/dev-kit`. Check that `Lsh@1234` and the demo IDs do not appear in the bundle (`grep` the `out/` folder).
- Cloudflare Pages: build `npm run build`, output `out`, env `NEXT_PUBLIC_API_URL`; `public/_headers` (CSP-lite, `Referrer-Policy: no-referrer` on `/counter/*`, `X-Frame-Options: DENY`). Add the Pages URL to backend `CORS_ORIGIN`.
- Write `frontend_deployment.md` (short) and update AGENTS.md.

**Done:** production URL passes the SRS §19 checklist end-to-end against the Render backend.

**Total estimate:** about 10 working days for one developer.

---

## 5. Query Keys & Polling

| Key | Endpoint | Poll |
|---|---|---|
| `['me']` | `GET /auth/me` | – |
| `['settings']` | `GET /settings` | – |
| `['meals','today']` | `GET /meals/today` | yes |
| `['dashboard','me']` | `GET /dashboard/me` | yes |
| `['admin','dashboard']` | `GET /admin/dashboard` | yes |
| `['calendar', month]` / `['calendar','day', date]` | `GET /calendar…` | – |
| `['bookings','my', params]` / `['meals','my-shares', params]` | lists | – |
| `['meal', id]` | `GET /meals/:id` | – |
| `['admin','employees', params]` / `['admin','imports']` | admin lists | – |
| `['admin','meals', params]` / `['admin','bookings', params]` | admin lists | – |
| `['admin','report', date]` / `['admin','audit', params]` | reports | – |
| `['counter', key]` | `GET /counter/today` | yes |

---

## 6. Copy Rules (from design)
- Sentence case, no emoji, no all-caps labels. Verbs stay the same through a flow: **Share my meal → "Meal shared."**, **Book → "Booked. Tell the counter ID {owner}."**, **Cancel booking → "Booking cancelled."**
- Disabled actions always show the reason next to them (deadline passed, already booked).
- Status is never shown by colour alone; every badge has text.

---

## 7. Out of Scope (MVP)
Settings editing UI, org-wide history pages, card-per-row admin tables on phones, PWA, notifications, i18n, E2E browser test suite, theme toggle (the app follows the OS setting).
