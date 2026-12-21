# Security

How ProgressStack protects accounts and data, and why each policy exists. Tests for these behaviours live in `apps/api/test` (`auth`, `account`, `validation`, `ownership`, `qa-master`).

## Authentication rate limiting

`apps/api/src/lib/rateLimit.ts` is a fixed-window limiter backed by the D1 table `rate_limits` (migration `0003_auth_rate_limits.sql`). Every Worker isolate and Cloudflare location shares the same D1 database, so the limits hold globally. Nothing depends on process memory, and Redis isn't needed. The Workers Rate Limiting binding was not used: it only offers 10 s or 60 s windows, counts per location, and can't report a reset time for `Retry-After`.

| Bucket | Limit | Counts | Reset |
| --- | --- | --- | --- |
| `login:ip` | 20 per 15 min | every login attempt from one `CF-Connecting-IP` | window expiry |
| `login:email` | 5 per 15 min | **failed** logins for one email only (`consume` after a bad password) | window expiry, or a **successful** login (`resetLimit`) |
| `signup:ip` | 5 per hour | signups from one IP | window expiry |
| `signup:email` | 3 per hour | signups for one email | window expiry |
| `reauth:user` | 5 per 15 min | wrong current-password confirmations on account endpoints | window expiry, or a correct password |

- Counters update with a single D1 `INSERT … ON CONFLICT DO UPDATE … RETURNING` statement, so increments are atomic at the database (not read-modify-write in Worker memory).
- Over the limit, the API returns `429` with a `Retry-After` header (seconds, `ceil((resetAt - now) / 1000)`, minimum 1) and `{ error, retryAfter }`.
- The same limits apply whether or not the email has an account. Unknown emails and password-less (OAuth-only) accounts also pay the PBKDF2 cost. Together these mean neither the status code nor the response time reveals whether an account exists.
- Keys are stored as `<bucket>:<sha256(subject)>`. Raw emails and IPs are never written to the table.
- The hourly cron deletes expired rows.
- `CF-Connecting-IP` is set by Cloudflare's edge and can't be spoofed by clients in production.

To reuse the limiter, add a rule to `AUTH_LIMITS` (or pass any `{ name, limit, windowSec }`). Then call `enforce()` to count every hit, or call `enforceNotBlocked()` before the action and `consume()` only when it fails.

## Sessions

- The `ps_session` cookie holds a random 256-bit token. D1 stores only its SHA-256 hash. The cookie is `HttpOnly` and `SameSite=Lax`, and also `Secure` on https.
- "Remember me" sessions slide toward a 30-day expiry (`SESSION_TTL_DAYS`). Other sessions end with the browser and, at the latest, after 24 hours on the server.
- No session lives longer than 90 days from creation (`SESSION_MAX_AGE_MS`), however often it slides. Expired sessions are deleted when they're presented and by the hourly cron.
- After a password change or email change, every session of the user is revoked and the current device gets a new session (`rotateSessions`). Unauthenticated email-only password reset has been removed from the audited release; `/api/auth/forgot-password` returns a generic 503 without querying the account. Restore self-service recovery only after verified, expiring, single-use recovery tokens and mail delivery have been implemented and tested.
- Session tokens are never logged.

## Credential changes

Accounts created through Google or GitHub have no password (`password_hash = 'oauth$none'`). `GET /api/auth/me` exposes `hasPassword` so the UI knows which confirmation to ask for.

| Action | Password account | OAuth-only account |
| --- | --- | --- |
| Change email (`PATCH /api/me/email`) | current password | sign-in less than 10 minutes old |
| Change or set password (`PATCH /api/me/password`) | current password | sign-in less than 10 minutes old |
| Delete account (`DELETE /api/me`) | current password | sign-in less than 10 minutes old |
| Disconnect a provider | allowed | allowed only if another provider remains **or** a password exists |
| Forgot / reset password | Disabled pending verified email delivery and token flow | Use existing connected sign-in method |

