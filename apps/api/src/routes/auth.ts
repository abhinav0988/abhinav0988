import { Hono } from 'hono';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { forgotPasswordSchema, loginSchema, resetPasswordSchema, signupSchema } from '@progressstack/shared';
import { passwordResetTokens, sessions, userPreferences, users } from '../db/schema';
import type { AppEnv } from '../env';
import { hashPassword, randomToken, sha256Hex, verifyPassword } from '../lib/crypto';
import { passwordResetConfigured, sendPasswordResetEmail } from '../lib/email';
import { badRequest, conflict, newId, now, unauthorized, validate } from '../lib/http';
import { AUTH_LIMITS, clientIp, consume, enforce, enforceNotBlocked, resetLimit } from '../lib/rateLimit';
import { createSession, destroySession } from '../lib/session';
import { createUser, hasPasswordHash, publicUser } from '../lib/users';
import { authMiddleware } from '../middleware/auth';
import { oauthRoutes } from './oauth';

export const authRoutes = new Hono<AppEnv>();

let dummy: Promise<string> | undefined;
const dummyHash = () => (dummy ??= hashPassword(crypto.randomUUID()));

const RESET_TTL_MS = 60 * 60_000;
const GENERIC_FORGOT =
  'If an account with that email can reset its password, you will receive reset instructions shortly.';

authRoutes.post('/signup', validate('json', signupSchema), async (c) => {
  const db = c.get('db');
  const { fullName, email, password } = c.req.valid('json');
  await enforce(c.env.DB, AUTH_LIMITS.signupIp, clientIp(c));
  await enforce(c.env.DB, AUTH_LIMITS.signupEmail, email);
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) throw conflict('An account with this email already exists');
  const user = await createUser(db, fullName, email, await hashPassword(password));
  await createSession(c, db, user.id);
  return c.json({ user: publicUser(user) }, 201);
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
  await createSession(c, db, user.id, remember);
  return c.json({ user: publicUser(user) });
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
    passwordReset: passwordResetConfigured(c.env),
  }),
);

authRoutes.post('/forgot-password', validate('json', forgotPasswordSchema), async (c) => {
  const db = c.get('db');
  const { email } = c.req.valid('json');
  await enforce(c.env.DB, AUTH_LIMITS.forgotIp, clientIp(c));
  await enforce(c.env.DB, AUTH_LIMITS.forgotEmail, email);

  if (!passwordResetConfigured(c.env)) {
    throw badRequest('Password reset by email is not configured on this server.');
  }

  const [user] = await db.select().from(users).where(eq(users.email, email));
  // Same response whether the account is missing, OAuth-only, or ready — plus a dummy hash cost.
  await dummyHash();
  const body: { ok: true; message: string; resetUrl?: string } = { ok: true, message: GENERIC_FORGOT };

  if (user && hasPasswordHash(user.passwordHash)) {
    const token = randomToken(32);
    const ts = now();
    await db.insert(passwordResetTokens).values({
      id: newId(),
      userId: user.id,
      tokenHash: await sha256Hex(token),
      expiresAt: ts + RESET_TTL_MS,
      createdAt: ts,
    });
    const origin = c.env.APP_URL ?? new URL(c.req.url).origin;
    const resetUrl = `${origin.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(token)}`;
    await sendPasswordResetEmail(c.env, email, resetUrl);
    if (c.env.RETURN_RESET_TOKEN === '1') body.resetUrl = resetUrl;
  }

  return c.json(body);
});

authRoutes.post('/reset-password', validate('json', resetPasswordSchema), async (c) => {
  const db = c.get('db');
  const { token, newPassword } = c.req.valid('json');
  const tokenHash = await sha256Hex(token);
  const [row] = await db
    .select()
    .from(passwordResetTokens)
    .where(and(eq(passwordResetTokens.tokenHash, tokenHash), isNull(passwordResetTokens.usedAt), gt(passwordResetTokens.expiresAt, now())));
  if (!row) throw badRequest('This reset link is invalid or has expired.');

  const passwordHash = await hashPassword(newPassword);
  const ts = now();
  await db.batch([
    db.update(users).set({ passwordHash, updatedAt: ts }).where(eq(users.id, row.userId)),
    db.update(passwordResetTokens).set({ usedAt: ts }).where(eq(passwordResetTokens.id, row.id)),
    db.delete(sessions).where(eq(sessions.userId, row.userId)),
  ]);
  await createSession(c, db, row.userId, true);
  const [user] = await db.select().from(users).where(eq(users.id, row.userId));
  return c.json({ user: publicUser(user), ok: true });
});

authRoutes.route('/oauth', oauthRoutes);
