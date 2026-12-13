# Rally Sports Club: audit and deployment guide

## 1. Project overview

Rally is a static, multi page sports club website. It provides public club information, membership plans, event listings, a contact form, a public demo administrator login, and a local demo dashboard. There is no deployed API, database, payment integration, or identity provider. Demo records and edits stay in the current browser and are not real club transactions.

## 2. Technology stack and detected versions

- HTML5, CSS, browser JavaScript modules, and Vite.
- `package.json` declares React, React DOM, `@vitejs/plugin-react`, and Vite as `latest`; the lockfile resolved React/React DOM 19.3.1, plugin-react 6.3.1, and Vite 8.4.2 during this audit. The production pages are plain HTML and do not use React. These versions are lockfile observations, not stable version constraints.
- Bootstrap 5.3.3, Bootstrap Icons 1.11.3, Google Fonts, and Pexels images are loaded from third party CDNs.
- The lockfile is `package-lock.json`; npm is the package manager. Vite 8 requires a supported modern Node.js release; this audit ran with Node 26.15.0 and npm 11.21.3.
- Commands: `npm run dev`, `npm run build`, and `npm run preview`.

## 3. System requirements

Install Node.js and npm, then use the project root in a terminal. Keep `package-lock.json` and use `npm ci` for reproducible CI/Vercel installs. The current build was run with Node 26.15.0/npm 11.21.3.

## 4. Project folder structure

```text
index.html, about.html, membership.html, events.html, contact.html
login.html, signup.html, admin-dashboard.html, 404.html
                                        public pages, demo dashboard, not-found page
css/                                    shared styles and responsive rules
js/                                     page interactions and shared navigation
config/api.js                           public API and seed configuration
services/                               reusable API client and data service
data/                                   sample data sources
images/                                 local image assets
vite.config.js                          Vite multi-page build inputs
package.json, package-lock.json         npm scripts and locked dependencies
```

The repository also contains `src/` React files. Vite's configured production entry points are the eight root HTML pages; the React files are currently not part of the site build.

## 5. Installation and local development

```bash
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open the local URL printed by Vite. Visit `/login.html` and use username `admin`, password `password`; success opens `/admin-dashboard.html`. `.env.local` values are read when Vite starts; restart the dev server after changing them.

## 6. Environment variables

Copy `.env.example` to `.env.local` for local work. Only public browser configuration belongs in `VITE_*` variables. Vite embeds these values into client assets, so never place passwords, private API keys, database credentials, or signing secrets there.

| Variable | Purpose | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | HTTPS base URL for the future backend API | `https://api.example.com/api` |
| `VITE_API_TIMEOUT_MS` | API request timeout in milliseconds | `10000` |
| `VITE_ENABLE_SEED_DATA` | Enable the local preview mode | `true` or `false` |

Keep `.env`, `.env.local`, and real deployment secrets out of Git. `.env.example` contains a public demo username/password hint only; these values are not secrets, are not used as production credentials, and must never be replaced by real administrator credentials. Vite exposes only the `VITE_*` values to browser code.

## 7. Seed data mode

Set `VITE_ENABLE_SEED_DATA=true` to enable the local dashboard, public demo login, sample records, and browser persistence. Demo members can be searched, filtered, added, edited, and removed; attendance can be updated. Use **Reset demo** to restore the initial sample data. Data is stored in this browser's local storage and can be cleared by the user.

Set `VITE_ENABLE_SEED_DATA=false` to disable the demo login and sample dashboard data. The dashboard then shows a setup message. A future backend must implement authentication and the dashboard's CRUD APIs before this screen can be used for production administration; configuring only the API base URL does not convert this demo dashboard into a backend client.

## 8. Backend integration

`config/api.js` centralizes base URL, timeout, mode, and endpoints. `services/api-client.js` provides JSON and multipart requests, bearer-header support for a token supplied at call time, timeout behavior, and normalized errors. It does not persist tokens. `services/club-service.js` provides a shared collection response shape.

The backend must implement the endpoint paths in `API_ENDPOINTS`, configure CORS for the deployed site origin, validate all submitted fields server-side, and handle authentication securely. Signup currently posts the form to `/members/enquiries`; do not treat it as account creation unless the backend explicitly implements that contract. The demo dashboard's local store is not a backend database. No backend is included, so live integrations cannot be verified here.

## 9. Production build and Vercel setup

Run the same command Vercel will run:

```bash
npm ci
npm run build
npm run preview
```

The build output is `dist`. Vercel's Vite detection uses `npm run build` and `dist`; no `vercel.json` is required. This is a multi page static site with explicit HTML inputs, so the generated `.html` pages work on direct access and refresh. `404.html` is copied to the output and is served as the not-found page by Vercel.

