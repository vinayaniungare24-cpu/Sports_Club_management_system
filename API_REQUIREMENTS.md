# API requirements by frontend feature

## Scope and conventions

This specification is based on the Rally Sports Club HTML/JavaScript frontend and `sports_club_db.sql`. It treats the SQL tables and relationships as the data model. Existing browser-only demo behavior is not described as a live API. Proposed URLs use `/api/v1/` and Django REST Framework conventions. `{id}` means the database integer primary key; public codes such as `member_code` remain display/business identifiers.

The configured pages are `index.html`, `membership.html`, `login.html`, `admin-dashboard.html`, `signup.html`, `about.html`, `events.html`, `contact.html`, and `404.html` (nine build entry pages). Of these, eight are normal content/form pages; the 404 page has no API feature. The included `src/App.jsx` is a separate Campus Clubs React prototype and is not included as an active Vite build entry. It is excluded from the Rally API mapping unless that prototype is intended to ship.

All list responses should use DRF pagination, for example `{"count": 2, "next": null, "previous": null, "results": [...]}`. Public read endpoints may allow anonymous access. Administrative writes and private records require authenticated staff/admin permissions. Do not serialize password hashes, admin rows, or private member details publicly.

## Frontend feature map

| Page / component | User action or displayed data | SQL tables | Required API |
|---|---|---|---|
| Home (`index.html`): sports cards | Browse sports/program categories | `sports` | `GET /api/v1/sports/` (optional while content remains hardcoded) |
| Home: program/schedule content | See training sessions and coach/facility details | `training_schedules`, `sports`, `coaches`, `facilities` | `GET /api/v1/training-schedules/` |
| Home: event list | See selected upcoming events | `events`, `sports`, `event_registrations` | `GET /api/v1/events/?upcoming=true&page=...` |
| Home: facilities | Read facility details/status; current images/text are static | `facilities` | `GET /api/v1/facilities/` only if this content becomes database-driven |
| Home/about: coaches | Browse coach names and sport/specialty | `coaches`, `sports` | `GET /api/v1/coaches/` (optional while hardcoded) |
| Home achievements | Displays hardcoded totals (12 sports, 1,200 members, 18 coaches) | At most `sports`, `members`, `coaches`; no matching aggregate contract | No API currently; if made dynamic, use dashboard/public summary with defined, schema-derived metrics. Current figures do not match seed table counts and should not be represented as database values. |
| Membership (`membership.html`) | Compare plans; plan selection is passed to signup as `?plan=` | `membership_plans` | `GET /api/v1/membership-plans/`; signup dropdown should resolve a plan id rather than trust a display name |
| Signup (`signup.html`) | Submit name, email, phone, birthdate, gender, preferred sport, plan; password and confirmation are collected but this is expressly an enquiry | `membership_enquiries`, `sports`, `membership_plans` | `GET /api/v1/sports/`, `GET /api/v1/membership-plans/`, `POST /api/v1/members/enquiries/` |
| Signup conversion (staff workflow implied by enquiry schema, not present as a UI) | Mark enquiry contacted/rejected/converted and link a member | `membership_enquiries`, `members` | Admin list/detail, `PATCH /api/v1/membership-enquiries/{id}/`, custom `POST /api/v1/membership-enquiries/{id}/convert/` |
| Login (`login.html`) | Demo admin login with hardcoded demo credential check; no real login call | `admins` | Proposed production `POST /api/v1/auth/login/`; response must issue short-lived credentials and safe admin profile. Demo auth is not an existing API. |
| Admin dashboard: summary cards | Counts for members, active members, coaches, upcoming events, paid revenue, pending/overdue payments | `members`, `coaches`, `events`, `payments` | `GET /api/v1/dashboard/summary/` (custom aggregate) |
| Admin: recent registrations | Recent members ordered by joined date | `members`, `sports`, `membership_plans` | `GET /api/v1/members/?ordering=-joined_date&page_size=5` |
| Admin: member search/filter/table | Search name/email/code and filter status | `members`, `sports`, `membership_plans` | `GET /api/v1/members/?search=...&status=...&ordering=...&page=...` |
| Admin: add/edit/delete member dialog | Create, fully/partially edit, and delete demo member | `members`, `sports`, `membership_plans` | `POST`, `GET`, `PUT`, `PATCH`, `DELETE /api/v1/members/{id}/` plus list/detail. Financial FK restriction means deletion may return `409`; in normal practice prefer status deactivation. |
| Admin: sports chart | Counts members per sport | `sports`, `members` | `GET /api/v1/dashboard/sport-member-counts/` or `GET /api/v1/sports/?include_member_count=true` (custom aggregate) |
| Admin: membership mix | Plan price/period and member counts | `membership_plans`, `members` | `GET /api/v1/dashboard/plan-member-counts/` or plan list with aggregate field |
| Admin: events and schedule | Upcoming events with registration counts; schedule list | `events`, `event_registrations`, `training_schedules`, `sports`, `coaches`, `facilities` | Event list and `GET /api/v1/training-schedules/` |
| Admin: payment history | List payment/member/date/method/amount/status | `payments`, `members`, `membership_plans` | `GET /api/v1/payments/?ordering=-payment_date&page=...`; staff only |
| Admin: attendance list/status toggle | Read attendance and change Present/Absent | `attendance`, `members`, `training_schedules` | `GET /api/v1/attendance/?session_date=...`; `PATCH /api/v1/attendance/{id}/` |
| Admin: reset demo, drag/reorder cards/panels | Changes demo records/layout in localStorage | No persistent DB requirement for layout; demo reset is local only | None for layout/reset. A production reset endpoint must not be inferred from this demo button. |
| Events (`events.html`) | View event listings and save/remove local interest | `events`, `event_registrations` | `GET /api/v1/events/`; for official registration use authenticated `POST /api/v1/events/{id}/registrations/` and `DELETE /api/v1/events/{id}/registrations/me/`. Current button is local-only and explicitly not a reservation. |
| Contact (`contact.html`) | Submit name/email/topic/message | `contact_messages` | `POST /api/v1/contact/`; staff list/status workflow is not exposed in UI, but schema status may require admin inbox endpoints later |
| About (`about.html`) | Static mission, achievements, and coaches | No live form/action; optional `coaches` read only if dynamic | No required API while page remains static |
| 404 | Informational navigation | None | None |

