import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { AUTH_LIMITS, consume, peek, resetLimit } from '../src/lib/rateLimit';
import { Client, PASSWORD, freshEmail, signup } from './helpers';

describe('rate limiter', () => {
  const rule = { name: 'test:unit', limit: 3, windowSec: 60 };

  it('allows up to the limit, then blocks until the window resets', async () => {
    const t0 = 1_000_000;
    for (let i = 1; i <= 3; i++) expect((await consume(env.DB, rule, 'a', t0)).allowed).toBe(true);
    const blocked = await consume(env.DB, rule, 'a', t0 + 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBe(59);
    expect((await consume(env.DB, rule, 'a', t0 + 61_000)).allowed).toBe(true);
  });

  it('keeps subjects independent, can be reset, and never stores the raw subject', async () => {
    for (let i = 0; i < 3; i++) await consume(env.DB, rule, 'person@example.test');
    expect((await peek(env.DB, rule, 'person@example.test')).allowed).toBe(false);
    expect((await peek(env.DB, rule, 'other@example.test')).allowed).toBe(true);
    const raw = await env.DB.prepare("SELECT COUNT(*) AS n FROM rate_limits WHERE key LIKE '%person@%'").first<{ n: number }>();
    expect(raw!.n).toBe(0);
    await resetLimit(env.DB, rule, 'person@example.test');
    expect((await peek(env.DB, rule, 'person@example.test')).allowed).toBe(true);
  });
});

describe('login throttling', () => {
  it('logs in normally before the threshold', async () => {
    const { email } = await signup();
    const client = new Client();
    for (let i = 0; i < AUTH_LIMITS.loginEmail.limit - 1; i++) {
      expect((await client.post('/auth/login', { email, password: 'Wrong1!x' })).status).toBe(401);
    }
    const ok = await client.post('/auth/login', { email, password: PASSWORD });
    expect(ok.status).toBe(200);
    expect(client.cookie).toMatch(/^ps_session=/);
  });

  it('returns 429 with Retry-After after repeated failures, even with the right password', async () => {
    const { email } = await signup();
    const client = new Client();
    for (let i = 0; i < AUTH_LIMITS.loginEmail.limit; i++) {
      expect((await client.post('/auth/login', { email, password: 'Wrong1!x' })).status).toBe(401);
    }
    const blocked = await client.post('/auth/login', { email, password: PASSWORD });
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(blocked.json.error).toMatch(/Too many attempts/);
  });

  it('throttles unknown emails identically, so 429s do not reveal whether an account exists', async () => {
    const email = freshEmail('ghost');
    const client = new Client();
    const statuses: number[] = [];
    for (let i = 0; i <= AUTH_LIMITS.loginEmail.limit; i++) {
      statuses.push((await client.post('/auth/login', { email, password: 'Wrong1!x' })).status);
    }
    expect(statuses.slice(0, -1).every((s) => s === 401)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });

  it('limits a single IP across many emails', async () => {
    const client = new Client();
    let last = 0;
    for (let i = 0; i <= AUTH_LIMITS.loginIp.limit; i++) {
      last = (await client.post('/auth/login', { email: freshEmail('spray'), password: 'Wrong1!x' })).status;
    }
    expect(last).toBe(429);
  });

  it('clears the failure counter after a successful login', async () => {
    const { email } = await signup();
    const client = new Client();
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < AUTH_LIMITS.loginEmail.limit - 1; i++) await client.post('/auth/login', { email, password: 'Wrong1!x' });
      expect((await client.post('/auth/login', { email, password: PASSWORD })).status).toBe(200);
    }
  });
});

describe('signup throttling', () => {
  it('limits signups per IP', async () => {
    const client = new Client();
    const statuses: number[] = [];
    for (let i = 0; i <= AUTH_LIMITS.signupIp.limit; i++) {
      statuses.push((await client.post('/auth/signup', { fullName: 'Bot', email: freshEmail('bot'), password: PASSWORD })).status);
    }
    expect(statuses.slice(0, -1).every((s) => s === 201)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });

  it('limits repeated signups for one email from different IPs', async () => {
    const email = freshEmail('dup');
    const statuses: number[] = [];
    for (let i = 0; i <= AUTH_LIMITS.signupEmail.limit; i++) {
      statuses.push((await new Client().post('/auth/signup', { fullName: 'Dup', email, password: PASSWORD })).status);
    }
    expect(statuses[0]).toBe(201);
    expect(statuses.at(-1)).toBe(429);
  });
});

describe('password recovery safety', () => {
  it('rejects unauthenticated password changes without altering credentials or sessions', async () => {
    const { email, client: old } = await signup();
    const reset = await new Client().post('/auth/forgot-password', { email, newPassword: 'NewPass1!' });
    expect(reset.status).toBe(503);
    expect((await old.get('/auth/me')).status).toBe(200);
    expect((await new Client().post('/auth/login', { email, password: PASSWORD })).status).toBe(200);
    expect((await new Client().post('/auth/login', { email, password: 'NewPass1!' })).status).toBe(401);
  });

  it('gives the same unavailable response for an unknown account and malformed request', async () => {
    const missing = await new Client().post('/auth/forgot-password', { email: freshEmail('missing'), newPassword: 'NewPass1!' });
    const { email } = await signup();
    const known = await new Client().post('/auth/forgot-password', { email, newPassword: 'NewPass1!' });
    const weak = await new Client().post('/auth/forgot-password', { email, newPassword: 'short' });
    expect(missing.status).toBe(503);
    expect(known.status).toBe(503);
    expect(weak.status).toBe(503);
    expect(missing.json).toEqual(known.json);
    expect(weak.json).toEqual(known.json);
    expect((await new Client().post('/auth/login', { email, password: PASSWORD })).status).toBe(200);
  });
});
