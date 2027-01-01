import type { SQLiteDatabase } from 'expo-sqlite';

export const WAGEBOOK_DATABASE_NAME = 'wagebook.db';

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
}