## Request and response contracts for frontend writes

### Membership enquiry

`POST /api/v1/members/enquiries/`, anonymous. The UI submits multipart `FormData`; DRF should accept multipart and/or JSON.

```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "phone": "+91 98765 43210",
  "birthdate": "2000-01-31",
  "gender": "Man",
  "sport_id": 1,
  "plan_id": 2
}
```

The database enquiry `sport_id` and `plan_id` are nullable, but the current form requires both. `password` and `confirmPassword` are collected by the form, yet SQL explicitly says not to store them in `membership_enquiries`, and signup is an enquiry rather than account creation. They must not be silently copied into this request. Either remove those controls from the UI in a separately approved UI task, or specify a distinct account-registration flow before transmitting credentials. A successful response should be `201` with `{ "id": 123, "status": "New", "created_at": "..." }`, without echoing sensitive form content unnecessarily.

### Contact enquiry

`POST /api/v1/contact/`, anonymous. The current form uses multipart `FormData`.

```json
{ "name": "Aarav Sharma", "email": "aarav@example.com", "topic": "Facilities", "message": "Please share tour times." }
```

`topic` must be one of `Membership`, `Sports and programs`, `Facilities`, `Events`, `Other`. `status` is server-assigned as `New`; clients must not set it. Return `201` with an id/status/created timestamp and no internal fields.

### Member create/update

The demo dialog currently sends `name`, `email`, `phone`, `sport`, `plan`, `status`; production requests must use FK ids (`sport_id`, `plan_id`) and database naming (`joined_date`). Creation also needs `member_code` and `joined_date`, both required by SQL. The form omits both, so the API must either generate them server-side (documented policy) or the UI must collect/receive them. `birthdate`, `gender` are nullable. Never accept `password_hash` from this admin form. Creation `POST` should return `201`; update bodies may use `PUT` or `PATCH`; uniqueness errors should be `400` validation responses.

### Attendance update

`PATCH /api/v1/attendance/{id}/` body `{ "status": "Absent" }` (allowed values: `Present`, `Absent`, `Expected`). Current demo toggles only Present/Absent; if current state is Expected, it sets Present. The API should return the updated attendance representation.

### Event registration

The schema requires `event_id` and `member_id` and enforces one registration per pair. A logged-in member-facing flow can use `POST /api/v1/events/{id}/registrations/` with no member id in client input (derive it from the authenticated user); response `201` includes registration id and event summary. `DELETE /api/v1/events/{id}/registrations/me/` cancels their registration. Anonymous “save interest” is not representable in this schema; do not persist it as an official registration without member identity/consent.

## API configuration audit

`config/api.js` defines unversioned paths for sports, sessions, members, facilities, coaches, membership plans, events, payments, attendance, training schedules, contact, member enquiries, and login. `services/club-service.js` can GET any configured collection and POST the two enquiry kinds, but no page currently calls that service. Actual requests are limited to the contact form and signup form when seed mode is disabled. The member login form always uses the demo local sign-in branch. `api-client.js` supports bearer tokens supplied by callers but has no token lifecycle or persistence.

The `sessions: '/sessions'` constant is unsupported by the SQL and duplicates the concept represented by `/training-schedules/`. Remove/alias it to the schema-backed resource before integration. Configured paths omit `/api/v1`, while this specification standardizes on versioned paths. Signup currently sends all form fields as `FormData`, including password and confirmation, despite the SQL's explicit prohibition on storing those values with enquiries. Contact and signup do not currently map selected sport/plan display strings to their FK integer ids. No endpoint calls are implemented for admin CRUD, event registration, attendance, payment, dashboard aggregates, logout, or token refresh.
