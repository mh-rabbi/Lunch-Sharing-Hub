# Neoscoder LunchShare
## Software Requirements Specification (SRS) & Project Development Plan

**Version:** 2.0  
**Status:** Final Business Requirements  
**Project Type:** Internal Web Application  
**Organization:** Neoscoder  
**Target Users:** Approximately 45 Employees  
**Frontend:** Next.js + TypeScript  
**Backend:** NestJS + TypeScript  
**Database:** PostgreSQL  
**Deployment Budget:** $0 (Free-tier infrastructure)

---

# 1. Project Overview

## 1.1 Introduction

Neoscoder LunchShare is an internal web-based application designed to digitize and simplify the daily employee lunch-sharing and booking process.

Currently, employees coordinate meal sharing through a chat group. When an employee cannot attend the office but has an allocated meal, they share their Enroll ID in the group. Another employee can use that Enroll ID to collect the meal from the lunch counter.

This manual process creates several operational difficulties:

- Employees must communicate manually through a chat group.
- Available meals are not centrally organized.
- Multiple employees may attempt to claim the same meal.
- There is no reliable booking confirmation.
- Tracking meal owners and bookers is difficult.
- There is no centralized historical record.
- Administrators have no dedicated management interface.

Neoscoder LunchShare will replace this manual workflow with a centralized application where employees can share their allocated meals, other employees can book them, and administrators can manage the entire process.

## 1.2 Project Objectives

1. Digitize the existing lunch-sharing process.
2. Provide centralized employee account management.
3. Allow administrators to register employees individually or through bulk upload.
4. Allow employees to share their allocated meals.
5. Allow administrators to list meals on behalf of employees.
6. Allow employees to book available meals.
7. Display meal owner and booker information together.
8. Prevent duplicate bookings.
9. Implement booking cancellation with a fixed deadline.
10. Provide a calendar-based activity overview.
11. Maintain daily meal-sharing and booking history.
12. Deploy the application using free-tier infrastructure.

## 1.3 Project Scope

### Included in MVP

- Admin-managed employee registration.
- Bulk employee import.
- Manual employee creation.
- Default password assignment.
- Employee login using Enroll ID and Password.
- Employee-controlled password change.
- Employee meal sharing.
- Admin meal listing.
- Meal booking.
- Booking cancellation.
- Automatic dashboard updates through polling.
- Monthly calendar.
- Daily activity summaries.
- Employee dashboard.
- Admin dashboard.
- Lunch counter dashboard.
- Historical records.
- Basic reporting.

### Excluded from MVP

- Payment processing.
- Attendance system integration.
- Automated HR integration.
- Native mobile applications.
- Push notifications.
- Meal menu selection.
- Automatic verification of physical meal collection.

---

# 2. User Roles & Permissions

The system will support two primary roles.

## 2.1 Employee

Employees can:

- Sign in using their registered Enroll ID and Password.
- View today's available meals.
- Share their own allocated meal.
- Book another employee's available meal.
- Cancel their own booking within the allowed cancellation period.
- View their booking status.
- View who booked their shared meal.
- View their sharing and booking history.
- Access the monthly calendar.
- Change their own password.
- Update permitted profile information, if enabled.

Employees cannot:

- Register themselves without an administrator-created account.
- List meals on behalf of another employee.
- Book their own meal.
- Modify another employee's booking.
- Change another employee's password.
- Access administrative functions.

## 2.2 Administrator

Administrators can:

- Access the admin dashboard.
- Create employee accounts individually.
- Bulk upload employee accounts.
- View all registered employees.
- Update employee information.
- Activate or deactivate employee accounts.
- List meals on behalf of employees.
- View all meal listings.
- Book one available meal for themselves, subject to the same booking restrictions as employees.
- Monitor all bookings.
- Resolve exceptional booking situations.
- Access organization-wide calendar and history.
- Generate daily reports.

Administrators cannot directly change an employee's password under the normal account-management workflow. Password changes are performed by the employee through their own authenticated account.

---

# 3. Employee Management & Authentication

## 3.1 Employee Registration Policy

Public self-registration will not be available.

All employee accounts must first be created by an administrator.

Two registration methods will be supported:

1. Bulk Employee Upload.
2. Manual Employee Creation.

