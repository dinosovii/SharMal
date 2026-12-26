# Shar Mal (ရှာမယ်)

A bilingual rental website for finding homes and roommates in Yangon, comparing rent and commute details, and contacting agents. The pilot covers Kamayut and Hlaing.

- **Website:** https://shar-mal.vercel.app
- **Backend:** https://shar-mal-api.vercel.app
- **Health:** https://shar-mal.vercel.app/api/health
- **Repository:** https://github.com/dinosovii/SharMal
- **Default branch:** `feature/backend-setup`

## Features

| Area | What it does |
| --- | --- |
| Rentals | Browse and filter by township, ward, type, rent and availability; view individual listings, photos, estimated move-in costs and contact details. |
| Compare and commute | Compare rentals, explore townships, find nearby places and open bus-stop/map views. Maps use Leaflet, MapLibre and OpenFreeMap/OpenStreetMap data. |
| Accounts | Email/password registration, sign-in, Google sign-in/linking, profile photos and password recovery when the required providers are configured. |
| Agents | Apply for an agent profile; admins review applications and sensitive profile edits. Approved agents can post rentals with compressed JPEG photos and manage their rentals. |
| Roommates | Signed-in users can browse profiles, filter matches, post a request and delete their own post. Phone visibility follows the post's consent settings. |
| Support | Labelled demo contacts and a support ticket form. Successful saves show a ticket number and “Ticket submitted / ပို့ပြီးပါပြီ”. Repeated submissions with the same request ID return the same receipt. Admins can review saved tickets. |
| Admin | Account/activity overview, agent approval, listing management, listing reports, soft deletion/restoration and support tickets. Requires the `ADMIN` role. |
| Assistant | A floating, draggable chat with independently scrolling messages and a fixed composer. The current GitHub implementation uses a backend Gemini integration. |
| Language and forms | English/Burmese labels, keyboard-aware mobile chat, appropriate email/phone/numeric inputs, disabled sending states, error feedback and submission receipts. Translation coverage varies by screen. |

Availability is listing information, not a guarantee that an agent has a room available right now. Check the displayed date and confirm with the agent before visiting or paying. Sample listings are labelled as demos. A failed image displays a fallback rather than a broken image.

## Project structure

```text
frontend/                  React + TypeScript + Vite
  src/screens/             Pages, support form, chat, account and admin UI
  src/api.tsx              Listing requests and shared data
  src/photos.ts            Compression for rental uploads
  public/                  Icons and demo images
  vercel.json              Same-origin API rewrite and security headers
backend/                   Express 5 + TypeScript + Prisma
  src/routes/              HTTP endpoints and access checks
  src/services/            Authentication, listings, Google, email and assistant
  prisma/schema.prisma     PostgreSQL models
  prisma/migrations/       Versioned database changes
  prisma/seed.ts           Explicit demo seed command
  tests/                   Automated API/service regression tests
  scripts/                 Admin promotion, cleanup and database utilities
  docs/                    Architecture and operational notes
scripts/dev.mjs            Starts the local in-memory demo
compose.yaml               Local PostgreSQL 16
.github/workflows/         Build, test and Vercel deployment workflow
```

## Architecture

```mermaid
flowchart LR
  User[Visitor or signed-in user] --> Web[React frontend on Vercel]
  Web -->|same-origin /api rewrite| API[Express API on Vercel]
  API --> Auth[Login and sessions]
  API --> Listings[Listings and photos]
  API --> Agents[Agents and approval]
  API --> Roommates[Roommates: sign-in required]
  API --> Support[Support tickets]
  API --> Admin[Admin: ADMIN role required]
  Auth --> Prisma[Prisma]
  Listings --> Prisma
  Agents --> Prisma
  Roommates --> Prisma
  Support --> Prisma
  Admin --> Prisma
  Prisma -->|pooled DATABASE_URL| DB[(Neon PostgreSQL)]
  Migration[Prisma migrations] -->|direct connection| DB
  API -->|when configured| Google[Google Identity Services]
  API -->|when configured| Resend[Resend recovery email]
  API -->|when configured| Gemini[Gemini assistant]
  Web --> Maps[OpenFreeMap / OpenStreetMap]
```

The API targets Vercel's `sin1` region. Listing uploads are stored as PostgreSQL `BYTEA` and served by `GET /api/photos/:id`; demo image files live in the frontend. Agent/profile photos use compressed data URLs. **Cloudinary is not integrated.** Do not add it to the diagram as an operational service. There are no Healthcare or Sports application modules.

## Requirements

- Node.js **22.x** and npm. CI and the backend engine declaration use Node 22.
- PostgreSQL for persistent operation; Docker is optional for local PostgreSQL.
- Vercel CLI/account access for deployment.

## Quick local demo (without a database)

```bash
git clone https://github.com/dinosovii/SharMal.git
cd SharMal
npm ci --prefix backend
npm ci --prefix frontend
npm run dev
```

The root launcher starts both servers, checks backend readiness and opens http://127.0.0.1:5173. Press Ctrl+C to stop. Ports 5055 and 5173 must be free.

