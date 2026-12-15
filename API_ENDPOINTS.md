# API endpoint inventory

## Conventions

Base path: `/api/v1`. JSON uses snake_case and database integer ids. List endpoints use DRF pagination (`count`, `next`, `previous`, `results`), with a default page size of 20. Recommended standard query parameters are `page`, `page_size`, `search`, `ordering`; only filters named below are required by the current UI. Use ISO-8601 dates/times and decimal amounts as JSON numbers or decimal strings. `401` means unauthenticated; `403` means authenticated but disallowed. Public read endpoints are anonymous; all `/admin`-equivalent records and writes require authenticated staff/admin access unless indicated otherwise.

Generic successful responses: list `200`; detail `200`; create `201`; update `200`; delete `204`. DRF validation errors are `400` with field-keyed messages. Missing resources are `404`; FK/uniqueness/capacity/state conflicts may return `409` where a normal validation response is not appropriate. `405` indicates a known but unsupported method.

## Authentication

| URL / method | Purpose / related tables | Request | Response / statuses | Access |
|---|---|---|---|---|
| `POST /auth/login/` | Production admin login; `admins` | `{ "username": "...", "password": "..." }` | `200 {"access":"...","refresh":"...","user":{"id":1,"username":"...","full_name":"...","email":"..."}}`; `400` invalid input; `401` bad credentials/inactive account | Anonymous; enforce throttling. Never return `password_hash`. |
| `POST /auth/token/refresh/` | Refresh access token; `admins` | `{ "refresh": "..." }` | `200 {"access":"..."}`; `401` invalid/expired token | Anonymous with valid refresh token |
| `POST /auth/logout/` | Revoke/blacklist refresh token; `admins` | `{ "refresh": "..." }` | `204`; `400/401` invalid token | Authenticated admin |
| `GET /auth/me/` | Current identity for admin UI; `admins` | None | `200` safe admin profile; `401` | Authenticated admin |

These are proposed production endpoints. Current `login.html` authenticates only against a browser demo credential and does not call the API. The SQL contains no member-auth token/account lifecycle; member login, registration, profile, and password reset are not supported requirements until a real member identity flow is defined. `members.password_hash` being nullable does not itself establish an account-registration API.

## Public directory and reference data

| URL / method | Purpose / related tables | Required / optional request fields | Query parameters | JSON response | Statuses / access |
|---|---|---|---|---|---|
| `GET /sports/` | Public sport catalogue; `sports` | None | `is_active`, `search`, `ordering`, pagination | `{"count":1,"results":[{"id":1,"name":"Cricket","description":null,"is_active":true}]}` | `200`; anonymous |
| `GET /sports/{id}/` | One sport; `sports` | Path `id` | None | Sport object | `200/404`; anonymous |
| `GET /membership-plans/` | Public active plan catalogue; `membership_plans` | None | `is_active`, `ordering`, pagination | `{"count":1,"results":[{"id":2,"name":"Premium","price":"1799.00","period":"month","duration_days":30,"description":"...","is_active":true}]}` | `200`; anonymous. UI needs this for plan display/select. |
| `GET /membership-plans/{id}/` | One plan; `membership_plans` | Path `id` | None | Plan object | `200/404`; anonymous |
| `GET /coaches/` | Coach directory; `coaches`, `sports` | None | `sport_id`, `is_active`, `search`, `ordering`, pagination | Coach object includes `sport_id` and optional nested `{id,name}` sport | `200`; anonymous |
| `GET /coaches/{id}/` | One coach; `coaches`, `sports` | Path `id` | None | Coach object | `200/404`; anonymous |
| `GET /facilities/` | Facility directory/status; `facilities` | None | `type`, `status`, `search`, pagination | `{"results":[{"id":1,"name":"Eastside Courts","type":"Outdoor courts","status":"Open"}]}` | `200`; anonymous |
| `GET /facilities/{id}/` | One facility; `facilities` | Path `id` | None | Facility object | `200/404`; anonymous |
| `GET /training-schedules/` | Sessions/schedule; `training_schedules`, `sports`, `coaches`, `facilities` | None | `sport_id`, `coach_id`, `facility_id`, `day`, `is_active`, pagination | Rows include `sport_id`, `coach_id`, `facility_id`, `days` array, `start_time`, `duration_min`, `is_active`, and optional labels | `200`; anonymous |
| `GET /training-schedules/{id}/` | One schedule | Path `id` | None | Schedule object | `200/404`; anonymous |

Only GET is required by current public screens. Admin create/update/delete for these reference entities is not present in the dashboard UI and should be added only with a corresponding management feature and explicit permission design.

## Members and membership enquiries

