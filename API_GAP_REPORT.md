# API gap report

## Audit summary

| Measure | Finding |
|---|---|
| Frontend pages/build entries reviewed | 9: home, membership, login, admin dashboard, signup, about, events, contact, and 404. Eight are normal product pages; 404 is static. |
| Database base tables analyzed | 13, plus 6 SQL views, 2 triggers, and 1 stored procedure. |
| Frontend feature groups requiring or potentially requiring APIs | 17: public sport directory, program schedule, events, facilities, coaches, plans, signup selectors, membership enquiry, login, admin dashboard aggregates, member list/search/filter, member CRUD, sports/plan aggregates, payment history, attendance, event registrations, and contact. Some directory and marketing data remain hardcoded today, so their API use is conditional. |
| Existing configured API paths | 13 keys in `config/api.js`: sports, sessions, members, facilities, coaches, plans, events, payments, attendance, schedules, contact, signup, login. |
| Existing network call sites | 2 actual POST call sites: signup to `/members/enquiries`, contact to `/contact` (only with seed mode off). No collection getter is called by the HTML pages. |
| Existing versioned API calls | 0. Paths are unversioned. |
| Required endpoint operations in this proposal | 47 distinct method/path operations including core read/write, auth, business actions, and schema-backed staff workflows. Optional workflows are explicitly marked in `API_ENDPOINTS.md`. |
| Existing operations implemented against a backend | 0 confirmed. The two calls are client call sites only; there is no backend in the project and no live integration can be verified. |
| Frontend operation coverage | 0% live against backend. In the browser demo, member CRUD and attendance status toggle exist only in localStorage; they do not call the API. |
| Missing features | See prioritized gaps below. |

Counts are based on project entry configuration and source inspection. The unused `src/App.jsx` contains a separate Campus Clubs prototype and is not part of Vite's configured build inputs; if it is intended to ship, its auth, clubs, dashboard, and admin features need a separate schema/API design because this SQL has no campus-club tables.

## Endpoint and operation gaps

### P0: resolve before backend implementation

1. **Version/base-path mismatch.** `config/api.js` uses unversioned routes; this specification uses `/api/v1`. Align the client constants before implementing the backend.
2. **Unsupported `/sessions`.** The schema contains `training_schedules`, not a `sessions` table. Remove or map the `sessions` key to `/api/v1/training-schedules/`.
3. **Signup password mismatch.** Signup currently sends password and confirmation as part of its `FormData`; SQL explicitly defines signup as an enquiry and says not to store these values in `membership_enquiries`. Do not send them to the enquiry API. A separate member account creation/auth design would need to be agreed and documented first.
4. **Signup/member foreign keys.** Signup sends sport/plan text labels, not SQL ids. Add reference data loading/integration and submit `sport_id`/`plan_id`.
5. **Admin member create cannot satisfy schema.** Dialog has no `member_code` or `joined_date`, though both are required. It can also submit an empty phone, while SQL requires phone. Define server generation or provide fields before using `POST /members/`.
6. **Delete semantics conflict.** Demo delete says payments and attendance are removed. SQL prevents member delete when payment records exist (`ON DELETE RESTRICT`) and cascades attendance. API must surface blocked deletion and the frontend should favor `Inactive` status.
7. **No production authentication.** Login is permanently routed to `signInDemoAdmin`; it does not call `API_ENDPOINTS.login`. Admin dashboard reads a browser demo session. Production login, refresh, logout, current-user, and protected route handling are absent.
8. **Client constants versus methods.** `API_ENDPOINTS.login` exists but is never used; `API_ENDPOINTS.sessions` is not schema-backed; `services/club-service.js` supports collection GET but no frontend uses it. Configured path presence is not implementation.

### P1: missing interactive API coverage

- Admin dashboard has no backend GETs for members, payments, attendance, events, schedules, coaches, sports, plans, or dashboard aggregates.
- Member create/edit/delete are local-only. Required endpoints are GET list/detail, POST, PUT/PATCH, DELETE (with payment restriction behavior).
- Member search and status filtering run in memory over the demo array. Server query params (`search`, `status`, `ordering`, pagination) are needed when live data is connected.
- Attendance toggle is local-only. Missing backend list/detail and PATCH; no attendance record creation UI currently exists.
- Event page save-interest actions persist to localStorage and explicitly do not reserve a place. Missing event list/detail backend calls and authenticated registration/cancel actions if official booking is desired.
- Signup plan/sport selectors are hardcoded. Missing reference list API integration.
- Membership page content is hardcoded. Missing plan GET integration if plans must be administrable/data-driven.
- Home and about pages use hardcoded sports, coaches, facilities, schedules, events, and aggregate counts. Their API use is conditional on replacing marketing copy with live data.
- Payment list is read-only in current UI. Missing GET endpoint integration. No payment collection/creation flow is present; do not invent a client payment API solely because a `payments` table exists.
- No list/detail/status workflow exists for `contact_messages` or `membership_enquiries`. Tables support staff inbox functions, but the current frontend does not provide those screens; mark these APIs optional until such UI is built.

### P2: reports and relationship operations

