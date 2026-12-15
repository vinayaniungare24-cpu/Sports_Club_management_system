# SQL schema to frontend and API mapping

Source: `sports_club_db.sql` (MySQL 8.0.16+). This document treats the 13 `CREATE TABLE` entities as authoritative. Views, trigger, and stored procedure are listed separately because they are not base tables and should not be exposed as CRUD resources.

## Base table inventory

| Table | Keys, constraints, relationships | Frontend use | API mapping / exposure |
|---|---|---|---|
| `admins` | PK `id`; unique required `username`; required `password_hash`; nullable `full_name`, `email`; active flag; nullable last login | Demo login page exists, but it does not authenticate against SQL | Internal only. Login, refresh, logout, `me` endpoints; never expose list/detail or hash. Password hashes generated/verified by auth backend. |
| `sports` | PK `id`; unique required `name`; nullable `description`; `is_active` default true | Home sport categories, signup sport dropdown; dashboard aggregate | Public list/detail GET; referenced by coaches, members, schedules, events, enquiries. Admin writes not in current UI. |
| `membership_plans` | PK `id`; unique required `name`; nonnegative `price`; required enum period month/year; required `duration_days`; nullable description; active flag | Membership page and signup plan dropdown; dashboard plan mix | Public list/detail GET; FK from members, payments, enquiries. Plan/member aggregate API. No payment transaction endpoint is implied by plan selection alone. |
| `coaches` | PK `id`; required name and `sport_id`; optional specialty/email/phone; active flag; FK sport `ON DELETE RESTRICT` | Home/about coach directory and schedule details (mostly static) | Public list/detail GET with sport relationship; no current admin write UI. |
| `facilities` | PK `id`; unique required name; required type; enum status default Open | Home facility section currently editorial/static; schedule relationship | Public list/detail GET if facility content is made dynamic; no current edit UI. |
| `members` | PK `id`; unique required `member_code` (12), unique required email; required name/phone/plan/joined_date; nullable birthdate/gender/sport/password_hash; status enum default Pending; timestamps. `sport_id` nullable FK to sports (`SET NULL`); `plan_id` required FK to plans (`RESTRICT`) | Signup does not create a member; admin demo table/form provides create/edit/delete; summary/chart | Admin list/detail/create/update/delete; public member enquiry is a separate table. Exclude `password_hash`. Creation API must handle missing member_code/joined_date from current form. Payment relation may block delete. |
| `training_schedules` | PK `id`; required title/sport/days/start_time; nullable coach/facility; duration default 60; active flag. Sport FK `RESTRICT`; coach/facility FKs `SET NULL` | Home programs and admin schedule listing | Public list/detail GET, filter by sport/coach/facility/day. It replaces configured but schema-less `/sessions`. |
| `events` | PK `id`; unique required event_code; required title/sport/date/time/venue; nullable capacity; FK sport `RESTRICT` | Home and events page listings; admin upcoming list | Public list/detail GET and date/sport filters; registrations are separate. No event management UI. |
| `event_registrations` | PK `id`; required event/member FKs, both cascade delete; unique `(event_id, member_id)`; registered timestamp | Current event page stores interest only in localStorage; no official registration | Authenticated member custom registration/cancel endpoints; admin roster GET. Capacity trigger can reject inserts. Avoid exposing arbitrary member ids to anonymous clients. |
| `payments` | PK `id`; unique required `payment_code`; required member, amount > 0, date, enum method/status; nullable plan. Member FK `RESTRICT`; plan FK `SET NULL` | Admin payment history and dashboard totals only | Admin list/detail GET; no current payment creation/update control. If reconciliation flow added, POST/PATCH with trusted server-side payment rules. Sensitive financial record access restricted. |
| `attendance` | PK `id`; required member/activity/date/time; nullable schedule; status enum default Expected. Member FK cascades; schedule FK sets null | Admin attendance list and status toggle | Admin list/detail GET, PATCH status; POST only after check-in/create UI exists. |
| `contact_messages` | PK `id`; required name/email/message; enum topic default Other; status default New; created timestamp | Contact form POST | Anonymous create endpoint only; admin inbox/list/status endpoints are schema-justified but UI is not present. |
| `membership_enquiries` | PK `id`; required name/email/phone; optional birthdate/gender/sport/plan; enum workflow status default New; nullable member FK `SET NULL`; created timestamp | Signup form posts enquiry; related plan/sport selectors | Anonymous create. Staff list/detail/status and conversion endpoint are implied by status/member link but no staff workflow screen exists. Do not store signup password/confirmation here. |

## Relationship map