Only registered and active employee accounts can sign in.

## 3.2 Bulk Employee Upload

The admin panel shall provide a bulk upload feature.

An administrator can upload a CSV or Excel file containing employee information.

### Required File Columns

| Employee Name | Email | Enroll |
|---|---|---|
| Employee A | employee.a@neoscoder.com | 1025 |
| Employee B | employee.b@neoscoder.com | 1018 |
| Employee C | employee.c@neoscoder.com | 1032 |

The exact column names should be validated during import.

### Bulk Upload Workflow

1. Administrator opens Employee Management.
2. Selects Bulk Upload.
3. Downloads the sample import template.
4. Uploads the CSV or XLSX file.
5. System validates the file.
6. System checks for duplicate Enroll IDs and email addresses.
7. System displays an import preview.
8. Administrator confirms the import.
9. Employee accounts are created.
10. Each successfully created employee receives the configured default password.

### Default Password

All newly imported employees will initially receive:

`Lsh@1234`

The password must be hashed before being stored in the database.

The plaintext default password must never be stored in the database or application logs.

### Bulk Import Validation

The system must validate:

- Employee Name is required.
- Email is required.
- Email must have a valid format.
- Enroll ID is required.
- Enroll ID must be unique.
- Email must be unique.
- Duplicate rows within the uploaded file must be detected.
- Existing employee records must not be silently overwritten.

The system shall display:

- Total uploaded records.
- Successfully imported records.
- Failed records.
- Duplicate records.
- Validation error details with row numbers.

The administrator should be able to download an import error report.

A failed record must not prevent valid records from being imported.

## 3.3 Manual Employee Creation

Administrators can create an employee through a manual registration form.

### Required Fields

| Field | Type | Required |
|---|---|---|
| Employee Name | Text | Yes |
| Email | Email | Yes |
| Enroll ID | Text/Number | Yes |

### Workflow

1. Administrator opens Employee Management.
2. Clicks Add Employee.
3. Enters Employee Name, Email and Enroll ID.
4. Submits the form.
5. Backend validates uniqueness.
6. The employee account is created.
7. The default password `Lsh@1234` is assigned.
8. The account becomes available for login.

The same validation rules as bulk import must apply.

## 3.4 Employee Login

The login page will contain:

- Enroll ID
- Password

Example:

Enroll ID: 1025  
Password: Lsh@1234

The backend will validate credentials and issue an authenticated session.

Authentication requirements:

- Password hashing using Argon2 or bcrypt.
- JWT-based authentication.
- Secure refresh-token handling.
- Role-based authorization.
- Login rate limiting.
- Secure session termination on logout.

## 3.5 First Login Password Change

For security, the application should require employees to change the default password after their first successful login.

After changing the password, employees can access the normal dashboard.

The system should maintain a `must_change_password` flag for this purpose.

## 3.6 Change Password

Employees can change their own passwords from the Profile or Account Settings page.

Required fields:

- Current Password.
- New Password.
- Confirm New Password.

Validation rules:

- Current Password must be correct.
- New Password must meet password-strength requirements.
- New Password and Confirm New Password must match.
- The new password must be securely hashed.
- Other active sessions should be invalidated after a successful password change, or require reauthentication.

Only the authenticated employee can change their own password.

Administrators cannot view employee passwords or change them directly.

Password recovery/reset procedures are outside the initial MVP scope and should be defined separately if needed.

---

# 4. Meal Sharing / Listing Module

## 4.1 Employee Meal Listing

Employees can publish their own allocated meal.

### Workflow

1. Employee signs in.
2. Opens Today's Lunch dashboard.
3. Clicks Share My Meal.
4. Confirms that they will not collect their allocated meal.
5. The backend validates eligibility and deadline.
6. A meal-sharing record is created.
7. The meal appears in the Available Meals list.

Each listing must contain:

- Meal owner's Enroll ID.
- Meal owner's Name.
- Meal date.
- Listing timestamp.
- Listing creator.
- Meal status.

## 4.2 Admin Meal Listing

Administrators can list meals on behalf of registered employees.

### Workflow

