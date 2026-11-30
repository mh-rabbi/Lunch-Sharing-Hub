# Neoscoder LunchShare — Design Specification

**Status:** Approved design (Phase 2). Companion file: `index.html` (the approved interactive prototype, source of truth for visuals).
**Sources:** `backend_api_reference.md` (API truth), `Project_SRS.md` (business rules).
**Scope note:** Sections marked *(not in prototype)* describe screens the API and SRS require but the prototype did not draw. They must be built from the same components and tokens, not redesigned.

---

## 1. Project Design Overview

LunchShare is an internal tool for about 45 Neoscoder employees. An employee who won't eat their allocated lunch **shares** it; a colleague **books** it; the booker **collects** it at the counter by quoting the **original owner's Enroll ID**.

| Surface | Audience | Auth |
|---|---|---|
| Public landing | Anyone | None |
| Sign in / Change password | Employees, admins | Enroll ID + password |
| Employee app | Employees (admins too, same booking rules) | JWT, `mustChangePassword=false` |
| Admin app | Role `ADMIN` | JWT |
| Lunch counter | Counter staff | `x-counter-key` / `?key=` only |

There is **no public sign-up** anywhere. Landing CTAs lead to Sign in.

## 2. Design Philosophy

1. **The Enroll ID is the hero.** The counter serves by owner ID, so the ID is the largest, most mono-spaced thing on every meal.
2. **One signature object: the meal ticket.** Every meal everywhere is the same perforated ticket. Learn it once, read the whole product.
3. **Colour carries state.** Orange = shared/available, green = booked, red = cancelled/destructive. Never reuse these for decoration.
4. **Motion explains.** Animation shows a state change (Available to Booked, a meal travelling owner to booker). No decorative loops beyond the quiet hero.
5. **Say what's possible.** Disabled actions always show *why* (deadline passed, already booked). Plain verbs, sentence case; an action keeps one name through the whole flow.
6. **Calm, trustworthy, a little warm.** Community and sustainability, not enterprise grey.

## 3. Visual Direction

- Deep forest green identity, lime accent, warm off-white paper.
- **Glassmorphism** on content surfaces, over soft colour blooms so the blur is visible.
- Solid forest green for navigation (sidebar) and primary calls to action inside the app, so they never lose contrast.
- Light and dark themes (follows `prefers-color-scheme`).

## 4. Colour Palette

### Core tokens (light)
| Token | HEX | Use |
|---|---|---|
| `--forest` | `#0F3B2C` | Brand, sidebar, primary buttons, dark sections |
| `--forest-2` | `#165240` | Hover/active on forest, focus border |
| `--ink` | `#1D2A25` | Body text |
| `--muted` | `#5E6B64` | Secondary text |
| `--paper` | `#F5F3EA` | Page background |
| `--card` | `#FFFDF7` | Solid card fallback |
| `--line` | `#E3DFCF` | Borders, dividers, skeletons |
| `--lime` | `#C9F26B` | Primary CTA on dark, highlights |
| `--orange` | `#FF8A3D` | Shared / available indicator, focus ring |
| `--orange-soft` | `#FFE8D6` | Available badge fill |
| `--green` | `#22A06B` | Booked indicator, success |
| `--green-soft` | `#D8F3E6` | Booked badge fill |
| `--red` | `#D64545` | Cancelled, errors, destructive |
| `--red-soft` | `#FBE0E0` | Error/cancel fill |

Badge text colours (for contrast): available `#C2570C`, booked `#157A4F`.
Tinted-ticket text on dark glass: orange `#FFB27A`, green `#7BE3B2`.

### Dark theme overrides
`--paper #0C1F18` · `--card #12291F` · `--line #23423A` · `--ink #EEF2E8` · `--muted #9DB0A5` · `--orange-soft #3A2616` · `--green-soft #133A2A` · `--red-soft #3B1A1A`.