This mode uses in-memory sample browsing and account behavior; accounts and profile uploads disappear when the backend restarts. Database-backed features such as support tickets, agent rental uploads and the full admin dashboard require PostgreSQL. Assistant replies require a valid backend Gemini key. Local demo mode is disabled on Vercel and in production.

## Persistent local setup

From the repository root:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
docker compose up -d postgres
npm ci --prefix backend
npm ci --prefix frontend
cd backend
npx prisma generate
npx prisma migrate deploy
# Optional: load demo records explicitly.
npm run seed
npm run dev
```

In a second terminal, from the repository root:

```bash
npm run dev --prefix frontend
```

Set `SHOW_SAMPLE_LISTINGS=true` in `backend/.env` if you want database demo listings visible. The default is `false`. Vite forwards `/api` requests to the backend using `API_URL`, defaulting to port 5055. The development database credentials in Compose are for local use only.

## Environment variables

Create local files from the examples. Configure production values in each Vercel project; never commit `.env` files, provider keys, session tokens or Vercel credentials.

| Variable | Location | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Backend | PostgreSQL runtime connection. Use the provider's pooled endpoint in production. |
| `DIRECT_URL` | Backend | Preferred direct PostgreSQL connection for Prisma migration commands. |
| `DATABASE_URL_UNPOOLED` | Backend | Neon direct connection used for migrations if `DIRECT_URL` is absent. Otherwise the config falls back to `DATABASE_URL`. |
| `PORT` | Backend local | Defaults/example: `5055`. |
| `FRONTEND_URL` | Backend | Allowed frontend origin and recovery-link destination; production: `https://shar-mal.vercel.app`. |
| `SHOW_SAMPLE_LISTINGS` | Backend | Set exactly `true` to include database sample listings. |
| `GOOGLE_CLIENT_ID` | Backend | Google Web OAuth client ID. Backend validates the ID token audience; the browser receives the public client ID. |
| `GEMINI_API_KEY` | Backend only | Enables the Gemini-backed assistant. |
| `GEMINI_MODEL` | Backend | Model identifier; see `.env.example` and verify its availability for your provider account. |
| `RESEND_API_KEY` | Backend only | Recovery email provider credential. |
| `RESEND_FROM_EMAIL` | Backend | Sender on a verified Resend domain. |
| `API_URL` | Frontend local | Vite development proxy target; production uses `frontend/vercel.json` instead. |

Prisma reuses a client within a warm function instance; separate serverless instances still have separate pools. Use the provider's recommended pool settings. For PgBouncer transaction pooling, the example guidance starts with `pgbouncer=true&connection_limit=1`.

For Google, register the production origin and local origins (`http://127.0.0.1:5173`, `http://localhost:5173`) in the OAuth client. Password accounts link Google from their signed-in profile with the same verified email. Recovery email needs Resend configuration; local demo mode can print a reset link to the backend terminal when Resend is absent.

## Demo and admin accounts

Seeded profiles are display-only, with `passwordHash: "disabled"`:

| Type | Emails |
| --- | --- |
| Demo roommates | `demo-roommate-1@sharmal.invalid` through `demo-roommate-3@sharmal.invalid` |
| Demo agents | `demo-agent-1@sharmal.invalid` through `demo-agent-3@sharmal.invalid` |

These accounts have **no usable password**. There is no default admin login. Register your own account, then promote it against the intended database:

```bash
cd backend
npm run make-admin -- your-email@example.com
```

Sign in with that account's existing password. Passwords are hashed; they cannot be retrieved from the database. The support email `support@sharmal.example`, phone `09 000 000 000` and displayed hours are labelled demo placeholders, not monitored contact channels. Tickets are stored for admin review; automated replies and a ticket conversation/inbox are not implemented.

## API reference

Production frontend paths under `/api` rewrite to `https://shar-mal-api.vercel.app/api/:path*`. Most JSON responses use `{ success, data }`; failures include a message. Protected endpoints accept `Authorization: Bearer <session-token>`.