1. Administrator opens Meal Management.
2. Selects Create Meal Listing.
3. Searches by Enroll ID, Name or Email.
4. Selects the employee.
5. Confirms the meal date.
6. Creates the listing.
7. The employee's Enroll ID and Name appear as the original meal owner.

### Important Ownership Rule

Two separate identities must be maintained:

- `owner_id`: The employee whose meal is being shared.
- `created_by`: The authenticated employee or administrator who created the listing.

An administrator creating a listing for Employee A must not become the meal owner.

All administrator-created listings must be recorded in the audit log.

## 4.3 Meal Listing Deadline

Daily meal listing is permitted until:

**1:45 PM (Asia/Dhaka).**

Rules:

- Listings can be created before the deadline.
- Listings after the deadline must be rejected.
- The deadline applies to both employee-created and admin-created listings.
- Past-date meal listings are prohibited.
- An employee can list at most one meal per day.
- Duplicate meal listings must be prevented.

---

# 5. Meal Booking Module

## 5.1 Booking Workflow

1. Employee opens the available-meal dashboard.
2. System displays all eligible meals.
3. Employee selects a meal.
4. System displays the original meal owner's information.
5. Employee clicks Book This Meal.
6. Backend validates the request.
7. A booking record is created.
8. The meal status changes to BOOKED.
9. The dashboard displays both owner and booker information.

## 5.2 Booking Information

The dashboard must display:

| Field | Description |
|---|---|
| Owner Enroll ID | Original meal owner's ID |
| Owner Name | Original meal owner's name |
| Booked By Enroll ID | Booker's ID |
| Booked By Name | Booker's name |
| Meal Date | Meal date |
| Booking Time | Booking timestamp |
| Status | Current booking status |

Example:

| Meal Owner | Booked By | Status |
|---|---|---|
| 1025 - Employee A | 1018 - Employee B | BOOKED |
| 1032 - Employee C | 1045 - Employee D | BOOKED |
| 1055 - Employee E | — | AVAILABLE |

The lunch counter must use the original meal owner's Enroll ID for meal collection.

## 5.3 Booking Business Rules

- Only authenticated, active employees can book.
- Employees cannot book their own meals.
- An employee can book at most one meal per day.
- Administrators are subject to the same booking restriction.
- Only AVAILABLE meals can be booked.
- A meal can have only one active booking.
- Booking must happen before the listing deadline.
- Booking must be protected against concurrent requests.
- Successful booking information must be stored permanently.

---

# 6. Booking Cancellation

Employees can cancel their own bookings before the cancellation deadline.

## 6.1 Cancellation Deadline

**11:59 AM (same day), Asia/Dhaka.**

Technical cutoff:

`12:00:00 PM` exclusive.

This means:

- Cancellation is allowed before 12:00 PM.
- Cancellation is rejected at or after 12:00 PM.
- A booking made after 12:00 PM cannot be cancelled.
- A meal listed after 12:00 PM can still be booked until 1:45 PM.
- Such a booking is immediately non-cancellable.

## 6.2 Cancellation Workflow

1. Employee opens My Bookings.
2. Selects an active booking.
3. Clicks Cancel Booking.
4. Confirms the cancellation.
5. Backend validates booking ownership.
6. Backend checks the cancellation cutoff.
7. Booking status changes to CANCELLED.
8. The original meal becomes AVAILABLE again.
9. Dashboard updates automatically.

## 6.3 Cancellation Rules

- Only the employee who booked the meal can cancel it.
- Cancellation after 12:00 PM is prohibited.
- Cancelled bookings remain in historical records.
- Original meal ownership must remain unchanged.
- The released meal can be booked by another eligible employee before the listing deadline.
- The same employee can book another available meal after cancellation, subject to daily booking restrictions and deadlines.

Administrator intervention for exceptional situations must be auditable.

---

# 7. Calendar & Daily Activity Module

The application must provide a monthly calendar showing meal-sharing and booking activity.

## 7.1 Calendar Color Indicators

| Color | Meaning |
|---|---|
| Orange | At least one meal was shared/listed |
| Green | At least one meal was successfully booked |
| Orange + Green | Both sharing and booking activities occurred |
| No color | No recorded activity |

A day containing both booked and unbooked shared meals should display both activity indicators.

Cancelled bookings alone must not count as successful booking activity.