### Glass tokens
| Token | Light | Dark |
|---|---|---|
| `--glass` | `rgba(255,253,247,.58)` | `rgba(22,60,46,.50)` |
| `--glass-border` | `rgba(255,255,255,.65)` | `rgba(255,255,255,.14)` |
| `--glass-shadow` | `0 8px 32px -8px rgba(15,59,44,.22), inset 0 1px 0 rgba(255,255,255,.7)` | `0 8px 32px -8px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.12)` |

Glass on **dark sections** (hero, product preview, counter, sign-in panel): `background rgba(255,255,255,.10)`, `border 1px rgba(255,255,255,.22)`, `blur(18px) saturate(150%)`, shadow `0 12px 40px -12px rgba(0,0,0,.45)` + `inset 0 1px 0 rgba(255,255,255,.25)`.

### Colour blooms (what the glass blurs)
- Light pages: three fixed radial gradients on `body`: lime `rgba(201,242,107,.5)` top-right (620×420), orange `rgba(255,138,61,.24)` left-middle (520×520), green `rgba(34,160,107,.28)` bottom-right (720×520). `background-attachment: fixed`.
- Dark sections: lime `.28` top-right, orange `.26` bottom-left, green `.35` bottom-centre.

## 5. Typography

| Role | Family | Weights |
|---|---|---|
| Display / headings | Bricolage Grotesque (opsz 12–96) | 600, 800 |
| Body / UI | DM Sans | 400, 500, 700 |
| Enroll IDs, times, JSON | JetBrains Mono | 500, 700 |

Headings: `line-height 1.05`, `letter-spacing -0.025em`. Body: 16px / 1.55. Small: 13px. Page title `clamp(30px,4vw,44px)`; section title `clamp(34px,5vw,60px)`; hero `clamp(44px,7vw,92px)`; stat numbers 40px display 800; ticket stub ID 28px mono 700 (counter: 1.5em of table size). Sentence case everywhere; no all-caps labels.

## 6. Spacing & Layout

- Spacing is ad-hoc 4/6/8/10/12/14/16/18/20/24/32/48 px; standardise to a **4px base scale** in Tailwind.
- Radius: `8` small, `14` inputs/tickets, `24` cards/stats, `999` buttons/badges/pills, `32` hero mock frame.
- Landing container: max 1140px, 24px gutters, sections 120px vertical padding.
- App shell: 240px sticky sidebar + fluid main (padding `clamp(18px,4vw,48px)`), main bottom padding leaves room for toasts.
- Dashboard grid: `1.4fr / 1fr` two columns; stat row `repeat(auto-fit,minmax(150px,1fr))`.
- **Breakpoint:** one major breakpoint at **880px**. Below it every multi-column grid becomes one column, sidebar becomes a horizontal wrapped nav, auth left panel hides.

## 7. Component Specifications

**Buttons** (pill, 700 weight, 12×20 padding; small 8×14, 14px)
- Primary (lime on forest): landing/dark areas. Hover lifts 2px with lime glow.
- Forest (solid): primary action on light surfaces. Ghost (outline, currentColor). Danger (red-soft fill, red text).
- Disabled: 45% opacity, not-allowed, no hover effect. Always paired with an explanation nearby.

**Badges:** pill, 12px 700, leading 7px dot in `currentColor`. Variants: Available (orange), Booked (green), Cancelled (red), Neutral (line/muted).

**Inputs:** 14px radius, 1.5px `--line` border, glass fill, 12×14 padding. Focus: `--forest-2` border + `0 0 0 4px rgba(34,160,107,.18)`. Labels 14px 700 above. Errors 13px red below.

**Cards:** 24px radius, 24px padding, glass fill/border/shadow.

**Meal ticket (signature)**
- Layout: left **stub** (min 96px, dashed 2px right border) containing a small label ("Owner") and the Enroll ID in mono 28px; right **body** with name, status badge, listing time, and booker line (`Booker <ID> <name>`) when booked.
- Notches: 14px circles on the perforation at top and bottom edges, transparent with glass border.
- Stub tint: available = orange 16% / booked = green 16%.
- "Mine" tickets get a 2px forest outline.
- Action (Book) sits right in the body row.

