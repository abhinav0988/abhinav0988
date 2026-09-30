import { eq } from 'drizzle-orm';
import { userPreferences, users } from '../db/schema';
import type { DB } from '../env';
import { newId, now } from './http';

export function publicUser(u: typeof users.$inferSelect) {
  return { id: u.id, fullName: u.fullName, email: u.email, avatarKey: u.avatarKey, createdAt: u.createdAt };
}

export async function createUser(db: DB, fullName: string, email: string, passwordHash: string) {
  const ts = now();
  const id = newId();
  await db.batch([
    db.insert(users).values({ id, fullName, email, passwordHash, createdAt: ts, updatedAt: ts }),
    db.insert(userPreferences).values({ userId: id, updatedAt: ts }),
  ]);
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return user;
}