## 7.2 Calendar Navigation

Employees and administrators can:

- View the current month.
- Navigate to previous months.
- Navigate to upcoming months.
- Select a particular date.
- View all meal-sharing records for that date.
- View booked meals.
- View available meals.
- View cancelled bookings.
- View owner and booker details.

## 7.3 Daily Activity Summary

When a date is selected, the application should display:

- Total shared meals.
- Total successfully booked meals.
- Currently available meals.
- Cancelled bookings.

Example:

| Date | Shared | Booked | Available | Cancelled |
|---|---:|---:|---:|---:|
| 01 Nov | 12 | 9 | 3 | 1 |
| 02 Nov | 8 | 8 | 0 | 0 |
| 03 Nov | 10 | 6 | 4 | 2 |
| 04 Nov | 5 | 3 | 2 | 0 |

The counts represent the activity recorded for the selected date.

## 7.4 Calendar API

GET /api/v1/calendar?month=2026-11

GET /api/v1/calendar/2026-11-01

The monthly endpoint should return activity counts and indicator states.

The daily endpoint should return detailed meal records, owner information, booker information and current statuses.

---

# 8. Dashboard Requirements

## 8.1 Employee Dashboard

The dashboard must contain:

- Welcome message.
- Employee name and Enroll ID.
- Today's date.
- Available meals count.
- Booked meals count.
- My shared meal status.
- My booking status.
- Available meal listings.
- Owner and booker details.
- Monthly calendar.
- Daily activity summary.
- Recent activity.

## 8.2 Admin Dashboard

The admin dashboard must contain:

- Total registered employees.
- Active employees.
- Today's shared meal count.
- Today's booked meal count.
- Currently available meals.
- Cancelled booking count.
- Employee management.
- Bulk employee upload.
- Manual employee creation.
- Meal management.
- Booking management.
- Calendar overview.
- Historical records.
- Daily reports.

## 8.3 Lunch Counter Dashboard

A dedicated read-only dashboard should be available for the lunch counter.

It must display:

| Owner Enroll ID | Owner Name | Booker Enroll ID | Booker Name | Status |
|---|---|---|---|---|
| 1025 | Employee A | 1018 | Employee B | BOOKED |
| 1032 | Employee C | — | — | AVAILABLE |

Requirements:

- Large and readable Enroll IDs.
- Clear BOOKED and AVAILABLE statuses.
- Automatic updates.
- No password or sensitive account information.
- Easy identification of the original meal owner's Enroll ID.

---

# 9. Automatic Dashboard Updates

The MVP shall use polling instead of WebSockets.

Recommended polling interval: 5 seconds.

Requirements:

- New listings appear automatically.
- Successful bookings update the meal status.
- Booker's information appears automatically.
- Cancelled bookings release the meal.
- Dashboard updates must not require manual page refresh.
- Polling should pause or reduce when the browser tab is inactive.
- Polling must not create excessive database load.

Recommended implementation: TanStack Query with refetchInterval.

---

# 10. Database Design

Recommended database: PostgreSQL.

## 10.1 employees

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| enroll_id | VARCHAR | Unique Enroll ID |
| name | VARCHAR | Employee Name |
| email | VARCHAR | Unique Email |
| password_hash | VARCHAR | Hashed Password |
| role | ENUM | EMPLOYEE / ADMIN |
| is_active | BOOLEAN | Account Status |
| must_change_password | BOOLEAN | First-login password requirement |
| created_at | TIMESTAMP | Creation Time |
| updated_at | TIMESTAMP | Last Update |

## 10.2 meal_shares

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| owner_id | UUID | Original Meal Owner |
| created_by | UUID | Listing Creator |
| meal_date | DATE | Meal Date |
| status | ENUM | AVAILABLE / BOOKED / CANCELLED |
| created_at | TIMESTAMP | Listing Time |
| updated_at | TIMESTAMP | Last Update |

Important constraints:

- owner_id + meal_date must be unique.
- owner_id references employees.
- created_by references employees.
- The listing creator must be an authorized employee or administrator.