**Stat tile:** glass card, 40px display number, 13px muted label.

**Calendar cell:** square, 12px radius, day number + up to two 7px dots (orange left, green right). Selected = forest fill + shadow; today = forest-2 outline. Dots pop in (scale from 0, 0.4s).

**Tables:** 14px, muted header 500, 12px cell padding, 1px row dividers, horizontal scroll container on small screens.

**Modal:** centred glass card ≤460px over 55% forest scrim with 8px blur. Click-outside and Esc close.

**Toast:** bottom-centre pill, forest 78% with blur, 2.6s, slides up 30px.

**Prototype bar** (bottom floating switcher and clock simulator) is **demo-only; do not build**.

## 8. Landing Page Breakdown

Fixed nav (transparent, becomes glass after 40px scroll): logo, How it works, Product, Calendar, Sign in.

1. **Hero** (forest, canvas crumbs, three floating glass tickets): headline "Good food should never go to waste." CTAs: *Get started* (lime, to Sign in), *Explore how it works* (scrolls). Tickets bob ±14px; the top ticket flips Available/Booked every 3.2s.
2. **Problem** (pinned, 4 beats): list of four statements highlights in sequence (orange left border) while a chat card fades messages in, showing the manual scramble.
3. **Solution** (forest): "One platform. Every meal connected." SVG with owner ID 1011 (orange) and booker 1032 (green), dashed lime path, orange dot travelling along it.
4. **How it works:** three cards (Step 01 Share, 02 Book, 03 Collect; numbering is valid because this is a real sequence) + flow strip: Meal owner, Available meal, Booker, Lunch counter ("Serve 1011", lime node). The owner ID persists across the strip.
5. **Product preview:** forest frame (32px radius) with glass dashboard: today status, counts, four tickets, mini calendar.
6. **Activity calendar:** copy + legend (Orange shared / Green booked) + November calendar whose dots animate in on scroll.
7. **Final CTA** (forest): "Make every meal count." Button *Sign in to LunchShare*.
8. **Footer:** brand, About, How it works, Sign in, © line.

## 9. Scroll Animation Specification

GSAP 3.12 + ScrollTrigger (CDN, pinned versions in production via npm).
- Hero entrance: `h1, p, buttons` y+30, opacity 0, stagger .1, .8s `power3.out`.
- Hero tickets: infinite yoyo y ±14px, 2.6–3.4s `sine.inOut`.
- Problem: ScrollTrigger pin, `end: +=1200`, scrub; progress/4 selects active step; chat bubbles revealed up to step+1, others 0.15 opacity.
- How it works: cards and flow nodes y+40, fade, stagger .12 at `top 80%`.
- Calendar dots: scale 0 to 1, stagger .02, once at `top 80%`.
- SVG `animateMotion` 3.2s loop for the connection dot.
- Canvas: ≤40 particles (`width/30`), 1–3px radius, upward drift .1–.4px/frame.
- **Reduced motion:** skip all GSAP, stop canvas loop, disable CSS transitions/animations, set `scroll-behavior:auto`. Content must remain fully readable.
- Pause canvas when the hero is offscreen (add in implementation).

## 10. Authentication Pages

**Sign in** (split screen): left forest panel with logo, an owner ticket sample, "Sign in with the ID on your lunch pass.", note "No public sign-up. Ask an admin for access." Right: form.
- Fields: Enroll ID (numeric keyboard, `autocomplete=username`), Password (Show/Hide toggle), "Keep me signed in on this device (7 days)" (visual of the 7-day refresh token).
- States: idle; loading (button disabled, "Signing in…"); field errors ("Enter your Enroll ID."); `INVALID_CREDENTIALS` shows a single generic message under password (never says which field was wrong); `ACCOUNT_INACTIVE`; `TOO_MANY_REQUESTS` (rate limit 5/min).
- Routing after success: `mustChangePassword` → Change password; role `ADMIN` → admin; else employee.