- **Fresh sign-in.** OAuth-only accounts confirm sensitive actions with "Sign in again". This calls `/api/auth/oauth/<provider>?reauth=1&tab=<account|data>`. The callback only accepts the provider account already linked to the signed-in user. It then replaces the session with a fresh one and returns to Settings. Without a fresh session the API responds `403 { code: 'reauth_required' }`. Typing the account email is not accepted as confirmation.
- **Email change.** The new address is normalized (trimmed and lower-cased), and an address used by another account is rejected with `409`. The email can't be changed through `PATCH /api/me/profile`, which now rejects unknown keys. Verifying the new address is not implemented yet. That step would go in `PATCH /api/me/email` before the update, and no unverified or verified state is stored today.
- **Last login method.** Disconnecting runs as a single conditional `DELETE`, so two concurrent requests can't remove both providers of an account that has no password.

## CSRF and cookie auth

There is **no** dedicated CSRF token middleware today.

- Session cookies are `SameSite=Lax` (and `Secure` on https), which blocks most cross-site `POST` forgery from third-party sites in modern browsers.
- The SPA and API share the same origin in production (`/api/*` on the Worker that serves the assets), so browser `fetch` uses same-origin cookies.
- There is **no** Origin/Referer allow-list check on mutating API routes. If the API is ever hosted on a different site that still accepts the session cookie, CSRF protection would need to be added explicitly.

## Input validation

Shared Zod helpers live in `packages/shared/src/schemas.ts` and are used by both the API and the forms.

- **Dates** (`optDate`, `reqDate`) accept only real calendar dates; for example, `2026-02-31` and `2026-02-29` are rejected. Times must be between `00:00` and `23:59`. The `from` and `to` query parameters of the calendar and analytics endpoints use the same check.
- **Ranges** must not be reversed. The error is reported on the end field. The pairs checked are:
  - target `startDate` ≤ `targetDate`
  - study topic `startDate` ≤ `targetDate`
  - calendar event `startsAt` ≤ `endsAt`
  - application `appliedDate` ≤ `nextStepDate`
  - daily log `startTime` < `endTime`

  Partial updates are checked again after merging with the stored row (`assertOrdered`), so changing only one end can't produce a reversed range.
- **URLs** (`optUrl`, `httpUrl`) must be `http` or `https`. This blocks `javascript:`, `data:`, `file:` and other schemes that could run script when rendered as links. An empty optional URL is stored as `NULL`.

## Ownership

Every row is scoped by `user_id`. Records belonging to another user, or that don't exist, return the same `404`, so ids can't be probed. List/get/update/delete go through `registerCrud` / `getOwned()` (or equivalent session-scoped SQL).

- **Foreign keys** supplied by users are checked with `getOwned()` before writing:
  - application → company
  - interview → application
  - document → application or interview
  - daily log → topic or company
  - task → target
  - note → company, application or topic
  - resource → topic
  - code change → microservice
  - journal → code change
  - weak-point practice logs → weak point
  - milestones → topic
- **Communication entries** (`communication_entries`) are user-scoped via CRUD; they have no cross-entity FK today.
- **Uploaded-file keys** (`logoKey`, `companyLogoKey`, `avatarKey`, `r2Key`) must start with the user's own `${userId}/` prefix. File downloads enforce the same prefix.
- **Uploaded SVGs** are served with `Content-Security-Policy: sandbox`, so opening one directly can't run script on the app origin.

## File uploads

`apps/api/src/routes/files.ts`:

- Max size **10 MB**
- Allowed MIME: `image/png`, `image/jpeg`, `image/gif`, `image/webp`, `image/svg+xml`, `application/pdf`, `text/plain`, Word (`.doc` / `.docx`)
- Objects stored in R2 under `${userId}/…`
- SVG responses add `Content-Security-Policy: sandbox`

## Communication (backend vs frontend)

