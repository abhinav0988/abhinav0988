import { describe, expect, it } from 'vitest';
import { Client, PASSWORD, freshEmail } from './helpers';

const TOKEN_MODE = { 'X-Auth-Mode': 'token' };
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

async function tokenSignup(client = new Client()) {
  const email = freshEmail('mobile');
  const res = await client.request('POST', '/auth/signup', { fullName: 'Mobile User', email, password: PASSWORD }, TOKEN_MODE);
  return { client, email, res, token: res.json.token as string };
}

describe('token (mobile) auth', () => {
  it('signup and login return a token in the body and never set a cookie', async () => {
    const { client, email, res, token } = await tokenSignup();
    expect(res.status).toBe(201);
    expect(token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(client.cookie).toBe('');

    const login = await client.request('POST', '/auth/login', { email, password: PASSWORD }, TOKEN_MODE);
    expect(login.status).toBe(200);
    expect(login.json.token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect(login.json.token).not.toBe(token);
    expect(login.headers.get('set-cookie')).toBeNull();
  });

  it('browser login is unchanged: cookie set, no token in the body', async () => {
    const client = new Client();
    const email = freshEmail('web');
    const res = await client.post('/auth/signup', { fullName: 'Web User', email, password: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.json.token).toBeUndefined();
    expect(client.cookie).toMatch(/^ps_session=/);
  });

  it('bearer token authorizes protected routes without refreshing a cookie', async () => {
    const { client, token } = await tokenSignup();
    const me = await client.request('GET', '/auth/me', undefined, bearer(token));
    expect(me.status).toBe(200);
    expect(me.json.user.fullName).toBe('Mobile User');
    expect(me.headers.get('set-cookie')).toBeNull();

    const created = await client.request('POST', '/companies', { name: 'Token Co' }, bearer(token));
    expect(created.status).toBe(201);
  });

  it('rejects missing, malformed and unknown bearer tokens', async () => {
    const client = new Client();
    expect((await client.request('GET', '/auth/me', undefined, { Authorization: 'Bearer' })).status).toBe(401);
    expect((await client.request('GET', '/auth/me', undefined, { Authorization: 'Bearer short' })).status).toBe(401);
    expect((await client.request('GET', '/auth/me', undefined, { Authorization: 'Basic abcdefghijklmnopqrstuvwxyz' })).status).toBe(401);
    expect((await client.request('GET', '/auth/me', undefined, bearer('x'.repeat(43)))).status).toBe(401);
  });

  it("a user's token cannot read another user's data", async () => {
    const a = await tokenSignup();
    const b = await tokenSignup();
    const co = await a.client.request('POST', '/companies', { name: 'Private Co' }, bearer(a.token));
    const read = await b.client.request('GET', `/companies/${co.json.id}`, undefined, bearer(b.token));
    expect(read.status).toBe(404);
    const list = await b.client.request('GET', '/companies', undefined, bearer(b.token));
    expect(list.json.items.map((c: { name: string }) => c.name)).not.toContain('Private Co');
  });

  it('logout revokes the bearer token', async () => {
    const { client, token } = await tokenSignup();
    expect((await client.request('POST', '/auth/logout', {}, bearer(token))).status).toBe(200);
    expect((await client.request('GET', '/auth/me', undefined, bearer(token))).status).toBe(401);
  });

  it('password change revokes old tokens and returns a fresh one', async () => {
    const { client, token } = await tokenSignup();
    const res = await client.request(
      'PATCH',
      '/me/password',
      { currentPassword: PASSWORD, newPassword: 'Newpass2@' },
      bearer(token),
    );
    expect(res.status).toBe(200);
    expect(res.json.token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect((await client.request('GET', '/auth/me', undefined, bearer(token))).status).toBe(401);
    expect((await client.request('GET', '/auth/me', undefined, bearer(res.json.token))).status).toBe(200);
  });
});
