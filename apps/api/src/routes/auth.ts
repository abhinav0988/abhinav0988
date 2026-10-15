import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { forgotPasswordSchema, loginSchema, signupSchema } from '@progressstack/shared';
import { sessions, userPreferences, users } from '../db/schema';
import type { AppEnv } from '../env';
import { hashPassword, verifyPassword } from '../lib/crypto';
import { conflict, notFound, now, unauthorized, validate } from '../lib/http';
import { AUTH_LIMITS, clientIp, consume, enforce, enforceNotBlocked, resetLimit } from '../lib/rateLimit';
import { createSession, destroySession } from '../lib/session';
import { createUser, hasPasswordHash, publicUser } from '../lib/users';
import { authMiddleware } from '../middleware/auth';
import { oauthRoutes } from './oauth';

export const authRoutes = new Hono<AppEnv>();

let dummy: Promise<string> | undefined;
const dummyHash = () => (dummy ??= hashPassword(crypto.randomUUID()));

authRoutes.post('/signup', validate('json', signupSchema), async (c) => {
  const db = c.get('db');
  const { fullName, email, password } = c.req.valid('json');
  await enforce(c.env.DB, AUTH_LIMITS.signupIp, clientIp(c));
  await enforce(c.env.DB, AUTH_LIMITS.signupEmail, email);
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) throw conflict('An account with this email already exists');
  const user = await createUser(db, fullName, email, await hashPassword(password));
  const token = await createSession(c, db, user.id);
  return c.json({ user: publicUser(user), ...(token && { token }) }, 201);
});

authRoutes.post('/login', validate('json', loginSchema), async (c) => {
  const db = c.get('db');
  const { email, password, remember } = c.req.valid('json');
  // Limits apply identically whether or not the account exists, so 429s don't reveal accounts.
  await enforce(c.env.DB, AUTH_LIMITS.loginIp, clientIp(c));
  await enforceNotBlocked(c.env.DB, AUTH_LIMITS.loginEmail, email);
  const [user] = await db.select().from(users).where(eq(users.email, email));
  // Unknown emails and password-less accounts still pay the PBKDF2 cost so timing doesn't reveal accounts.
  const stored = user && hasPasswordHash(user.passwordHash) ? user.passwordHash : await dummyHash();
  const valid = await verifyPassword(password, stored);
  if (!user || !valid) {
    await consume(c.env.DB, AUTH_LIMITS.loginEmail, email);
    throw unauthorized('Invalid email or password');
  }
  await resetLimit(c.env.DB, AUTH_LIMITS.loginEmail, email);
  const token = await createSession(c, db, user.id, remember);
  return c.json({ user: publicUser(user), ...(token && { token }) });
});

authRoutes.post('/logout', async (c) => {
  await destroySession(c, c.get('db'));
  return c.json({ ok: true });
});

authRoutes.get('/me', authMiddleware, async (c) => {
  const db = c.get('db');
  const [user] = await db.select().from(users).where(eq(users.id, c.get('userId')));
  if (!user) throw unauthorized();
  const [preferences] = await db.select().from(userPreferences).where(eq(userPreferences.userId, user.id));
  return c.json({ user: publicUser(user), preferences });
});

/** Public capability flags for the auth UI (no secrets leaked). */
authRoutes.get('/capabilities', (c) =>
  c.json({
    google: Boolean(c.env.GOOGLE_CLIENT_ID && c.env.GOOGLE_CLIENT_SECRET),
    github: Boolean(c.env.GITHUB_CLIENT_ID && c.env.GITHUB_CLIENT_SECRET),
  }),
);

authRoutes.post('/forgot-password', validate('json', forgotPasswordSchema), async (c) => {
  const db = c.get('db');
  const { email, newPassword } = c.req.valid('json');
  await enforce(c.env.DB, AUTH_LIMITS.forgotIp, clientIp(c));
  await enforce(c.env.DB, AUTH_LIMITS.forgotEmail, email);

  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (!user) throw notFound('Account');

  const passwordHash = await hashPassword(newPassword);
  await db.batch([
    db.update(users).set({ passwordHash, updatedAt: now() }).where(eq(users.id, user.id)),
    db.delete(sessions).where(eq(sessions.userId, user.id)),
  ]);
  await resetLimit(c.env.DB, AUTH_LIMITS.loginEmail, email);
  return c.json({ ok: true, message: 'Password updated. Log in with your new password.' });
});

authRoutes.route('/oauth', oauthRoutes);
