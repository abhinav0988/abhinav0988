import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { Client, PASSWORD, freshEmail, oauthOnlyUser, sessionCount, signup } from './helpers';

const NEW_PASSWORD = 'Another2@';

async function secondDevice(email: string, password = PASSWORD) {
  const other = new Client();
  expect((await other.post('/auth/login', { email, password })).status).toBe(200);
  return other;
}

describe('password change', () => {
  it('requires the current password', async () => {
    const { client } = await signup();
    const missing = await client.patch('/me/password', { newPassword: NEW_PASSWORD });
    expect(missing.status).toBe(400);
    expect(missing.json.fields.currentPassword).toBeDefined();
    const wrong = await client.patch('/me/password', { currentPassword: 'Nope123!', newPassword: NEW_PASSWORD });
    expect(wrong.status).toBe(400);
    expect(wrong.json.fields.currentPassword[0]).toMatch(/incorrect/);
  });

  it('revokes other sessions and issues a fresh session for the current device', async () => {
    const { client, email, user } = await signup();
    const other = await secondDevice(email);
    const oldCookie = client.cookie;
    expect(await sessionCount(user.id)).toBe(2);

    const res = await client.patch('/me/password', { currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
    expect(res.status).toBe(200);
    expect(client.cookie).not.toBe(oldCookie);
    expect(await sessionCount(user.id)).toBe(1);

    expect((await client.get('/auth/me')).status).toBe(200);
    expect((await other.get('/auth/me')).status).toBe(401);
    const stale = new Client();
    stale.cookie = oldCookie;
    expect((await stale.get('/auth/me')).status).toBe(401);

    expect((await new Client().post('/auth/login', { email, password: PASSWORD })).status).toBe(401);
    expect((await new Client().post('/auth/login', { email, password: NEW_PASSWORD })).status).toBe(200);
  });

  it('throttles repeated wrong current passwords', async () => {
    const { client } = await signup();
    let last = 0;
    for (let i = 0; i < 6; i++) {
      last = (await client.patch('/me/password', { currentPassword: 'Nope123!', newPassword: NEW_PASSWORD })).status;
    }
    expect(last).toBe(429);
  });
});

describe('email change', () => {
  it('requires the current password and normalizes the new address', async () => {
    const { client } = await signup();
    const target = freshEmail('moved');
    expect((await client.patch('/me/email', { email: target })).status).toBe(400);
    expect((await client.patch('/me/email', { email: target, currentPassword: 'Nope123!' })).status).toBe(400);
    const ok = await client.patch('/me/email', { email: `  ${target.toUpperCase()} `, currentPassword: PASSWORD });
    expect(ok.status).toBe(200);
    expect(ok.json.user.email).toBe(target);
    expect((await new Client().post('/auth/login', { email: target, password: PASSWORD })).status).toBe(200);
  });

  it('rejects an email used by another account', async () => {
    const a = await signup();
    const b = await signup();
    const res = await b.client.patch('/me/email', { email: a.email, currentPassword: PASSWORD });
    expect(res.status).toBe(409);
    expect(res.json.fields.email).toBeDefined();
  });

  it('can no longer be changed through the profile endpoint', async () => {
    const { client } = await signup();
    const res = await client.patch('/me/profile', { email: freshEmail() });
    expect(res.status).toBe(400);
  });

  it('revokes other sessions', async () => {
    const { client, email, user } = await signup();
    const other = await secondDevice(email);
    expect((await client.patch('/me/email', { email: freshEmail(), currentPassword: PASSWORD })).status).toBe(200);
    expect((await other.get('/auth/me')).status).toBe(401);
    expect(await sessionCount(user.id)).toBe(1);
  });

  it('requires a recent sign-in for OAuth-only accounts', async () => {
    const stale = await oauthOnlyUser('github', 60 * 60_000);
    const denied = await stale.client.patch('/me/email', { email: freshEmail() });
    expect(denied.status).toBe(403);
    expect(denied.json.code).toBe('reauth_required');

    const fresh = await oauthOnlyUser('github', 0);
    expect((await fresh.client.patch('/me/email', { email: freshEmail() })).status).toBe(200);
  });
});

describe('account deletion', () => {
  it('requires the current password for password accounts', async () => {
    const { client, user } = await signup();
    expect((await client.del('/me', {})).status).toBe(400);
    expect((await client.del('/me', { currentPassword: 'Nope123!' })).status).toBe(400);
    expect(await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(user.id).first()).not.toBeNull();

    const ok = await client.del('/me', { currentPassword: PASSWORD });
    expect(ok.status).toBe(200);
    expect(await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(user.id).first()).toBeNull();
    expect(await sessionCount(user.id)).toBe(0);
  });

  it('cannot delete an OAuth-only account with a stale session (typing the email is not enough)', async () => {
    const { client, email, user } = await oauthOnlyUser('google', 60 * 60_000);
    const res = await client.del('/me', { currentPassword: email });
    expect(res.status).toBe(403);
    expect(res.json.code).toBe('reauth_required');
    expect(await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(user.id).first()).not.toBeNull();
  });

  it('deletes an OAuth-only account right after a fresh sign-in', async () => {
    const { client, user } = await oauthOnlyUser('google', 0);
    expect((await client.del('/me', {})).status).toBe(200);
    expect(await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(user.id).first()).toBeNull();
  });
});

describe('OAuth disconnect', () => {
  it('prevents removing the last login method', async () => {
    const { client, user } = await oauthOnlyUser('github');
    const res = await client.del('/me/connections/github');
    expect(res.status).toBe(400);
    expect(res.json.error).toMatch(/only way to sign in/);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM oauth_accounts WHERE user_id = ?').bind(user.id).first<{ n: number }>();
    expect(n!.n).toBe(1);
  });

  it('allows disconnecting when another provider remains', async () => {
    const { client, user } = await oauthOnlyUser('github');
    await env.DB.prepare('INSERT INTO oauth_accounts (provider, provider_user_id, user_id, created_at) VALUES (?, ?, ?, ?)')
      .bind('google', `google-${user.id}`, user.id, Date.now())
      .run();
    expect((await client.del('/me/connections/github')).status).toBe(200);
    expect((await client.del('/me/connections/google')).status).toBe(400);
  });

  it('allows disconnecting when the account has a password', async () => {
    const { client, user } = await signup();
    await env.DB.prepare('INSERT INTO oauth_accounts (provider, provider_user_id, user_id, created_at) VALUES (?, ?, ?, ?)')
      .bind('github', `github-${user.id}`, user.id, Date.now())
      .run();
    expect((await client.del('/me/connections/github')).status).toBe(200);
  });

  it('returns 404 for a provider that is not connected', async () => {
    const { client } = await signup();
    expect((await client.del('/me/connections/github')).status).toBe(404);
  });
});

describe('session lifetime', () => {
  it('rejects sessions older than the absolute maximum even if not expired', async () => {
    const { client, user } = await signup();
    await env.DB.prepare('UPDATE sessions SET created_at = ? WHERE user_id = ?').bind(Date.now() - 91 * 86_400_000, user.id).run();
    expect((await client.get('/auth/me')).status).toBe(401);
    expect(await sessionCount(user.id)).toBe(0);
  });

  it('exposes hasPassword so the UI knows which confirmation to ask for', async () => {
    const { client } = await signup();
    expect((await client.get('/auth/me')).json.user.hasPassword).toBe(true);
    const oauth = await oauthOnlyUser();
    expect((await oauth.client.get('/auth/me')).json.user.hasPassword).toBe(false);
  });
});