| URL / method | Purpose / related tables | Required / optional request fields | Query parameters | JSON response | Statuses / access |
|---|---|---|---|---|---|
| `GET /members/` | Dashboard member table; `members`, `sports`, `membership_plans` | None | `search` matches name/email/member_code; `status`; `sport_id`; `plan_id`; `ordering` (`joined_date`, `name`, `status`); pagination | `{"count":8,"results":[{"id":1,"member_code":"M-1008","name":"...","email":"...","phone":"...","birthdate":null,"gender":null,"sport_id":1,"sport":"Cricket","plan_id":2,"plan":"Premium","status":"Active","joined_date":"2026-12-08"}]}` | `200/401/403`; admin only |
| `GET /members/{id}/` | Member detail; same tables | Path `id` | None | Member object; exclude `password_hash` | `200/401/403/404`; admin only |
| `POST /members/` | Admin add member; `members` | Required by SQL: `member_code`, `name`, `email`, `phone`, `plan_id`, `joined_date`; optional: `birthdate`, `gender`, `sport_id`, `status` | None | Created member object | `201/400/401/403/409`; admin only. UI presently omits `member_code` and `joined_date`; specify server generation or extend form before implementation. |
| `PUT /members/{id}/` | Full replacement; `members` | All writable member fields except generated id/timestamps/hash | None | Updated member | `200/400/401/403/404/409`; admin only |
| `PATCH /members/{id}/` | Partial edit/status change; `members` | Any writable subset | None | Updated member | `200/400/401/403/404/409`; admin only |
| `DELETE /members/{id}/` | Delete member; `members`, `payments`, `attendance`, `event_registrations` | Path `id` | None | Empty | `204`; `409` when `payments` FK RESTRICT blocks delete; `401/403/404`. UI confirm copy claims payments and attendance are removed; that conflicts with SQL (payment restriction; attendance cascade). Prefer deactivation (`PATCH status=Inactive`). |
| `POST /members/enquiries/` | Public signup enquiry; `membership_enquiries`, `sports`, `membership_plans` | Required in current UI: `name`, `email`, `phone`, `birthdate`, `gender`, selected `sport_id`, `plan_id`. SQL allows nullable birthdate/gender/sport/plan. Do not accept/store form passwords here. | None | `201 {"id":123,"status":"New","created_at":"..."}` | `201/400/401 not applicable/429`; anonymous, throttled. |
| `GET /membership-enquiries/` | Staff review queue; implied by schema workflow, no current UI | None | `status`, `search`, ordering, pagination | Page of enquiry rows, with safe sport/plan labels | `200/401/403`; admin only |
| `GET /membership-enquiries/{id}/` | Staff enquiry detail | Path `id` | None | Enquiry object | `200/401/403/404`; admin only |
| `PATCH /membership-enquiries/{id}/` | Change `status` to `Contacted` or `Rejected`; staff review | `{ "status": "Contacted" }` | None | Updated enquiry | `200/400/401/403/404`; admin only |
| `POST /membership-enquiries/{id}/convert/` | Convert enquiry to member atomically; `membership_enquiries`, `members` | `{ "member_code": "M-1009", "plan_id": 2, "joined_date": "2026-12-15", "status": "Pending" }`; copy enquiry identity fields unless overridden | None | `201 {"enquiry_id":123,"member":{...},"status":"Converted"}` | `201/400/401/403/404/409`; admin only. Custom operation is justified by `member_id` and Converted status. |

## Events and registrations

| URL / method | Purpose / related tables | Request fields | Query parameters | JSON response | Statuses / access |
|---|---|---|---|---|---|
| `GET /events/` | Public event directory; `events`, `sports`, `event_registrations` | None | `upcoming`, `past`, `sport_id`, `date_from`, `date_to`, `search`, `ordering`, pagination | `{"results":[{"id":1,"event_code":"EV-01","title":"Sunday Miles 5K","sport_id":8,"sport":"Running","event_date":"2027-01-10","start_time":"06:30:00","venue":"Riverside Park","capacity":null,"registration_count":0}]}` | `200`; anonymous |
| `GET /events/{id}/` | Event detail/capacity view | Path `id` | None | Event object with registration count and remaining capacity | `200/404`; anonymous |
| `POST /events/{id}/registrations/` | Official member event registration; `event_registrations`, `events`, `members` | No `member_id`; infer from authenticated member identity | None | `201 {"id":1,"event_id":1,"registered_at":"..."}` | `201/400/401/403/404/409`; authenticated member. `409` for full event or duplicate pair. Current UI does not implement this. |
| `GET /events/{id}/registrations/me/` | Check current member registration | None | None | Registration object or `{"registered":false}` | `200/401/403/404`; authenticated member |
| `DELETE /events/{id}/registrations/me/` | Cancel own registration | None | None | Empty | `204/401/403/404`; authenticated member |
| `GET /events/{id}/registrations/` | Admin roster; registrations and members | None | pagination | Registration rows with safe member summary | `200/401/403/404`; admin only; no current screen |

