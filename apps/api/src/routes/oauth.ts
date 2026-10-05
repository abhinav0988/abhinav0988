import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { and, eq } from 'drizzle-orm';
import { oauthAccounts, users } from '../db/schema';
import type { AppEnv, Bindings } from '../env';
import { randomToken, sha256Hex } from '../lib/crypto';
import { badRequest, notFound, now } from '../lib/http';
import { SESSION_COOKIE, createSession, destroySession } from '../lib/session';
import { createUser } from '../lib/users';

type Provider = 'google' | 'github';
type Profile = { id: string; email: string | null; name: string };

const STATE_COOKIE = 'ps_oauth_state';
const REAUTH_TABS = new Set(['account', 'data']);

const providers: Record<
  Provider,
  {
    authUrl: string;
    tokenUrl: string;
    scope: string;
    creds: (env: Bindings) => { id?: string; secret?: string };
    profile: (token: string) => Promise<Profile>;
  }
> = {
  google: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'openid email profile',
    creds: (env) => ({ id: env.GOOGLE_CLIENT_ID, secret: env.GOOGLE_CLIENT_SECRET }),
    async profile(token) {
      const res = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const p = await res.json<{ sub: string; email?: string; email_verified?: boolean; name?: string }>();
      return { id: p.sub, email: p.email_verified ? (p.email ?? null) : null, name: p.name ?? p.email ?? 'User' };
    },
  },
  github: {
    authUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email',
    creds: (env) => ({ id: env.GITHUB_CLIENT_ID, secret: env.GITHUB_CLIENT_SECRET }),
    async profile(token) {
      const headers = { Authorization: `Bearer ${token}`, 'User-Agent': 'ProgressStack', Accept: 'application/json' };
      const user = await (await fetch('https://api.github.com/user', { headers })).json<{
        id: number;
        login: string;
        name?: string;
      }>();
      const emails = await (await fetch('https://api.github.com/user/emails', { headers })).json<
        { email: string; primary: boolean; verified: boolean }[]
      >();
      const primary = Array.isArray(emails) ? emails.find((e) => e.primary && e.verified) : undefined;
      return { id: String(user.id), email: primary?.email ?? null, name: user.name ?? user.login };
    },
  },
};

function getProvider(c: Context<AppEnv>) {
  const name = c.req.param('provider') as Provider;
  const provider = providers[name];
  if (!provider) throw notFound('Provider');
  const creds = provider.creds(c.env);
  if (!creds.id || !creds.secret) throw badRequest(`${name} sign-in is not configured`);
  return { name, provider, creds: creds as { id: string; secret: string } };
}

function appUrl(c: Context<AppEnv>) {
  return c.env.APP_URL ?? new URL(c.req.url).origin;
}

function callbackUrl(c: Context<AppEnv>, name: string) {
  return `${new URL(c.req.url).origin}/api/auth/oauth/${name}/callback`;
}

async function currentUserId(c: Context<AppEnv>): Promise<string | null> {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return null;
  const row = await c.env.DB.prepare('SELECT user_id AS userId, expires_at AS expiresAt FROM sessions WHERE id = ?')
    .bind(await sha256Hex(token))
    .first<{ userId: string; expiresAt: number }>();
  return row && row.expiresAt > Date.now() ? row.userId : null;
}

export const oauthRoutes = new Hono<AppEnv>();

oauthRoutes.get('/providers', (c) =>
  c.json({
    google: Boolean(c.env.GOOGLE_CLIENT_ID && c.env.GOOGLE_CLIENT_SECRET),
    github: Boolean(c.env.GITHUB_CLIENT_ID && c.env.GITHUB_CLIENT_SECRET),
  }),
);

oauthRoutes.get('/:provider', (c) => {
  const { name, provider, creds } = getProvider(c);
  const state = randomToken(16);
  const mode = c.req.query('link') === '1' ? 'link' : c.req.query('reauth') === '1' ? 'reauth' : 'login';
  const tab = REAUTH_TABS.has(c.req.query('tab') ?? '') ? c.req.query('tab') : 'account';
  setCookie(c, STATE_COOKIE, `${state}:${mode}:${tab}`, {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === 'https:',
    sameSite: 'Lax',
    path: '/api/auth/oauth',
    maxAge: 600,
  });
  const url = new URL(provider.authUrl);
  url.searchParams.set('client_id', creds.id);
  url.searchParams.set('redirect_uri', callbackUrl(c, name));
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', provider.scope);
  url.searchParams.set('state', state);
  return c.redirect(url.toString());
});

oauthRoutes.get('/:provider/callback', async (c) => {
  const { name, provider, creds } = getProvider(c);
  const [expectedState, mode, tab] = (getCookie(c, STATE_COOKIE) ?? '').split(':');
  deleteCookie(c, STATE_COOKIE, { path: '/api/auth/oauth' });
  const code = c.req.query('code');
  if (!code || !expectedState || c.req.query('state') !== expectedState) throw badRequest('Invalid OAuth state');

  const tokenRes = await fetch(provider.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({
      client_id: creds.id,
      client_secret: creds.secret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: callbackUrl(c, name),
    }),
  });
  const token = await tokenRes.json<{ access_token?: string }>();
  if (!token.access_token) throw badRequest('OAuth token exchange failed');
  const profile = await provider.profile(token.access_token);

  const db = c.get('db');
  const [linked] = await db
    .select()
    .from(oauthAccounts)
    .where(and(eq(oauthAccounts.provider, name), eq(oauthAccounts.providerUserId, profile.id)));

  let found: string | null = linked?.userId ?? null;
  if (!found && mode === 'link') found = await currentUserId(c);
  // Re-authentication only refreshes the session of the account the provider is already linked to.
  if (mode === 'reauth') {
    const current = await currentUserId(c);
    if (!current || linked?.userId !== current) throw badRequest('Sign in with an account connected to this profile');
    await destroySession(c, db);
    await createSession(c, db, current);
    return c.redirect(`${appUrl(c)}/settings?tab=${REAUTH_TABS.has(tab) ? tab : 'account'}&reauth=1`);
  }

  if (!found && profile.email) {
    const [byEmail] = await db.select({ id: users.id }).from(users).where(eq(users.email, profile.email.toLowerCase()));
    found = byEmail?.id ?? null;
  }
  if (!found) {
    if (!profile.email) throw badRequest('Your account has no verified email address');
    found = (await createUser(db, profile.name, profile.email.toLowerCase(), 'oauth$none')).id;
  }
  const userId: string = found;
  if (!linked) {
    await db
      .insert(oauthAccounts)
      .values({ provider: name, providerUserId: profile.id, userId, createdAt: now() })
      .onConflictDoNothing();
  }

  await createSession(c, db, userId);
  return c.redirect(mode === 'link' ? `${appUrl(c)}/settings?tab=connections` : `${appUrl(c)}/`);
});