- Event registration relationship endpoints are missing. The schema requires authenticated member identity, has unique event/member membership, and capacity enforcement. The current anonymous local interest feature cannot be mapped to an official database registration without an account identity.
- Coach-to-sport and schedule-to-sport/coach/facility are not selected via live reference APIs today. Schedule responses should represent the relationship ids and labels, including nullable coach/facility.
- Dashboard aggregate endpoints are not configured: overall counts, sport-member counts, plan-member counts, and registration counts. Views support some aggregates; revenue procedure/view supports monthly reporting.
- Membership enquiry conversion is schema-supported (`status=Converted`, nullable `member_id`) but no conversion UI/API exists. The custom atomic operation is recommended only when staff conversion UI is added.
- Contact inbox statuses and enquiry statuses imply operational workflows that the current site does not expose.

## CRUD coverage by database entity

“Required now” means operations used by an existing live-facing or demo feature, not a presumption that all database tables need public CRUD. Browser demo operations do not count as backend coverage.

| Entity | Frontend needs | Proposed coverage | Current live coverage |
|---|---|---|---|
| `admins` | Authenticate only | Custom POST login, token refresh, logout, current identity; no public CRUD | None; demo-only local auth |
| `sports` | Read directory and selector | GET list/detail; admin writes absent from UI | None |
| `membership_plans` | Read plans/select option | GET list/detail; admin writes absent from UI | None |
| `coaches` | Read coach directory/schedule | GET list/detail | None |
| `facilities` | Read facility content/schedule | GET list/detail if dynamic | None |
| `members` | Admin table, filtering, add/edit/delete; signup enquiry is separate | GET list/detail, POST, PUT/PATCH, DELETE; one form/schema correction needed | None; demo localStorage only |
| `training_schedules` | Read schedule | GET list/detail | None |
| `events` | Read listings and registration count | GET list/detail | None; interest is browser-only |
| `event_registrations` | Official registration is not currently implemented | POST/GET current/delete current and staff roster if booking is enabled | None |
| `payments` | Admin read history and derived totals | GET list/detail; writes only if a reconciliation UI is added | None |
| `attendance` | Admin read and update status | GET list/detail, PATCH | None; toggle localStorage only |
| `contact_messages` | Public form create | POST; staff inbox/status endpoints optional | POST call site exists, not connected to a backend |
| `membership_enquiries` | Public enquiry create | POST; staff workflow optional | POST call site exists, not connected to a backend |

There is no meaningful global CRUD percentage when tables have different intended exposure and no UI for many write operations. For the currently surfaced admin actions, **0 of 2 action families are API-backed** (member CRUD; attendance status update). For the two public form submission families, **0 of 2 are confirmed backend-integrated** (contact; membership enquiry), although both have request call sites. The 13 schema tables are mapped; read/write completeness is intentionally not claimed for entities without UI requirements.

## Missing custom business endpoints

| Endpoint | Reason | Priority |
|---|---|---|
| `POST /api/v1/auth/login/`, refresh, logout, me | Production auth absent; `admins` table is auth-only | P0 |
| `GET /api/v1/dashboard/summary/` | Six dashboard statistic cards | P1 |
| `GET /api/v1/dashboard/sport-member-counts/` | Sports chart; schema view exists | P1 |
| `GET /api/v1/dashboard/plan-member-counts/` | Plan chart; schema view exists | P1 |
| `POST /api/v1/events/{id}/registrations/`, `DELETE .../me/` | Schema relationship, conditional on official registration/account feature | P2 |
| `POST /api/v1/membership-enquiries/{id}/convert/` | Converts an enquiry to a member and links `member_id` atomically; no current staff UI | P2 |
| `GET /api/v1/reports/monthly-income/` | Stored view/procedure support; no current report UI | P2/optional |

## Pagination, search, filters, and sorting

- **Members:** server-side `search` over name/email/member_code; `status`, `sport_id`, `plan_id`; `ordering` by name/joined date/status; page/page_size.
- **Events:** `upcoming`/`past`, sport, date range, search, ordering, pagination; include registration count and nullable capacity, not member roster publicly.
- **Schedules:** sport, coach, facility, weekday, active flag; pagination if data volume warrants.
- **Attendance:** date, member, schedule, status; pagination.
- **Payments:** member, status, method, date range, ordering; pagination, admin-only.
- **Contact/enquiry staff queues:** status/search/ordering/pagination only if those inbox screens are added.
- **Reference data:** active/status/sport filters as documented in `API_ENDPOINTS.md`; current static directories do not yet expose search/filter controls.

## DRF compatibility and remaining issues

The proposed paths, methods, serializers represented by JSON contracts, status codes, filtering, pagination, and object-level permissions are compatible with Django REST Framework. Authentication token choice is a backend decision; the frontend already supports a caller-supplied bearer token but does not implement token lifecycle. Enforce SQL constraints and FK behavior in the API, return safe field-level validation errors, and translate trigger/capacity violations into stable API errors.

Remaining decisions before backend implementation: whether to remove the password controls from the enquiry form or define real member account registration; member code/date generation policy for the admin form; whether event interest is to remain local or become authenticated registration; whether home/about marketing data should be static or API-driven; and whether contact/enquiry staff inboxes and payment reconciliation screens are in scope. This audit documents these gaps and does not change the frontend or implement a backend.
