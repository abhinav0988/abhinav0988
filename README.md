# ProgressStack

Track job applications, interviews, study plans, daily logs, targets, notes and a developer journal in one place.
It runs as a single Cloudflare Worker: the API is written with Hono and stores data in D1 (SQLite) and uploaded files in R2. The same Worker serves the React SPA as static assets.

**Full feature list:** [docs/FEATURES.md](docs/FEATURES.md) · **Technical map:** [docs/COMPLETE_FEATURE_ANALYSIS.md](docs/COMPLETE_FEATURE_ANALYSIS.md)

## Stack

| Layer | Tech |
| --- | --- |
| API | Cloudflare Workers, Hono, Drizzle ORM, D1, R2, Cron Triggers |
| Web | React 19, Vite, Tailwind v4, React Router, TanStack Query, Recharts, TipTap |
| Shared | Zod schemas and enums (`packages/shared`), used by both API validation and web forms |

```
apps/api         Worker: routes, auth, D1 schema + migrations, cron notifications
apps/web         React SPA (built to apps/web/dist, served by the Worker)
packages/shared  Zod schemas, enums and types
```

## Local setup

Requirements: Node 22 (`nvm use`) and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm db:migrate:local           # create the local D1 database
pnpm db:seed:local              # optional demo data: demo@progressstack.dev / demo1234
cp apps/api/.dev.vars.example apps/api/.dev.vars   # optional: OAuth credentials
pnpm build                      # the Worker serves apps/web/dist, so build once first
pnpm dev                        # API on :8787, Vite with HMR on :5173 (proxies /api)
```

Open http://localhost:5173 during development. You can also use http://127.0.0.1:8787, which serves the last web build.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs `wrangler dev` and Vite in parallel |
| `pnpm typecheck` | Type-checks every package |
| `pnpm test` | Vitest unit and API integration tests (`apps/api/test`), run inside workerd with a local D1 |
| `pnpm test:e2e` | Playwright browser E2E (Chromium; starts local API + Vite). Requires Node 22. |
| `pnpm build` | Builds the web app |
| `pnpm db:generate` | Generates a new migration after editing `apps/api/src/db/schema.ts` |
| `pnpm db:migrate:local` / `db:migrate:remote` | Applies migrations to local or production D1 |
| `pnpm run deploy` | Builds the web app and deploys the Worker |

## Deploying

1. Resources (already configured in `apps/api/wrangler.jsonc`): Worker `progressstack`, D1 database `progress_stack`, R2 bucket `progressstack-files`. If the bucket doesn't exist yet:
   ```bash
   cd apps/api
   pnpm exec wrangler r2 bucket create progressstack-files
   ```
2. Optional OAuth secrets (enables Google / GitHub buttons on login):
   ```bash
   cd apps/api
   pnpm exec wrangler secret put GOOGLE_CLIENT_ID
   pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET
   pnpm exec wrangler secret put GITHUB_CLIENT_ID
   pnpm exec wrangler secret put GITHUB_CLIENT_SECRET
   pnpm exec wrangler secret put APP_URL   # e.g. https://progressstack.flownest.workers.dev
   ```
   Register `https://<your-domain>/api/auth/oauth/<google|github>/callback` as the redirect URI with each provider. See [docs/OAUTH_SETUP.md](docs/OAUTH_SETUP.md).
3. Self-service password recovery is intentionally disabled in the audited release until verified email recovery is implemented and configured. Signed-in password changes remain available in Settings; connected OAuth sign-in continues to use its existing configuration.
4. `pnpm db:migrate:remote && pnpm run deploy`

### CI

`.github/workflows/deploy.yml` type-checks, tests and builds every pull request. On pushes to `main` it also applies the D1 migrations and deploys.
Add the repository secrets `CLOUDFLARE_API_TOKEN` (the token needs Workers Scripts, D1 and R2 edit permissions) and `CLOUDFLARE_ACCOUNT_ID`.

## Notes

- Auth uses email and password (PBKDF2-SHA256) with D1-backed sessions in an httpOnly cookie. Google and GitHub OAuth are optional. Login and signup are rate limited; see [docs/SECURITY.md](docs/SECURITY.md) for the auth, validation and security-header policies.
- Global search (Ctrl K) uses a D1 FTS5 table that is kept in sync by the API on every create, update and delete.
- When enabled, the hourly cron creates in-app notifications for upcoming interviews, follow-ups, due tasks and targets at risk. Each kind can be switched off in Settings; quiet hours and digest frequency (hourly / daily / weekly) are enforced server-side in the user's timezone. Scheduled triggers are currently disabled in the default Wrangler configuration to control D1 read usage.

### Learning Hub upgrade

For the built-in 30-day interview preparation course, safe import, practice arena, revision queue, migration and deployment checklist, see [Learning Hub upgrade](docs/learning/LEARNING_HUB_UPGRADE.md).

### Phase 2/3: Coding Lab and Interview Studio

See [the assessment and interview upgrade guide](docs/learning/ASSESSMENT_INTERVIEW_UPGRADE.md) for the runnable JavaScript judge, timed practice, interview workflows, optional Workers AI configuration and migration checklist.

### Phase 3: Interview Coach

See [Adaptive Interview Coach instructions](docs/PHASE_3_INTERVIEW_COACH.md) for guided/AI practice, voice transcription, migration 0023, configuration and privacy.

### Phase 4: Revision Center

See [Smart Revision Center instructions](docs/PHASE_4_REVISION_CENTER.md) for integrated revision cards, spaced review ratings, the daily budget, native schedule task setup and migration 0024.

### Phase 5: Career Intelligence

See [Career Intelligence instructions](docs/PHASE_5_CAREER_INTELLIGENCE.md) for resume/JD matching, role-specific plans, follow-ups, schedule integration, migration 0025 and analytics.
