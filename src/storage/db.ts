import type { SQLiteDatabase } from 'expo-sqlite';

import { starterStats, type Entity, type GameState } from '../core';

export const DB_NAME = 'gamify.db';

type Table = keyof GameState;

/** SQLiteProvider onInit: creates tables and seeds starter Stats on first launch. Append new versions, never edit old ones. */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  const version = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  if (version < 1) {
    await db.execAsync('PRAGMA journal_mode = WAL');
    await db.withTransactionAsync(async () => {
      // Every GameState key is a table of whole records as JSON, keyed by UUID with a last-changed timestamp.
      for (const table of ['stats', 'habits', 'activities']) {
        await db.execAsync(
          `CREATE TABLE ${table} (id TEXT PRIMARY KEY NOT NULL, updated_at INTEGER NOT NULL, data TEXT NOT NULL)`,
        );
      }
      await upsert(db, 'stats', starterStats(Date.now()));
      await db.execAsync('PRAGMA user_version = 1');
    });
  }
  if (version < 2) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(
        'CREATE TABLE weeks (id TEXT PRIMARY KEY NOT NULL, updated_at INTEGER NOT NULL, data TEXT NOT NULL)',
      );
      await db.execAsync('PRAGMA user_version = 2');
    });
  }
}

async function upsert(db: SQLiteDatabase, table: Table, records: Entity[]): Promise<void> {
  for (const r of records) {
    // ON CONFLICT (not INSERT OR REPLACE) keeps the rowid, so load order stays insertion order.
    await db.runAsync(
      `INSERT INTO ${table} (id, updated_at, data) VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at, data = excluded.data`,
      r.id,
      r.updatedAt,
      JSON.stringify(r),
    );
  }
}

async function loadAll<T>(db: SQLiteDatabase, table: Table): Promise<T[]> {
  const rows = await db.getAllAsync<{ data: string }>(`SELECT data FROM ${table} ORDER BY rowid`);
  return rows.map((r) => JSON.parse(r.data) as T);
}

export async function loadState(db: SQLiteDatabase): Promise<GameState> {
  return {
    stats: await loadAll(db, 'stats'),
    habits: await loadAll(db, 'habits'),
    activities: await loadAll(db, 'activities'),
    weeks: await loadAll(db, 'weeks'),
  };
}

/** Inserts or updates every given record, and deletes every `removed` one by id, in one transaction. */
export async function saveChanges(
  db: SQLiteDatabase,
  changes: Partial<GameState>,
  removed: Partial<GameState> = {},
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const [table, records] of Object.entries(changes)) {
      await upsert(db, table as Table, records);
    }
    for (const [table, records] of Object.entries(removed)) {
      for (const r of records) await db.runAsync(`DELETE FROM ${table} WHERE id = ?`, r.id);
    }
  });
}

/** Import: swaps every table's contents for `state` in one transaction (all or nothing). */
export async function replaceAll(db: SQLiteDatabase, state: GameState): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const [table, records] of Object.entries(state)) {
      await db.execAsync(`DELETE FROM ${table}`);
      await upsert(db, table as Table, records);
    }
  });
}
