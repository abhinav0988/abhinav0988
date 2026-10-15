# 04 — Mobile architecture

## Stack

Expo SDK 57 with Expo Router (file-based routes in `src/app`), React Native 0.86, React 19.2 and TypeScript 6.

| Concern | Choice |
| --- | --- |
| Server state | TanStack Query 5 |
| Client state | zustand (session, appearance, salary filters) |
| Validation | Zod schemas from `@progressstack/shared`, the same ones the API uses |
| Token storage | `expo-secure-store` |
| Network status | `@react-native-community/netinfo` |
| Files | `expo-document-picker`, `expo-file-system`, `expo-sharing` |
| Testing | jest-expo, React Native Testing Library 14 |

The app has no backend of its own. It calls the existing Cloudflare Worker (`apps/api`) and so shares the D1
database and R2 storage with the website through the API only. The only API change for mobile is the opt-in
bearer-token session mode (see Authentication).

## Folder layout (`apps/mobile/src`)

```
app/            Routes only (Expo Router). (auth) = signed-out stack, (app) = protected stack, (app)/(tabs) = tab bar.
core/
  api/          client.ts (fetch wrapper, bearer token, timeouts, ApiError), queryClient.ts, useGet.ts
  auth/         session.ts (zustand session store), tokenStore.ts (SecureStore)
  config.ts     API origin resolution (dev fallback, https enforced for release)
  files.ts      pick, upload form data (expo/fetch part), download/share, photo cache, cache cleanup
  format.ts     dates, times, minutes, ranges
  navigation.ts website link → app route mapping (notifications, search, activity)
features/<module>/
                api.ts (query + mutation hooks), configs.tsx (resource configs), components, tests
  resources/    Generic list/detail/form engine driven by ResourceConfig (see below)
  common/       Shared feature widgets: Milestones, Documents, AssessmentRecorder, StatStrip, LinkedList
ui/             Design-system primitives, fields, charts, states, Sheet, Screen
theme/          tokens.ts, ThemeProvider.tsx, appearance.ts (persisted display settings)
test/           render helper and synthetic fixtures
```

Rule: route files stay thin. They read params and render feature components, and feature code never imports from `app/`.

## Resource engine

Most website modules are CRUD over one API resource. Each is described once by a `ResourceConfig`
(`features/resources/types.ts`), which holds:
- the endpoint and the Zod create and update schemas;
- field definitions and filters;
- the list row view;
- optional `DetailExtras`, `DetailBody`, `FormExtras` and `ListSummary` components;
- optional `beforeParse` and `toPayload` conversions, `fetchItem` and `deletePath`.

The three generic routes `r/[resource]/index`, `[id]` and `edit` render any registered resource. The
registry test (`features/resources/__tests__/registry.test.ts`) checks that:
- every field reaches the schema;
- relation targets exist;
- required fields reject empty input;
- form conversions round-trip.

20 resources are registered:
- study topics, daily logs, targets, tasks, notes, resources, calendar events;
- microservices, code changes, journal, weak points, communication;
- companies, applications, interviews;
- schedule recurrences;
- salary benchmarks, offers, negotiations and job posts.

Screens that are not plain CRUD are written directly: dashboard, My Schedule, salary hub and tools, analytics,
calendar, search, notifications and settings.

## Data flow

1. Screens read through `useGet` or feature hooks (TanStack Query, 30 s stale time, retries only for network and
   5xx errors).
2. Writes go through `useSaveResource`, `useDeleteResource` or `useApiMutation`. After a successful write,
   `invalidateAll()` refetches every active query, so related modules (dashboard, schedule, goals) stay
   consistent without duplicating backend rules on the device.
3. Errors become `ApiError` values. Field errors from the API (`fields`) are shown under the matching inputs.
4. A 401 on any request signs the user out locally (`setUnauthorizedHandler`).

## Authentication

1. Sign-in and sign-up send `X-Auth-Mode: token`, so the API returns a session token in the body instead of
   setting a cookie. This opt-in mode was added to the API for mobile. It is local and not yet deployed
   (`apps/api/src/lib/session.ts`, tested by `apps/api/test/token-auth.test.ts`). Email and password changes
   return a rotated token, which the app stores (`adoptToken`).
2. The token is stored in SecureStore and sent as `Authorization: Bearer` on every request, with `credentials: 'omit'`.
3. Protected routes use `Stack.Protected` on the session status.
4. Logout revokes the server session, then clears the token, the query cache and cached files.

See `12_SECURITY_REVIEW.md`.

## Offline and network behaviour

| Behaviour | Classification |
| --- | --- |
| Reading data | Online, with an in-memory cache. Loaded screens stay readable offline while the app is open. |
| Writing data | Online only. Mutations made offline are paused by TanStack Query and sent when the connection returns, while the app stays open. There is no conflict resolution, so nothing is queued across restarts. |
| Offline indicator | `OfflineBanner` driven by NetInfo. Queries resume on reconnect and on returning to the foreground. |
| Timeouts | 20 s per request, then a clear "took too long" error with retry. |
| Persistence | None for server data (deliberately, because of salary and journal privacy). See P2-04. |

## Notifications

In-app notifications come from `GET /notifications`: mark read, mark all read, and tapping one opens the linked
screen through `navigation.ts`. Notification preferences (types, quiet hours, frequency) are edited through
`/me/preferences`. Device push and local reminders are not implemented (P2-01); the API has no device-token route.

## Navigation

Tabs: Home, My Schedule, Job Tracker, Study, More. Everything else is pushed onto the `(app)` stack. Website URLs
from the API (notification links, search results, activity) are translated by `webLinkToHref`. For example,
`/salary-intelligence?tab=offers` becomes `/salary/offers`, and `/applications?id=…` becomes `/r/applications/…`.

## Tooling

| Command (in `apps/mobile`) | Purpose |
| --- | --- |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | `expo lint` |
| `pnpm test` | Jest (unit, component, route smoke) |
| `pnpm endpoint-matrix` | Regenerates `docs/mobile/02_API_ENDPOINT_MATRIX.md`; fails if the app calls an undefined route |
| `pnpm android` | Local debug build (`expo run:android`) |
