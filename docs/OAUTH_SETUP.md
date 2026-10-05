# Google / GitHub OAuth setup

ProgressStack shows Google and GitHub buttons only when both the client id and secret for that provider are present as Worker secrets.

## Google

1. Open [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Authorized redirect URI:
   `https://<your-domain>/api/auth/oauth/google/callback`
4. Put the values into the Worker:
   ```bash
   cd apps/api
   pnpm exec wrangler secret put GOOGLE_CLIENT_ID
   pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET
   ```

## GitHub

1. Open [GitHub → Settings → Developer settings → OAuth Apps](https://github.com/settings/developers).
2. Create an OAuth App with callback:
   `https://<your-domain>/api/auth/oauth/github/callback`
3. Put the values into the Worker:
   ```bash
   cd apps/api
   pnpm exec wrangler secret put GITHUB_CLIENT_ID
   pnpm exec wrangler secret put GITHUB_CLIENT_SECRET
   ```

## App URL

Set `APP_URL` to the public origin (no trailing slash) so OAuth state and password-reset links use the correct host:

```bash
pnpm exec wrangler secret put APP_URL
# example: https://progressstack.blobforges.workers.dev
```

After secrets are set, redeploy (`pnpm run deploy`). `GET /api/auth/capabilities` reports which providers are live.

## Production check (v0.2.x)

As of 2026-10-05 production Worker secrets for OAuth are **not** configured:

- `GET /api/auth/capabilities` → `{ "google": false, "github": false, ... }`
- `wrangler secret list` (Worker `progressstack`) is empty for OAuth / `APP_URL`

Until the five secrets above are set and redeployed, **AUTH-020 stays PARTIAL / CONFIG**. Do not mark PASS without a live Google and GitHub login/callback smoke.

### Production smoke after secrets

1. Confirm capabilities: `curl -s https://<APP_URL>/api/auth/capabilities`
2. Google: login → callback → new account; logout → login again; Settings → Connected Accounts → unlink (when not last provider)
3. GitHub: same
4. OAuth-only reauth: sensitive Settings actions require fresh provider sign-in (`?reauth=1`)

## CI / Deploy secrets (GitHub Actions)

Workflow: `.github/workflows/deploy.yml`

| Repository secret | Required for | Notes |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | `deploy` job | **Currently missing** — CI deploy fails without it. Needs Workers Scripts + D1 + R2 edit. |
| `CLOUDFLARE_ACCOUNT_ID` | `deploy` job | Present |

OAuth Worker secrets are **not** set via GitHub Actions; use `wrangler secret put` (or Cloudflare dashboard) on the Worker. They are not required for the CI check job (typecheck / test / build).