## 10.3 meal_bookings

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| meal_share_id | UUID | Shared Meal |
| booked_by | UUID | Booking Employee |
| status | ENUM | CONFIRMED / CANCELLED |
| booked_at | TIMESTAMP | Booking Time |
| cancelled_at | TIMESTAMP | Cancellation Time |

Important constraints:

- Only one active booking per meal.
- Only one active booking per employee per meal date.
- Historical cancelled bookings must be retained.
- Foreign keys must be enforced.

Use partial unique indexes or an equivalent transactional constraint strategy for active bookings.

## 10.4 system_settings

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| setting_key | VARCHAR | Setting Name |
| setting_value | VARCHAR | Setting Value |
| updated_at | TIMESTAMP | Last Update |

Initial settings:

- meal_listing_deadline = 13:45
- booking_cancellation_deadline = 12:00
- timezone = Asia/Dhaka
- dashboard_polling_interval = 5000

## 10.5 audit_logs

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| actor_id | UUID | Acting User |
| action | VARCHAR | Action Performed |
| entity_type | VARCHAR | Entity Type |
| entity_id | UUID | Affected Record |
| metadata | JSONB | Additional Information |
| created_at | TIMESTAMP | Event Time |

Important audit events:

- Employee creation.
- Bulk import.
- Employee deactivation.
- Admin meal listing.
- Admin booking.
- Admin booking cancellation or resolution.
- Employee password change.

## 10.6 Bulk Import Tracking

An optional import_batches table should be maintained for import history.

Suggested fields:

- id
- uploaded_by
- file_name
- total_rows
- successful_rows
- failed_rows
- created_at

This will help administrators track previous imports and investigate failed records.

---

# 11. Backend Architecture

Technology: NestJS + TypeScript + PostgreSQL.

Architecture: Modular Monolithic REST API.

Recommended modules:

1. AuthModule
2. EmployeesModule
3. EmployeeImportModule
4. MealsModule
5. BookingsModule
6. CalendarModule
7. AdminModule
8. ReportsModule
9. SettingsModule
10. AuditModule

Recommended supporting technologies:

- Prisma ORM or TypeORM.
- class-validator.
- Passport/JWT.
- Argon2 or bcrypt.
- Multer for file uploads.
- CSV/XLSX parsing library.
- Swagger/OpenAPI.
- Jest for testing.

All critical business rules must be enforced by the backend.

The frontend must never be treated as the final authority for deadlines, ownership, permissions or booking availability.

---

# 12. API Endpoint Planning

## 12.1 Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/v1/auth/login | Employee Login |
| POST | /api/v1/auth/refresh | Refresh Session |
| POST | /api/v1/auth/logout | Logout |
| GET | /api/v1/auth/me | Current User |
| PATCH | /api/v1/auth/change-password | Change Own Password |

There will be no public signup endpoint.

## 12.2 Employee Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/admin/employees | Employee List |
| POST | /api/v1/admin/employees | Manual Employee Creation |
| PATCH | /api/v1/admin/employees/:id | Update Employee |
| PATCH | /api/v1/admin/employees/:id/status | Activate/Deactivate |
| POST | /api/v1/admin/employees/bulk-import | Bulk Import |
| GET | /api/v1/admin/employees/import-template | Download Template |
| GET | /api/v1/admin/employees/imports/:id | Import Result |

## 12.3 Meal Sharing

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/v1/meals/share | Share Own Meal |
| POST | /api/v1/admin/meals/share | Admin Lists Meal |
| GET | /api/v1/meals/today | Today's Meal List |
| GET | /api/v1/meals/:id | Meal Details |
| GET | /api/v1/meals/my-shares | Own Sharing History |
| GET | /api/v1/meals/history | Meal History |

## 12.4 Booking

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/v1/bookings | Book Meal |
| GET | /api/v1/bookings/my | Own Bookings |
| POST | /api/v1/bookings/:id/cancel | Cancel Own Booking |
| GET | /api/v1/bookings/history | Booking History |

## 12.5 Calendar

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/calendar | Monthly Activity |
| GET | /api/v1/calendar/:date | Daily Activity Details |

## 12.6 Admin & Reports

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/admin/dashboard | Dashboard Statistics |
| GET | /api/v1/admin/meals | All Meal Records |
| GET | /api/v1/admin/bookings | All Booking Records |
| POST | /api/v1/admin/bookings/:id/cancel | Admin Resolution |
| GET | /api/v1/admin/reports/daily | Daily Report |

