import { env } from 'cloudflare:test';
import { app } from '../src/index';

let ipCounter = 0;
let emailCounter = 0;

/** A distinct client IP per call so IP buckets from one test never throttle another. */
export const freshIp = () => {
  const n = ++ipCounter;
  return `10.${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255}`;
};
export const freshEmail = (prefix = 'user') => `${prefix}${++emailCounter}-${Date.now()}@example.test`;
export const PASSWORD = 'Secret1!';

/** Minimal cookie-carrying client over `app.request`, using the test D1/R2 bindings. */
export class Client {
  cookie = '';
  constructor(public ip = freshIp()) {}

  async request(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const res = await app.request(
      `http://localhost/api${path}`,
      {
        method,
        headers: {
          'CF-Connecting-IP': this.ip,
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
          ...(this.cookie && { Cookie: this.cookie }),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      env,
    );
    const set = res.headers.get('set-cookie');
    const match = set?.match(/ps_session=([^;]*)/);
    if (match) this.cookie = match[1] ? `ps_session=${match[1]}` : '';
    const text = await res.text();
    let json: any; // eslint-disable-line @typescript-eslint/no-explicit-any
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = text;
    }
    return { status: res.status, headers: res.headers, json };
  }

  get = (path: string) => this.request('GET', path);
  post = (path: string, body: unknown = {}) => this.request('POST', path, body);
  patch = (path: string, body: unknown) => this.request('PATCH', path, body);
  put = (path: string, body: unknown) => this.request('PUT', path, body);
  del = (path: string, body?: unknown) => this.request('DELETE', path, body);
}

export async function signup(email = freshEmail(), password = PASSWORD) {
  const client = new Client();
  const res = await client.post('/auth/signup', { fullName: 'Test User', email, password });
  if (res.status !== 201) throw new Error(`signup failed: ${res.status} ${JSON.stringify(res.json)}`);
  return { client, email, user: res.json.user as { id: string; email: string; hasPassword: boolean } };
}

/** Creates an OAuth-only account (no password) with a linked provider and a session of the given age. */
export async function oauthOnlyUser(provider = 'github', sessionAgeMs = 0) {
  const { client, email, user } = await signup();
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET password_hash = 'oauth$none' WHERE id = ?").bind(user.id),
    env.DB.prepare('INSERT INTO oauth_accounts (provider, provider_user_id, user_id, created_at) VALUES (?, ?, ?, ?)').bind(
      provider,
      `${provider}-${user.id}`,
      user.id,
      Date.now(),
    ),
    env.DB.prepare('UPDATE sessions SET created_at = ? WHERE user_id = ?').bind(Date.now() - sessionAgeMs, user.id),
  ]);
  return { client, email, user };
}

export const sessionCount = async (userId: string) =>
  (await env.DB.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?').bind(userId).first<{ n: number }>())!.n;
