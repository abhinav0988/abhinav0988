import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { loginSchema, signupSchema } from '@progressstack/shared';
import { userPreferences, users } from '../db/schema';
import type { AppEnv } from '../env';
import { hashPassword, verifyPassword } from '../lib/crypto';
import { conflict, unauthorized, validate } from '../lib/http';
import { createSession, destroySession } from '../lib/session';
import { createUser, publicUser } from '../lib/users';
import { authMiddleware } from '../middleware/auth';
import { oauthRoutes } from './oauth';

export const authRoutes = new Hono<AppEnv>();

authRoutes.post('/signup', validate('json', signupSchema), async (c) => {
  const db = c.get('db');
  const { fullName, email, password } = c.req.valid('json');
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) throw conflict('An account with this email already exists');
  const user = await createUser(db, fullName, email, await hashPassword(password));
  await createSession(c, db, user.id);
  return c.json({ user: publicUser(user) }, 201);
});

authRoutes.post('/login', validate('json', loginSchema), async (c) => {
  const db = c.get('db');
  const { email, password, remember } = c.req.valid('json');
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || !(await verifyPassword(password, user.passwordHash))) throw unauthorized('Invalid email or password');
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

authRoutes.route('/oauth', oauthRoutes);
