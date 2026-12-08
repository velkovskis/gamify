import type { SQLiteDatabase } from 'expo-sqlite';

import {
  starterStats,
  upgradeActivityRecord,
  upgradeHabitRecord,
  upgradeWeekRecord,
  type Entity,
  type GameState,
} from '../core';

export const DB_NAME = 'gamify.db';

type Table = keyof GameState;

/** Every GameState key is a table of whole records as JSON, keyed by UUID with a last-changed timestamp. */
function createTable(db: SQLiteDatabase, table: Table): Promise<void> {
  return db.execAsync(`CREATE TABLE ${table} (id TEXT PRIMARY KEY NOT NULL, updated_at INTEGER NOT NULL, data TEXT NOT NULL)`);
}

/** SQLiteProvider onInit: creates tables and seeds starter Stats on first launch. Append new versions, never edit old ones. */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  const version = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  if (version < 1) {
    await db.execAsync('PRAGMA journal_mode = WAL');
    await db.withTransactionAsync(async () => {
      for (const table of ['stats', 'habits', 'activities'] as const) await createTable(db, table);
      await upsert(db, 'stats', starterStats(Date.now()));
      await db.execAsync('PRAGMA user_version = 1');
    });
  }
  if (version < 2) {
    await db.withTransactionAsync(async () => {
      await createTable(db, 'weeks');
      await db.execAsync('PRAGMA user_version = 2');
    });
  }
  if (version < 3) {
    // Weeks are now keyed by local date (`week`), not by the epoch ms of Monday 00:00.
    await db.withTransactionAsync(async () => {
      await upsert(db, 'weeks', (await loadAll<Parameters<typeof upgradeWeekRecord>[0]>(db, 'weeks')).map(upgradeWeekRecord));
      await db.execAsync('PRAGMA user_version = 3');
    });
  }
  if (version < 4) {
    // Habits now have a Measure (Timed or Action) instead of a unit with its own XP conversion. Activities and Stat XP stay.
    await db.withTransactionAsync(async () => {
      await upsert(db, 'habits', (await loadAll<Parameters<typeof upgradeHabitRecord>[0]>(db, 'habits')).map(upgradeHabitRecord));
      await db.execAsync('PRAGMA user_version = 4');
    });
  }
  if (version < 5) {
    // v2: Goals and Rewards get their own tables; Activities gain a Goal reference and Goal bonus XP (none so far).
    await db.withTransactionAsync(async () => {
      for (const table of ['goals', 'rewards'] as const) await createTable(db, table);
      await upsert(db, 'activities', (await loadAll<Parameters<typeof upgradeActivityRecord>[0]>(db, 'activities')).map(upgradeActivityRecord));
      await db.execAsync('PRAGMA user_version = 5');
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
    habits: (await loadAll<Parameters<typeof upgradeHabitRecord>[0]>(db, 'habits')).map(upgradeHabitRecord),
    activities: await loadAll(db, 'activities'),
    weeks: await loadAll(db, 'weeks'),
    goals: await loadAll(db, 'goals'),
    rewards: await loadAll(db, 'rewards'),
  };
}

/** Inserts or updates every given record in one transaction. */
export async function saveChanges(db: SQLiteDatabase, changes: Partial<GameState>): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const [table, records] of Object.entries(changes)) {
      await upsert(db, table as Table, records);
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

/** Deletes one record for good. */
export async function deleteRecord(db: SQLiteDatabase, table: Table, id: string): Promise<void> {
  await db.runAsync(`DELETE FROM ${table} WHERE id = ?`, id);
}
