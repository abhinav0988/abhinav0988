import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema';
import type { DB } from '../env';

export function createDb(d1: D1Database): DB {
  return drizzle(d1, { schema });
}