| Method | Path | Access / behavior |
| --- | --- | --- |
| GET | `/health`, `/api/health` | Public liveness JSON; `200`, `status: "ok"`, `no-store`. Does not query the database. |
| GET | `/api/townships` | Public township coverage. |
| GET | `/api/listings` | Public filters and pagination; see validator/controller for `page`, `limit` and metadata. Soft-deleted records are excluded. |
| GET | `/api/listings/:id` | Single listing, `404` if missing/hidden. Contact consent is respected. |
| GET | `/api/photos/:id` | Uploaded JPEG bytes; `404` if no image data. |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Registration/session management. |
| GET | `/api/auth/me` | Current user; requires sign-in. |
| GET / POST | `/api/auth/google` | Public Google configuration / verified Google sign-in. |
| POST | `/api/auth/google/link` | Link a verified Google identity to the signed-in account. |
| POST | `/api/auth/password-reset`, `/api/auth/password-reset/confirm` | Recovery request and token confirmation. |
| GET | `/api/agents`, `/api/agents/:id` | Approved public profiles; pending/private fields are restricted. |
| GET / POST | `/api/agents/me` | Read/update own agent profile; anonymous requests return `401`. |
| GET / POST | `/api/roommates` | Browse or upsert own request; requires sign-in. |
| DELETE | `/api/roommates/:id` | Author or admin. |
| GET / POST | `/api/my/listings` | Approved agents/admins list their own rentals or create a rental with photos. |
| POST | `/api/my/listings/:id/rented` | Owner updates rented status. |
| DELETE | `/api/my/listings/:id` | Owner/admin removes a rental using soft deletion. |
| POST | `/api/reports` | Rate-limited listing report. |
| POST | `/api/support` | Rate-limited ticket creation with a UUID `requestId`; returns `{ id }`. |
| POST | `/api/assistant` | Rate-limited backend AI reply; requires provider configuration. |
| GET | `/api/admin/overview` | Admin metrics, reports, agent reviews, activity and support tickets. |
| POST | `/api/admin/agents/:id` | Admin approval/rejection. |
| POST | `/api/admin/reports/:id/resolve` | Resolve a listing report. |
| GET / POST | `/api/admin/listings` | Admin listing index/creation. |
| PATCH / DELETE | `/api/admin/listings/:id` | Admin edits/soft deletion. |
| GET | `/api/admin/listings/deleted` | Admin deleted-listing index. |
| POST | `/api/admin/listings/:id/restore` | Admin restoration. |

See route files for additional profile-photo endpoints and exact request validation. UI listing addresses look like `/app/listing/id006`; the API still takes numeric IDs (`/api/listings/6`).

## Build and test

```bash
npm run build --prefix frontend
# A valid-format DATABASE_URL must be present for Prisma client generation.
npm run build --prefix backend
npm test --prefix backend
```

The normal automated suite uses mocked database operations; it does not prove the production database works. Database integration scripts ending in `.integration.ts` have separate prerequisites described in their source. Do not run destructive integration fixtures against production.

After deployment, verify:

- `/api/health` returns `200` JSON with caching disabled.
- Anonymous `/api/agents/me`, `/api/roommates` and admin routes return `401`.
- An uploaded photo returns `image/jpeg` and renders on detail/card/gallery views.
- A labelled test support ticket returns a receipt, survives a retry without duplication, and is visible to an admin.
- Narrow-screen chat keeps header/composer visible and scrolls messages without horizontal overflow.
- Listing creation, ownership checks, status changes, deletion/restoration and sign-in flows work with real accounts.

## Production deployment

There are two existing Vercel projects: `shar-mal` (frontend root) and `shar-mal-api` (backend root). Deploy to those projects rather than creating replacements.

```bash
cd backend
npx vercel link --project shar-mal-api
npx vercel deploy --prod
cd ../frontend
npx vercel link --project shar-mal
npx vercel deploy --prod
```

Authorize the intended Vercel team when prompted. Backend deployment runs `prisma generate && prisma migrate deploy`; **seeding is an explicit separate command** in the current GitHub branch. Apply the support-ticket and agent-listing migrations before enabling the new frontend. Deploy backend first, then frontend. Verify both production aliases and keep frontend/backend environment configuration aligned.

GitHub Actions builds/tests both projects on PRs and pushes to `feature/backend-setup`. Its deploy job uses `VERCEL_TOKEN`, `VERCEL_BACKEND_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (backend) and `VERCEL_FRONTEND_PROJECT_ID`; deployment is skipped with a notice if required secrets are absent. CLI deployment does not automatically update GitHub, and a GitHub push is not proof that production deployed: inspect the workflow/deployment result.

An HTTPS UptimeRobot monitor can check `https://shar-mal.vercel.app/api/health` every five minutes for HTTP 200 and keyword `ok`. Configure alert contacts and test delivery in the owner's UptimeRobot account. No monitor is provisioned by this repository. This is a liveness check, not database readiness monitoring.

## Troubleshooting and limits

- **`/api/photos/6` returns “Route not found”:** the deployed backend lacks the photo route. Deploy the backend containing `photo.routes.ts`; check the frontend API rewrite. “Photo not found” instead means the route ran but its database image is absent.
- **Old badges/banner/chat remain:** verify the frontend asset hash/deployment and refresh the page; local edits are not live until deployed.
- **Support form fails:** apply migrations, check database connectivity and inspect backend logs. The UI preserves entered details and shows an error rather than falsely confirming success.
- **Missing `DATABASE_URL`:** set backend environment variables before Prisma generation/migration/build.
- **Google, assistant or recovery unavailable:** verify the corresponding backend provider settings and authorized origin/sender/model. Provider APIs can incur their own costs.
- **Demo data after an outage:** some browsing paths can show labelled sample data; do not treat samples as live rentals.
- **Privacy:** keep credentials out of Git and frontend variables. Signed-in roommate access, consent, role checks, no-store responses and server-side validation remain essential.

Additional operational context is in [backend/docs](backend/docs) and the source/tests. Historical readiness/performance documents describe the version and conditions they tested; do not treat them as a guarantee for a later deployment.
