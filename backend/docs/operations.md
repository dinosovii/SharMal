# Stabilization and deployment

No new product features are included in this change.

## Database connections
Production uses Neon. `DATABASE_URL` is the pooled endpoint (host contains `-pooler`). Migrations use `DIRECT_URL` if set, otherwise `DATABASE_URL_UNPOOLED`. Prisma reuses one client per warm function instance. Never commit either value.

## UptimeRobot
After deployment, create an HTTPS monitor named Shar Mal API with URL https://shar-mal.vercel.app/api/health, method GET, expected HTTP 200 and keyword "ok", at a 5-minute interval. Attach the account owner's alert contact. Verify one successful check and alert delivery. Account access is needed; no monitor has been created by this patch.

## Acceptance checks
- GET /api/health returns 200 JSON and Cache-Control: no-store.
- Anonymous GET/POST /api/agents/me returns 401, never a numeric-ID validation error or cached personal response.
- Anonymous GET /api/roommates returns 401 with no profile data.
- Authenticated members can browse/post/delete their own roommate posts; other members cannot delete them.
- Direct detail/photos/map/contact navigation requests /api/listings/:id without requesting all listings; missing IDs show not found.
- Existing listing detail route preserves sample visibility and contact-consent rules.
- Admin endpoints still require ADMIN role.

Run backend npm run build and npm test, plus frontend npm run build. Use Node 22 as required by backend/package.json. Deploy the repo's backend and frontend roots, then repeat checks against production.

## Listing soft delete
- DELETE `/api/admin/listings/:id` — hide a listing.
- POST `/api/admin/listings/:id/restore` — restore a listing.
- GET `/api/admin/listings/deleted` — view deleted listings.
Admin only. Photos and reports are preserved. Deleted listings are excluded from public APIs and active listing counts.