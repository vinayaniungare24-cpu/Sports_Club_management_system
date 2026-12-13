# Rally Sports Club

A responsive sports club website built with the project's existing HTML, CSS, JavaScript, Bootstrap styles, and Vite setup.

## Run locally

Requires Node.js and npm.

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

To try the admin demo, open `login.html` and sign in with username `admin` and password `password`. The account is intentionally public and browser-only; it is not secure authentication and must never be reused for a real administrator. Demo members and attendance changes are saved in the current browser when `VITE_ENABLE_SEED_DATA=true`.

Build and preview the static site with `npm run build` and `npm run preview`.

Run the demo authentication and persistence checks with `npm test`.

## Pages

- `index.html` — club home, sports, programs, facilities, events, coaches, achievements, and contact links
- `membership.html` — Basic, Premium, and Annual plans
- `login.html` — demo administrator login
- `admin-dashboard.html` — interactive demo dashboard and local sample records
- `signup.html` — membership enquiry form
- `about.html` — club mission, achievements, and coaches
- `events.html` — event listings and registration enquiry links
- `contact.html` — club contact details and enquiry form

Membership prices and plan features can be edited in `membership.html`. The demo dashboard supports local member CRUD and attendance updates; its fictional data is stored only in this browser. Signup does not create an account. Secure authentication, shared member records, payments, and official event registration need a backend service.

The site uses Google Fonts, Bootstrap Icons, and sports photography from Pexels. Those assets load from external services.