No event write/delete endpoint is in the current UI. Capacity enforcement in SQL must be surfaced as a readable `409` response. The current local “save interest” action is not an event registration.

## Payments, attendance, contact, and dashboard

| URL / method | Purpose / related tables | Required / optional request fields | Query parameters | JSON response | Statuses / access |
|---|---|---|---|---|---|
| `GET /payments/` | Admin payment history; `payments`, `members`, `membership_plans` | None | `member_id`, `status`, `method`, `date_from`, `date_to`, `ordering`, pagination | `{"results":[{"id":1,"payment_code":"PAY-2408","member_id":8,"member_code":"M-1008","member_name":"...","plan_id":2,"amount":"1799.00","payment_date":"2026-12-08","method":"UPI","status":"Paid"}]}` | `200/401/403`; admin only |
| `GET /payments/{id}/` | Payment detail | Path `id` | None | Payment object; no card/account credentials exist in SQL | `200/401/403/404`; admin only |
| `POST /payments/` | No current create/payment-taking UI. Include only if a staff record-entry or payment provider flow is added | Required: `payment_code`, `member_id`, `amount`, `payment_date`, `method`; optional `plan_id`, `status` | None | Created payment object | `201/400/401/403/409`; staff or trusted payment integration only. Never trust client amount/status from an unverified payment provider. |
| `PATCH /payments/{id}/` | No current status-update UI; needed only for payment reconciliation/refund workflow | Writable subset, typically `status` | None | Updated payment | `200/400/401/403/404`; admin only |
| `GET /attendance/` | Admin attendance; `attendance`, `members`, `training_schedules` | None | `session_date`, `member_id`, `schedule_id`, `status`, pagination | Page of rows with `member_id`, member label, `schedule_id`, activity/date/time/status | `200/401/403`; admin only |
| `GET /attendance/{id}/` | Attendance detail | Path `id` | None | Attendance object | `200/401/403/404`; admin only |
| `PATCH /attendance/{id}/` | Mark Present/Absent/Expected; admin demo toggle | `{ "status": "Present" }` | None | Updated attendance object | `200/400/401/403/404`; admin only |
| `POST /attendance/` | No attendance-creation control exists currently | Required: `member_id`, `activity`, `session_date`, `session_time`; optional `schedule_id`, `status` | None | Created attendance | `201/400/401/403`; admin only if a check-in workflow is added |
| `POST /contact/` | Public contact form; `contact_messages` | Required: `name`, `email`, `message`; optional `topic` default `Other` | None | `201 {"id":123,"status":"New","created_at":"..."}` | `201/400/429`; anonymous, throttled |
| `GET /contact-messages/` | Optional staff inbox implied by `contact_messages.status`, not present in UI | None | `status`, `search`, ordering, pagination | Page of message metadata/content | `200/401/403`; admin only |
| `GET /contact-messages/{id}/` | Optional staff message detail | Path `id` | None | Contact message | `200/401/403/404`; admin only |
| `PATCH /contact-messages/{id}/` | Optional staff resolve workflow | `{ "status": "In progress" }` or `Resolved` | None | Updated status | `200/400/401/403/404`; admin only |
| `GET /dashboard/summary/` | Admin stats cards; `members`, `coaches`, `events`, `payments` | None | optional `as_of` | `{ "total_members": 8, "active_members": 6, "total_coaches": 5, "upcoming_events": 4, "paid_revenue": "...", "pending_payments": 2 }` | `200/401/403`; admin only. Define revenue period; current UI sums all paid records. |
| `GET /dashboard/sport-member-counts/` | Sports bar chart; `sports`, `members` (matches `v_sport_member_counts`) | None | None | `[{"sport_id":1,"name":"Cricket","members":1}]` | `200/401/403`; admin only |
| `GET /dashboard/plan-member-counts/` | Plan overview; plans and members (matches `v_plan_member_counts`) | None | None | `[{"plan_id":1,"name":"Basic","price":"999.00","period":"month","members":3}]` | `200/401/403`; admin only |
| `GET /reports/monthly-income/` | Optional report backed by `v_monthly_income` / `sp_monthly_income`; not a current visible report | `year`, `month` query or date range | `year`, `month` | `{ "month":"2026-12", "total_paid":"...", "payments":4 }` | `200/400/401/403`; admin only |

## Resource write coverage rule

The frontend currently provides CRUD controls only for members, and a partial status update for attendance. It displays payments, events, plans, sports, coaches, facilities, and schedules without write controls. Do not build unrequested write APIs for those resources solely to complete textbook CRUD. Add them when corresponding admin screens exist. Database tables `admins` and view/procedure objects are internal/auth/reporting concerns, not public CRUD resources.