| Relationship | Cardinality / nullability | Database delete/update behavior | API representation / consideration |
|---|---|---|---|
| `sports` → `coaches` | One sport to many coaches; coach sport required | Sport delete restricted; update cascades | Coach includes `sport_id`; optionally nested sport summary; filter coaches by sport. |
| `sports` → `members` | One sport to zero/many members; member sport optional | Sport delete sets member `sport_id` null | Member response can include nullable sport id/label. |
| `membership_plans` → `members` | One plan to many members; member plan required | Plan delete restricted | Member includes `plan_id`; inactive plans should remain readable for historical members. |
| `sports` → `training_schedules` | One sport to many schedules; schedule sport required | Sport delete restricted | Schedule response includes sport id/label; sport filter. |
| `coaches` → `training_schedules` | One coach to many schedules; schedule coach optional | Coach delete sets schedule coach null | Return nullable coach id/label. |
| `facilities` → `training_schedules` | One facility to many schedules; schedule facility optional | Facility delete sets schedule facility null | Return nullable facility id/label. |
| `sports` → `events` | One sport to many events; event sport required | Sport delete restricted | Event includes sport id/label; sport/date filters. |
| `events` ↔ `members` via `event_registrations` | Many-to-many; unique per event/member | Both FKs cascade; unique pair prevents duplicate registration | Use event-scoped registration actions; current UI has no authenticated member identity. |
| `members` → `payments` | One member to many payments; payment member required | Member deletion restricted | Payment response includes member id and safe member display values; can block member DELETE. |
| `membership_plans` → `payments` | One plan to many payments; payment plan optional | Plan delete sets plan null | Preserve payment even if plan is removed; include nullable plan id. |
| `members` → `attendance` | One member to many attendance records; attendance member required | Member delete cascades attendance | Attendance responses should include member summary. |
| `training_schedules` → `attendance` | One schedule to many attendance rows; attendance schedule optional | Schedule delete sets schedule null | Preserve free-form activity after schedule deletion. |
| `sports` → `membership_enquiries` | One sport to many enquiries; enquiry sport optional | Sport delete sets null | Signup must submit valid id or null. |
| `membership_plans` → `membership_enquiries` | One plan to many enquiries; enquiry plan optional | Plan delete sets null | Signup plan selector references id. |
| `members` → `membership_enquiries` | One member may be linked to many enquiries; enquiry link optional | Member delete sets enquiry member null | Conversion action should create member and set enquiry status/member in one transaction. |

There are no declared one-to-one relationships. `event_registrations` represents the many-to-many link with its own surrogate PK and unique pair constraint. `training_schedules.days` is a MySQL `SET`; the API should serialize it as an array of weekday abbreviations, preserving only allowed values. `ENUM` values should be validated server-side.

## Database-derived reporting objects

| SQL object | Source and meaning | Frontend/API mapping |
|---|---|---|
| `v_member_details` | Member with sport/plan labels | Can inform member list serializer; not a writable resource. Note it inner-joins plan and left-joins sport. |
| `v_sport_member_counts` | Count members whose status is not Inactive by sport | Dashboard chart endpoint; uses a different count from total members. |
| `v_plan_member_counts` | Count non-Inactive members by plan | Dashboard plan chart endpoint. |
| `v_event_registration_counts` | Event with registration count | Event list/detail can return `registration_count`; avoid exposing member roster publicly. |
| `v_payment_details` | Payment with member code/name | Admin payment serialization; protect as financial/admin data. |
| `v_monthly_income` | Paid totals grouped by month | Reporting endpoint; current dashboard shows lifetime paid revenue rather than monthly. |
| `trg_payment_insert_activate`, `trg_payment_update_activate` | Paid payment activates a Pending member | A successful payment status change can change member status; responses/dashboard must reflect transaction result. |
| `trg_event_registration_capacity` | Rejects registration when non-null capacity is reached | Registration endpoint must convert SQL capacity rejection into a stable client error, preferably `409`. |
| `sp_monthly_income(year, month)` | Paid sum/count for one period | Optional report endpoint; not directly needed by the present UI. |

## Field and UI mismatches

1. Signup form sends `sport` and `plan` names; SQL expects nullable/reference `sport_id` and `plan_id` integers. Translate names to selected IDs via public GET endpoints.
2. Signup marks birthdate and gender required, although both SQL columns are nullable. This is a stricter frontend validation rule, not a schema constraint.
3. Signup collects `password` and `confirmPassword`, but enquiry schema has no password columns and its comment says not to store them. Exclude them from enquiry requests. The optional `members.password_hash` does not justify sending raw password into the enquiry endpoint.
4. Admin member dialog omits required `member_code` and `joined_date`, uses display-name sport/plan values instead of IDs, and allows blank phone although SQL requires it. Define server generation or adjust the form contract before implementing member create.
5. Admin delete confirmation promises deletion of payment records; SQL explicitly restricts member deletion when a payment exists. Report conflict to user; deactivate member where possible.
6. UI displays status/value enumerations from SQL reasonably for member/payment/attendance, but no payment editor or event capacity editor exists.
7. Database event dates, titles, sports and venues do not match several hardcoded `events.html` cards and home event cards (example: `Summer Courtside` and `Rally on the Sand` details differ). Live API data must replace static demo copy as a separate frontend integration task.
8. Home/about counts (`12`, `1,200`, `18`) do not equal supplied seed base records (10 sports, 8 members, 5 coaches) and SQL has no stored club metrics table. Do not claim these are SQL-derived API values without a defined aggregate/source.