**Change password** (forced first login): fields Current, New, Confirm; strength meter of four segments (red, orange, yellow `#C9B800`, green) scoring length ≥8, mixed case, digit, symbol; helper text "Weak/Fair/Good/Strong"; mismatch error "Passwords don't match." Success toast then redirect. API errors: `INVALID_CURRENT_PASSWORD`, `PASSWORD_REUSE`, `PASSWORD_MISMATCH`, `VALIDATION_ERROR`. Replace stored tokens from the response. Same form is reused as the voluntary Password page in the employee app.

## 11. Employee Dashboard

Greeting ("Good morning, {first name}."), date, `ID {enrollId}`, and a deadline badge (green "Sharing & booking open until 1:45 PM" / red "closed").

Stat row: Available, Booked (org-wide), My shared meal, My booking.

Left column: **Share card**, then **Available now** tickets. Right column: **My booking**, **Recent activity**, **Calendar**.

**Share card states (all four required):**
1. Not shared + open: forest card, "Skipping lunch today?", *Share my meal* (lime).
2. Shared: orange "mine" ticket, "Shared at {time}", badge "Waiting for a booker"; note that sharing can't be withdrawn.
3. Booked by someone: same ticket turns green, shows booker `ID + name` *(not drawn separately; use the booked ticket variant)*.
4. Closed: "Listing is closed", button disabled, text "Meals can only be shared before 1:45 PM."

**Available ticket:** owner ID/name, listed time, *Book* button. Book disabled if `!listingOpen` or I already have a booking; replaced by a "Your meal" badge on my own ticket (button never shown).

**My booking card:** confirmed badge, green ticket "Collect for {owner ID}" with owner name and booked time. Cancellation: if `booking.cancellable` show *Cancel booking* + "You can cancel until 12:00 PM."; else grey notice "Cancellation closed at 12:00 PM. Ask an admin if you can't collect." Empty: "You haven't booked a meal today."

**Recent activity:** latest 10; Shared/Booked badge + one-line text + time.

**Today's meals page:** tickets, booked ones first as read-only, available with Book.
**My bookings / My sharing history / Meal detail / Profile** *(not in prototype)*: paginated lists of the same ticket with status badges and from/to date filters; meal detail shows all bookings including cancelled with timestamps.

## 12. Admin Dashboard

