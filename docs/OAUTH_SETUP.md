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