1. Create/sign in to a Vercel account.
2. Import the GitHub repository in Vercel and select the Rally project root.
3. Confirm framework preset **Vite**, build command `npm run build`, output directory `dist`, and install command `npm ci` (or leave install detection enabled).
4. Add `VITE_API_BASE_URL`, `VITE_API_TIMEOUT_MS`, and `VITE_ENABLE_SEED_DATA` under Project Settings → Environment Variables for the intended environments. Set the API URL only after a backend is available. Rebuild after changing variables.
5. To make the demo dashboard available on Vercel, set `VITE_ENABLE_SEED_DATA=true` and rebuild. Anyone can use the published demo account, so this setting is for demonstrations only; data is browser-local and does not protect club records.
6. Deploy. Use the generated Vercel URL to open each page directly: `/`, `/about.html`, `/membership.html`, `/events.html`, `/contact.html`, `/login.html`, `/signup.html`, and `/admin-dashboard.html`. Request a nonexistent URL to verify the custom 404.

## 10. GitHub and continuous deployment

Check repository status before staging so local work is not accidentally included. If this folder is not already a Git repository, initialize and make the first commit:

```bash
git init
git add .
git status
git commit -m "Prepare Rally Sports Club for deployment"
git branch -M main
git remote add origin https://github.com/ACCOUNT/REPOSITORY.git
git push -u origin main
```

Replace `ACCOUNT/REPOSITORY` with the GitHub repository you created. If a remote or repository already exists, inspect `git remote -v` and `git status` rather than reinitializing it. Connect that repository to Vercel. Pushes to the configured production branch (usually `main`) trigger production deployments; other branches and pull requests create preview deployments.

Normal updates:

```bash
git add .
git commit -m "Update club website"
git push origin main
```

Vercel builds and deploys the pushed production branch automatically. Never commit `.env` files.

## 11. Custom domain

In Vercel Project Settings → Domains, add the domain and follow the displayed DNS records at the domain registrar. Wait for DNS and HTTPS certificate provisioning, then test the apex and `www` hostnames as configured.

## 12. Troubleshooting

- **Build fails:** confirm the Node version is compatible with Vite 8, run `npm ci`, then `npm run build` and inspect the first error.
- **A page returns 404:** use the actual `.html` page path; this project does not define React routes or clean-URL rewrites.
- **API request fails:** verify `VITE_API_BASE_URL`, backend availability, HTTPS, endpoint paths, and backend CORS allowlist. Client-side CORS settings cannot fix a server that rejects the site origin.
- **Environment change has no effect:** restart Vite locally or trigger a fresh Vercel build; `VITE_*` values are baked into client assets.
- **Images/fonts/icons are missing:** these resources use third party CDNs; check network access and the provider URL. Some larger photography is local in `images/`.
- **Install differs between machines:** use `npm ci` and commit lockfile changes produced by intentional dependency updates.

## 13. Updating and rollback

Make and review changes locally, run `npm run build`, commit, then push to the connected branch. Vercel's Deployments page lists prior deployments; use its **Promote to Production** action on a known-good deployment to roll back. A new commit can then correct the issue and redeploy.

## 14. Future backend setup

Deploy the backend separately, define its API contract and CORS origins, then set `VITE_API_BASE_URL` in Vercel. Implement authentication and server-side validation before enabling account creation. Move page records from HTML into the centralized data service incrementally. Keep secrets on the backend and use a proper short-lived authentication flow; do not put private credentials in Vite variables or local storage.

## 15. Maintenance checklist

- Keep dependencies and the npm lockfile reviewed and current; run `npm audit` before releases.
- Run `npm ci` and `npm run build` in CI and before production releases.
- Run `npm test` for demo authentication and local persistence checks.
- Check direct page loads, contact/signup messaging, event interest behavior, mobile layout, keyboard focus, external asset availability, and the 404 page.
- Verify Vercel environment variables and API CORS after domain changes.
- Confirm backend validation, authentication, backups, monitoring, and privacy requirements before collecting real member information.

## Audit results and current limitations

- Framework: Vite-built static multi-page website; HTML/CSS/JavaScript are active. React dependencies and `src/` are not used by current Vite inputs. No dependency upgrades were made.
- The installed versions were mutually compatible enough for the production build, which completed successfully. The npm vulnerability audit completed; browser-based responsive/console checks were not completed in this environment.
- Forms were previously displaying fake receipt/login messages; signup and contact now show preview or API outcomes, and event interest no longer claims a real reservation or reduces sample capacity.
- Existing static page copy, event listings, image/CDN dependencies, and local RSVP storage remain preview/demo content. The new admin demo stores fictional records in browser local storage only; there is no shared member database, production authentication, or live event registration.
- `npm test` covers demo login validation/session logout, seed data presence/persistence/reset, and seed-off behavior. Browser automation was not available for visual or interaction testing.
- Verification performed: production build succeeded; `npm test` passed all three tests; `npm audit` reported 0 vulnerabilities. Vercel deployment and its actual 404 status still need verification after deployment.

### Deployment readiness assessment

The static site is buildable and configured for Vercel. The admin login/dashboard are a public client-side demo; they are not suitable for protecting real administrator functions or personal information. Real authentication, backend persistence, and production CRUD APIs are still needed for club operations. Treat this as a deployable demo, not a production membership or payment system.