---

# 13. Booking Concurrency & Data Integrity

This is a critical technical requirement.

Scenario:

Employee 1018 and Employee 1020 both try to book Meal Owner 1025's meal at the same time.

Expected result:

- Only one booking succeeds.
- The second request receives HTTP 409 Conflict.
- The meal cannot be double-booked.

Recommended implementation:

1. Start a PostgreSQL transaction.
2. Lock the relevant meal-sharing row using SELECT FOR UPDATE.
3. Validate that the meal is AVAILABLE.
4. Validate the booking deadline.
5. Validate that the employee has not already booked another meal for the date.
6. Create the booking record.
7. Update the meal status to BOOKED.
8. Commit the transaction.

Database-level unique constraints must protect active bookings.

Frontend button disabling alone is insufficient.

---

# 14. Security Requirements

- Employee passwords must be securely hashed.
- Default passwords must never be stored in plaintext.
- Public account registration must be disabled.
- Employee creation must require administrator authorization.
- Admin endpoints must use role-based guards.
- Employees must only modify their own permitted information.
- Employees cannot change another employee's password.
- Employees cannot cancel another employee's booking.
- Bulk file uploads must validate file type, size and content.
- Upload parsing must reject invalid or malicious file content.
- Login endpoints must implement rate limiting.
- HTTPS must be enforced.
- Audit logs must record important administrative activities.
- Sensitive information must not be exposed in dashboard responses.

---

# 15. Non-Functional Requirements

## Performance

- Support approximately 45 employees.
- Dashboard API responses should generally complete within 1–2 seconds under normal conditions.
- Polling should not create excessive load.
- Booking operations must be transaction-safe.

## Reliability

- Database constraints must prevent duplicate records.
- Failed transactions must roll back.
- Historical booking records must be preserved.
- Database backup procedures should be established.

## Usability

- Responsive desktop and mobile UI.
- Simple booking process.
- Clear status indicators.
- Easy-to-use bulk upload workflow.
- Accessible calendar and counter dashboard.

## Maintainability

- Modular NestJS architecture.
- Reusable Next.js components.
- DTO-based validation.
- Centralized exception handling.
- Database migrations.
- Environment-based configuration.

---

# 16. Frontend Page Structure

## Public/Authentication

- Login Page.

## Employee Pages

- Dashboard.
- Today's Available Meals.
- Share My Meal.
- My Bookings.
- My Sharing History.
- Activity Calendar.
- Profile.
- Change Password.

## Admin Pages

- Admin Dashboard.
- Employee Management.
- Add Employee.
- Bulk Employee Upload.
- Import History.
- Meal Management.
- Booking Management.
- Activity Calendar.
- Reports.
- Audit Logs.

## Counter Pages

- Read-only Lunch Counter Dashboard.

Recommended frontend technologies:

- Next.js App Router.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- TanStack Query.
- React Hook Form.
- Zod.
- A calendar component such as FullCalendar or a lightweight custom calendar.

---

# 17. Free Hosting & Deployment

Recommended infrastructure:

| Component | Platform | Cost |
|---|---|---|
| Frontend | Cloudflare Pages | Free tier |
| Backend | Render | Free tier |
| Database | Neon PostgreSQL | Free tier |
| Repository | GitHub | Free |
| Domain | Platform subdomains | Free |

Suggested deployment:

- Frontend: lunchshare.pages.dev
- Backend: lunchshare-api.onrender.com
- Database: Neon PostgreSQL

Important considerations:

- Render free services may sleep after inactivity.
- Cold starts can delay the first request.
- Free-tier quotas may change.
- Database backups must be considered separately.
- Production reliability is not guaranteed by free tiers.

The architecture should remain portable to paid infrastructure in the future.

---

# 18. Development Roadmap

## Phase 1: Project Foundation

- Create GitHub repository.
- Initialize Next.js frontend.
- Initialize NestJS backend.
- Configure PostgreSQL.
- Configure Prisma or TypeORM.
- Establish database migrations.
- Configure environment variables.

## Phase 2: Authentication