| Layer | Reality |
| --- | --- |
| API | `GET/POST/PATCH/DELETE /api/communication` (+ `GET /api/communication/stats`) via `apps/api/src/routes/communication.ts` |
| Database | D1 table `communication_entries` (migration `0004_dynamic_data.sql`) |
| Frontend | `CommunicationPage` uses `communicationApi` / React Query — **not** `localStorage` for business data |
| Profile | `/api/me/profile-summary` includes communication entry counts and streak |

`localStorage` is still used only for theme/color cache in `AuthProvider` (`ps-theme`, `ps-color`), which is UI-only and not a data store.

## SPA security headers

The Worker serves the SPA through Workers Static Assets. The headers come from `apps/web/public/_headers`, which Vite copies into `dist` (verified present after `pnpm build`). They apply to every non-API response, including the SPA fallback for client routes. API responses get their own headers from Hono's `secureHeaders()` middleware.

| Header | Value | Why |
| --- | --- | --- |
| `Content-Security-Policy` | `default-src 'self'` | Anything not listed below may only load from this origin. |
| | `script-src 'self' 'wasm-unsafe-eval'` | Bundled scripts and WebAssembly compilation are permitted for the isolated Coding Lab interpreter. Host JavaScript eval and inline scripts remain blocked. The pre-paint theme script lives in `public/theme-init.js` instead of inline in `index.html`, so no hash or `'unsafe-inline'` is needed. |
| | `style-src 'self' 'unsafe-inline'` | Sonner (toasts) and TipTap inject `<style>` tags at runtime. Inline styles can't execute script, so allowing them is low risk. |
| | `img-src 'self' data: blob: https:` | Uploaded files come from `/api/files`, upload previews from `blob:`, and icons from `data:`. Resource thumbnails are user-supplied https URLs. |
| | `font-src 'self' data:` | Bundled `@fontsource/caveat` and data URLs only. |
| | `connect-src 'self'` | `fetch` may only reach this origin's `/api`. Stolen data can't be sent elsewhere by script. |
| | `media-src 'self' blob:`, `worker-src 'self' blob:` | Same-origin and locally generated media and workers only. |
| | `object-src 'none'` | No plugins, `<object>` or `<embed>`. |
| | `base-uri 'self'` | Stops injected `<base>` tags from redirecting relative URLs. |
| | `form-action 'self'` | Forms can only submit to this origin. OAuth uses top-level navigation and redirects, which this directive doesn't restrict. |
| | `frame-src 'self'` | Only same-origin frames. |
| | `frame-ancestors 'none'` | The app can't be framed, which prevents clickjacking. |
| `X-Frame-Options` | `DENY` | Legacy equivalent of `frame-ancestors` for older browsers. |
| `X-Content-Type-Options` | `nosniff` | Browsers must honour the declared content type. Uploads can't be sniffed into HTML or script. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Other sites see only the origin, never in-app paths or query strings. |
| `Permissions-Policy` | microphone=(self); camera, geolocation, payment, USB, serial, Bluetooth and topics disabled | Same-origin microphone permission is available for opt-in Interview Studio local rehearsal. Audio stays on-device and is not uploaded. |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolates the window from cross-origin openers and popups. This is safe because OAuth uses full-page redirects, not popups. |
| `Strict-Transport-Security` | `max-age=31536000` | Browsers use https for a year after the first visit. Browsers ignore it on plain-http local development. |

`upgrade-insecure-requests` is deliberately omitted. It would break the plain-http local Worker at `http://127.0.0.1:8787`.

If you add a third-party origin later (analytics, a CDN, embedded video, Resend from the browser — not used), add it to the matching directive and to this table. Verified password-reset email delivery is not implemented in the audited release.

## Secrets

- `.dev.vars`, `.env` files, `.wrangler/` (local D1 and R2 state), `dist/` and `node_modules/` are git-ignored. Only `.dev.vars.example` is tracked, and it contains placeholders.
- In production, set OAuth credentials, `APP_URL`, and optionally `RESEND_API_KEY` / `EMAIL_FROM` with `wrangler secret put`. See [OAUTH_SETUP.md](./OAUTH_SETUP.md).
