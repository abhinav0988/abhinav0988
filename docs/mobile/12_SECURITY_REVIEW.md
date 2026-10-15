# 12 — Security review (mobile app and the API surface it uses)

Review date: 2026-10-10. Method: code reading of `apps/mobile` and the API routes it calls, plus unit tests
where noted. No penetration testing and no device testing were done.

## Findings

| ID | Severity | Area | Finding | Status |
| --- | --- | --- | --- | --- |
| S-01 | **Critical (P0)** | Backend auth | `POST /api/auth/forgot-password` sets a new password for any registered email without proving mailbox ownership. Rate limits slow but do not prevent account takeover. The route also returns 404 for unknown emails, so it reveals which addresses are registered. Both the website and the mobile app call it. | OPEN — backend fix needs your approval (`08_PENDING_FEATURES.md` P0-01) |
| S-02 | Medium | Mobile local data | Data exports (full JSON including salary data) and downloaded documents (for example resume PDFs) were written to the app cache and kept after logout. | **FIXED** — `clearFileCache()` in `src/core/files.ts`, called on every sign-out path; covered by `src/core/__tests__/session.test.ts`. The profile photo cache (`images/`, added because Android image requests omit the bearer header) is cleared the same way |
| S-03 | Low | Mobile config | Debug builds talk to the local API over `http://` (emulator `10.0.2.2:8787`). Release builds refuse `http://` URLs. | Accepted for development; `src/core/__tests__/config.test.ts` |
| S-04 | Low | Dependency hygiene | `expo-notifications` is installed and configured but unused. | OPEN (P2-01) |

## Checklist

| Area | Result | Evidence |
| --- | --- | --- |
| Credential storage | Session token only, in `expo-secure-store` with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`; never in AsyncStorage, logs or the query cache. AsyncStorage holds only appearance settings. | `src/core/auth/tokenStore.ts`, `src/theme/appearance.ts` |
| Passwords | Never stored; sent only to `/auth/login`, `/auth/signup`, `/me/password`, `/auth/forgot-password`. | `src/core/auth/session.ts` |
| Cookies | Not used. Requests set `credentials: 'omit'` and authenticate with `Authorization: Bearer` plus `X-Auth-Mode: token`. This token mode was added to the API for mobile (local, not deployed). Token-mode responses never set a cookie; the bearer value must match `[A-Za-z0-9_-]{20,200}`; sessions are stored hashed exactly like cookie sessions; credential changes rotate the token. Browsers cannot send the custom header cross-site without a CORS preflight, which the API does not allow. | `src/core/api/client.ts`, `apps/api/src/lib/session.ts`, `apps/api/test/token-auth.test.ts` (7 tests, passing) |
| Login without a mobile token | Rejected; nothing is stored. | `session.test.ts` "refuses a login response without a mobile token" |
| Session expiry | A 401 on any request signs out locally with a notice. Offline at start-up keeps the session. | `session.test.ts` |
| Logout | Revokes the server session, then clears the token, the query cache and cached files, even if the network call fails. | `session.test.ts` |
| Authorization | All data access goes through the existing Worker routes with the user's token; there is no direct database access and no client-side bypass. Mobile calls 0 undefined routes. | `02_API_ENDPOINT_MATRIX.md` |
| Secrets in the binary | None. `EXPO_PUBLIC_API_URL` is a public URL. OAuth client secrets stay in the Worker. | `src/core/config.ts`; a search of `src` and `app.json` for secret, API-key and password literals found none |
| Backups | `android.allowBackup: false`. | `app.json` |
| Logging | No `console.*` calls in app source, so no salary data or tokens are logged. | `rg "console\." apps/mobile/src` |
| Deep links | Scheme `progressstack`. Server-provided links are mapped only to known in-app routes (`webLinkToHref`, `entityHref`); unknown links are ignored and external URLs are never opened from notifications. Protected routes require a session. | `src/core/navigation.ts`, `navigation.test.ts` |
| File uploads | Picked files are sent as multipart. The API enforces a size limit (10 MB, audio 25 MB) and a MIME allow-list on the declared type; the salary resume route also checks PDF magic bytes. Downloads attach the token only to the configured API origin. | `src/core/files.ts`, `apps/api/src/routes/files.ts`, `apps/api/src/routes/salary.ts` |
| Salary data | Shown only from API responses; no fabricated market data; the calculator uses only user inputs. Cached in memory only and cleared on logout. | `salary.screens.test.tsx` |
| Input validation | Forms validate with the same Zod schemas as the API (`@progressstack/shared`); the API validates again. | `registry.test.ts` |
| Request timeouts | 20 s abort with a clear message. | `src/core/api/client.ts` |
| Test data | Tests use synthetic fixtures only; no real account data or credentials. | `src/test/fixtures` |

## Not reviewed yet

- Behaviour on a real device: screenshots in the app switcher, clipboard, keyboard caching. Depends on P1-01.
- iOS keychain behaviour (UNVERIFIED; no iOS run).
- Certificate pinning (not implemented; standard TLS only).