- Implement employee login.
- Implement JWT authentication.
- Implement password hashing.
- Implement first-login password change.
- Implement own-password change.
- Implement role-based authorization.

## Phase 3: Employee Management

- Manual employee creation.
- CSV/XLSX bulk import.
- File validation.
- Duplicate detection.
- Import preview.
- Import error report.
- Employee activation/deactivation.
- Import history.

## Phase 4: Meal Sharing

- Employee meal listing.
- Admin meal listing.
- Owner and creator mapping.
- Listing deadline validation.
- Available meal dashboard.

## Phase 5: Booking Engine

- Booking APIs.
- Transactional booking.
- Duplicate booking protection.
- Daily booking restriction.
- Booking cancellation.
- Cancellation deadline validation.
- Booking history.

## Phase 6: Calendar & Dashboard

- Employee dashboard.
- Admin dashboard.
- Monthly calendar.
- Orange and green indicators.
- Daily activity statistics.
- Daily detail view.
- Polling-based updates.
- Lunch counter dashboard.

## Phase 7: Admin & Reporting

- Employee management UI.
- Meal management UI.
- Booking management UI.
- Daily reports.
- Audit history.

## Phase 8: Testing & Deployment

- Unit tests.
- Integration tests.
- Bulk import tests.
- Authentication tests.
- Booking concurrency tests.
- Cancellation tests.
- Calendar tests.
- Responsive UI testing.
- Production deployment.
- Initial employee import.

---

# 19. Testing & Acceptance Criteria

The MVP will be considered complete when all the following conditions are satisfied.

| Test Scenario | Expected Result |
|---|---|
| Admin manually creates employee | Account created |
| Admin uploads valid CSV/XLSX | Employees imported |
| Duplicate Enroll ID | Rejected |
| Duplicate email | Rejected |
| Invalid import row | Error reported |
| Employee login with default password | Success |
| Employee changes own password | Success |
| Employee attempts to change another password | Forbidden |
| Public signup attempt | Not available |
| Employee shares own meal | Success |
| Admin lists meal for Employee A | Employee A remains owner |
| Share meal after 1:45 PM | Rejected |
| Book available meal | Success |
| Book own meal | Rejected |
| Book an already-booked meal | Conflict |
| Two employees book simultaneously | Only one succeeds |
| Cancel before noon | Success |
| Cancel at or after noon | Rejected |
| Book meal after noon | Allowed before listing deadline |
| Calendar sharing indicator | Orange |
| Calendar booking indicator | Green |
| Both activities on same day | Both indicators |
| Dashboard polling | Updated data appears |
| Admin accesses management endpoints | Allowed |
| Employee accesses admin endpoints | Forbidden |

---

# 20. Future Enhancements

Potential version 2 features:

- QR-code-based meal verification.
- Email notifications.
- Automated daily meal reports.
- Employee attendance integration.
- Lunch counter check-in.
- Monthly employee activity statistics.
- Excel report exports.
- Progressive Web App installation.
- Automated account invitations.
- Multiple meal categories.

---

# 21. Final Business Configuration

| Configuration | Value |
|---|---|
| Total employees | Approximately 45 |
| Account creation | Admin only |
| Registration methods | Bulk upload / Manual |
| Bulk file formats | CSV / XLSX |
| Bulk upload columns | Employee Name / Email / Enroll |
| Default password | Lsh@1234 |
| First-login password change | Required |
| Login credentials | Enroll ID + Password |
| Password change | Employee only |
| Meal allocation | Manual sharing |
| Employee meal listing | Own meal only |
| Admin meal listing | On behalf of employees |
| Meal listing deadline | 1:45 PM |
| Cancellation cutoff | 12:00 PM exclusive |
| Daily booking limit | One meal per employee |
| Dashboard updates | 5-second polling |
| Calendar shared indicator | Orange |
| Calendar booked indicator | Green |
| Timezone | Asia/Dhaka |
| Database | PostgreSQL |
| Frontend | Next.js |
| Backend | NestJS |
| Hosting budget | $0/month |

---

**Document:** Neoscoder LunchShare SRS  
**Version:** 2.0  
**Status:** Consolidated Business Requirements  
**Next Milestone:** Database ERD, Schema Design and Technical Implementation Specification.