Sidebar: Overview, Employees, Bulk upload, Meals, Bookings, Reports & audit, Calendar.
- **Overview:** six stats (Total, Active, Today's shared, booked, available, cancelled), today's tickets, calendar.
- **Bookings:** table Owner / Booker / Status / Booked / action. *Cancel* opens a modal: mandatory reason (≥3 chars, ≤500), error "Enter at least 3 characters.", buttons *Cancel booking* (danger) / *Keep booking*. Cancelled rows show "Cancelled by admin" and the reason in quotes. Only today's bookings are cancellable (`BOOKING_NOT_TODAY` otherwise).
- **Meals:** left card "List a meal for an employee" with employee search (active only) and *List meal*; right column today's tickets with the line "Listed by {ID} {name} (admin)" vs "owner". The employee stays owner, admin is recorded as lister. Disabled when listing closed.
- **Reports & audit:** date picker, *Export CSV*, four stats, daily table (Owner, Listed by, Booker, Status), audit table (When, Actor, Action badge, Details as mono JSON). Filters for `action` and actor *(not in prototype)*.

## 13. Employee Management & Bulk Upload

**Employees:** search (name, email, Enroll ID), *Add employee*, *Bulk upload*; table columns Enroll ID (mono), Name (+ Admin badge), Email, Status, actions *Edit* / *Deactivate|Activate* (disabled for self: `CANNOT_DEACTIVATE_SELF`). Add/Edit modal: name, email, Enroll ID only. Footnote: passwords are never shown. Errors: `DUPLICATE_ENROLL_ID`, `DUPLICATE_EMAIL` inline. Active filter and pagination *(not in prototype)*.

**Bulk upload (3 steps, tab-style progress):**
1. Upload: dashed drop zone (hover/drag turns green), click or drag; *Download template*; hint "CSV or XLSX · up to 1 MB and 1,000 rows · columns: Employee Name, Email, Enroll."
2. Preview (calls `dryRun=true`): stats Total, Valid, Failed, Duplicate; row table (row number, name, email, Enroll, Valid or error badge). Button "Import {n} valid rows", ghost "Choose another file", note "Failed rows won't block valid ones."
3. Result (`dryRun=false`): imported count, failed count, *Download error report*, *Upload another*.
Import history table (File, Rows, Imported, Failed, By). Errors: `INVALID_IMPORT_FILE`, `PAYLOAD_TOO_LARGE`.

## 14. Calendar

Month card: header with Previous/Next circular buttons (labelled), month title, 7-column grid with weekday initials, dots as above, legend below. Selecting a date opens the **daily panel**: four stat tiles (Shared, Booked, Available, Cancelled) and tickets with owner and booker IDs/names; cancelled bookings listed in a separate group *(not in prototype; show red ticket variant with reason)*. A day with both activities shows both dots; cancelled-only days show no green dot (per API). Used by employees and admins with identical visuals.

## 15. Lunch Counter View

Dark full-screen (`#07261B` with blooms). Header: logo, "Serve by owner ID", live clock, "{n} to serve · {n} unclaimed". Table inside a glass container, large type (`clamp(18px,2.4vw,32px)`): **Owner ID** (mono, lime, 1.5× size), Owner, Booker ID, Booker, Status badge. Shows all shared meals, sorted by `ownerEnrollId` numeric-aware (the approved behaviour). No navigation, no login, no sensitive data; read-only, polls ~5s. `INVALID_COUNTER_KEY` shows a plain "This counter link isn't valid" screen.

## 16. Responsive Rules

- ≤880px: single-column grids; hero stage height 330px with 270px tickets; flow strip 2 columns; sidebar becomes a top wrap; landing nav hides text links, keeps Sign in.
- Tables scroll horizontally in `overflow-x:auto` wrappers.
- Tap targets ≥ 40px; calendar cells stay square.
- Counter targets ≥1080p displays; scale via `clamp`.
- *Not tuned in prototype:* admin tables on phones (consider card-per-row), modal height on small screens.

## 17. States

| State | Treatment |
|---|---|
| Loading | Shimmer skeleton blocks (`--line`/`--card` gradient, 1.2s), tickets keep their shape; buttons show "…ing" and disable |
| Empty | Sentence telling what to do next ("All shared meals are booked. Check back before 1:45 PM.") |
| Field error | Red 13px text under field, never alert boxes |
| Request error | Toast with message mapped from `code` (never from `message`) |
| Success | Toast, same verb as the button ("Meal shared.", "Booking cancelled.") |
| Closed windows | Disabled button + reason text |
| Race | `MEAL_NOT_AVAILABLE`: toast "Someone booked it first.", refetch list |
| Offline/API cold start | Banner "Waking up the server…" after 3s (free-tier Render) *(not in prototype)* |

## 18. Interaction Behaviour

- Polling every `pollingInterval` (default 5000 ms), paused when tab hidden; after any mutation invalidate `meals/today`, `dashboard/me`, `admin/dashboard`, `calendar`, history lists.
- Buttons reflect **server flags** (`listingOpen`, `cancellationOpen`, `booking.cancellable`); still handle error codes.
- Share is permanent (no unshare UI). Booking one meal per day disables other Book buttons.
- 401 → refresh once (serialised) → retry; failure → Sign in. `PASSWORD_CHANGE_REQUIRED` → Change password.
- CSV downloads use authenticated fetch to blob, not `<a href>`.
- Dates shown as `YYYY-MM-DD` strings without `new Date()` conversion; timestamps formatted in Asia/Dhaka.

## 19. Accessibility

- Visible focus: 3px orange outline, 2px offset, on every interactive element.
- Contrast: badge text colours are pre-darkened; status is never colour-only (always a text label).
- Calendar buttons carry `aria-label="YYYY-MM-DD"` plus a text summary of shared/booked counts (add in implementation); prev/next labelled.
- Modals: focus trap, Esc, return focus (to implement); toasts in an `aria-live="polite"` region.
- Form inputs have associated labels; password toggle is a button with state label.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`.
- Glass: provide `@supports not (backdrop-filter)` solid fallback (already in prototype); keep text on glass at ≥4.5:1 over the worst bloom.

## 20. Motion & Performance

- Budget: one canvas (≤40 dots), no 3D, no heavy images. Animate `transform`/`opacity` only.
- Backdrop-filter is the main GPU cost: limit stacked blurred layers, avoid blurring large scrolling lists with >30 elements (use solid `--card` on long tables), and no nested blurred parents.
- Load GSAP only on the landing route (dynamic import); app routes use CSS transitions.
- Fonts: preconnect, `display=swap`, subset to used weights.

## 21. Page & Component Inventory

**Pages:** `/` landing · `/login` · `/change-password` · `/dashboard` · `/meals` · `/my-bookings`* · `/my-shares`* · `/meals/[id]`* · `/calendar` · `/profile` (password) · `/admin` · `/admin/employees` · `/admin/employees/import` · `/admin/meals` · `/admin/bookings` · `/admin/reports` · `/admin/audit-logs` · `/admin/calendar` · `/counter`. (* = not in prototype)

**Components:** Logo, NavBar, Hero, ProblemStory, ConnectionDiagram, StepCards, FlowStrip, DashboardMock, Button, Badge, Input, PasswordInput, StrengthMeter, Card, StatTile, **MealTicket**, ShareCard, BookingCard, ActivityList, Calendar, DayPanel, DataTable, SearchBar, Modal, Toast, DropZone, ImportPreview, ImportHistory, EmployeeForm, CancelBookingDialog, EmployeePicker, AuditTable, Sidebar, DeadlineBadge, CounterBoard, Skeleton, EmptyState.

## 22. Screen to API Mapping

| Screen | Endpoints |
|---|---|
| Landing | none (static) |
| Sign in | `POST /auth/login`, `GET /settings` |
| Change password | `PATCH /auth/change-password` |
| App bootstrap/header/sign out | `GET /auth/me`, `POST /auth/logout`, `POST /auth/refresh` |
| Employee dashboard | `GET /dashboard/me`, `GET /meals/today`, `POST /meals/share`, `POST /bookings`, `POST /bookings/:id/cancel` |
| Today's meals | `GET /meals/today`, `POST /bookings` |
| Meal detail | `GET /meals/:id` |
| My shares / bookings | `GET /meals/my-shares`, `GET /bookings/my` |
| History | `GET /meals/history`, `GET /bookings/history` |
| Calendar | `GET /calendar?month=`, `GET /calendar/:date` |
| Admin overview | `GET /admin/dashboard`, `GET /meals/today`, `GET /calendar` |
| Employees | `GET/POST /admin/employees`, `PATCH /admin/employees/:id`, `PATCH /admin/employees/:id/status` |
| Bulk upload | `GET /admin/employees/import-template`, `POST /admin/employees/bulk-import?dryRun=`, `GET /admin/employees/imports`, `GET …/imports/:id`, `GET …/imports/:id/errors.csv` |
| Admin meals | `GET /admin/meals`, `POST /admin/meals/share` |
| Admin bookings | `GET /admin/bookings`, `POST /admin/bookings/:id/cancel` |
| Reports | `GET /admin/reports/daily?date=&format=` |
| Audit logs | `GET /admin/audit-logs` |
| Counter | `GET /counter/today` (key), `GET /settings` |

Field mapping examples: ticket stub = `meal.owner.enrollId`; "Listed by" = `meal.createdBy` (differs from owner for admin listings); booker line = `meal.booking.bookedBy`; calendar dots = `hasShared` (orange) / `hasBooked` (green).

## 23. Recommended Next.js Architecture

- **Next.js App Router, TypeScript, Tailwind (tokens above in `tailwind.config`), shadcn/ui primitives restyled to the tokens, TanStack Query, React Hook Form + Zod.**
- Server components for the landing page; client components for app screens (polling, mutations).
- `lib/api/client.ts`: fetch wrapper with Bearer token, single in-flight refresh, error-code mapping.
- `lib/auth`: token store (memory + refresh token in storage per team decision), `useMe()`, route guards by `role` and `mustChangePassword`.
- Hooks per resource (`useTodayMeals`, `useEmployeeDashboard`, `useBook`, `useShare`, `useCancelBooking`…) with `refetchInterval = pollingInterval` and `refetchIntervalInBackground=false`.
- Zod schemas mirror API validation (enrollId `[A-Za-z0-9_-]{1,20}`, password regex from the reference, reason 3–500).
- Counter route reads `?key=` and uses its own fetcher (no JWT).

## 24. Recommended Folder Structure

```
src/
  app/
    (public)/page.tsx                 # landing
    (auth)/login/page.tsx
    (auth)/change-password/page.tsx
    (employee)/layout.tsx             # shell + guards
    (employee)/dashboard|meals|my-bookings|my-shares|calendar|profile/
    (admin)/admin/layout.tsx          # role guard
    (admin)/admin/(overview|employees|employees/import|meals|bookings|reports|audit-logs|calendar)/
    counter/page.tsx
  components/
    ui/            # Button, Badge, Input, Card, Modal, Toast, Skeleton, DataTable
    brand/         # Logo, MealTicket, DeadlineBadge, StatTile
    landing/       # Hero, ProblemStory, ConnectionDiagram, StepCards, FlowStrip, DashboardMock
    meals/         # ShareCard, AvailableList, BookingCard, ActivityList
    calendar/      # Calendar, DayPanel
    admin/         # EmployeeTable, EmployeeForm, DropZone, ImportPreview, CancelBookingDialog, EmployeePicker, AuditTable
  lib/  api/ auth/ time/ (Dhaka formatting) validation/ motion/ (gsap helpers, reduced-motion)
  hooks/
  styles/globals.css                 # tokens, glass utilities, blooms
  types/api.ts                       # Person, Meal, Booking, DaySummary… (from reference §2)
```

## 25. Implementation Notes (HTML to Next.js)

1. Move CSS variables into `globals.css` and Tailwind theme; create utilities `.glass`, `.glass-dark`, `.bloom-light`, `.bloom-dark`.
2. Build **MealTicket** first (props: `owner`, `status`, `listedAt`, `booker?`, `mine?`, `action?`); reuse in dashboard, counter, calendar panel, admin lists.
3. Replace the prototype's global `S` state with server state (TanStack Query); the **simulated clock must be removed**. Drive disabled states from `listingOpen`, `cancellationOpen`, `booking.cancellable`.
4. Remove the prototype bar and all hard-coded users/passwords (`1018`, `1025`, `1001`, `Lsh@1234`). The default password must not appear in the UI.
5. Replace the fixed 2026 calendar generator with `GET /calendar?month=`; month navigation changes the query key.
6. Convert landing GSAP into a client component with `useGSAP`/cleanup and `ScrollTrigger.matchMedia` for reduced motion and mobile (disable pin below 880px as the prototype does).
7. Show Dhaka-time for timestamps; render date-only strings as-is.
8. Add the *(not in prototype)* screens and states listed above using existing tokens, then re-check contrast of text on glass.
9. Keep emoji-free, sentence-case copy and the verb consistency (Share, Book, Cancel booking) across buttons, toasts and errors.
10. Counter route: fullscreen friendly, no layout chrome, keep key out of logs and referrers.
