import { openDatabaseAsync } from 'expo-sqlite';
import { initializeSchema } from './schema';
import type { SqliteDatabase } from './sqliteScheduleRepository';

export const DATABASE_NAME = 'myvidget.db';

/** Native adapter: opens expo-sqlite database and applies the schema. */
export async function openScheduleDatabase(): Promise<SqliteDatabase> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  await initializeSchema(db);
  return db;
}
