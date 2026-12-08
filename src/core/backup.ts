import type { GameState, Millis } from './types';

/** Backup file format version. Bump it when a stored record changes shape in a way old Imports can't read. */
export const BACKUP_VERSION = 1;

// A Record so TypeScript forces every new GameState key (= table) into the backup.
const KINDS: Record<keyof GameState, true> = { stats: true, habits: true, activities: true, weeks: true };

export type ImportResult = { ok: true; state: GameState } | { ok: false; error: string };

/** The whole GameState as one versioned JSON document. `app` comes first so a cut-off file is still recognisable. */
export function exportBackup(state: GameState, { now }: { now: Millis }): string {
  return JSON.stringify({ app: 'gamify', version: BACKUP_VERSION, exportedAt: now, data: state });
}

const NOT_BACKUP = 'This file is not a gamify backup.';
const DAMAGED = 'This backup is damaged or incomplete.';

/** Parses and checks a backup: the full state, or an error and nothing else. */
export function importBackup(text: string): ImportResult {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, error: /^\s*\{\s*"app"\s*:\s*"gamify"/.test(text) ? DAMAGED : NOT_BACKUP };
  }
  if (!isObject(file) || file.app !== 'gamify') return { ok: false, error: NOT_BACKUP };
  if (typeof file.version === 'number' && file.version > BACKUP_VERSION) {
    return { ok: false, error: 'This backup was made by a newer version of gamify. Update the app, then import it.' };
  }
  if (file.version !== BACKUP_VERSION || !isObject(file.data)) return { ok: false, error: DAMAGED };

  const state = {} as Record<keyof GameState, unknown[]>;
  for (const kind of Object.keys(KINDS) as (keyof GameState)[]) {
    const records = file.data[kind];
    if (!Array.isArray(records) || !records.every(isEntity)) return { ok: false, error: DAMAGED };
    if (new Set(records.map((r) => r.id)).size !== records.length) return { ok: false, error: DAMAGED };
    state[kind] = records;
  }
  // shortcut: checks only the backup envelope and record ids/timestamps, not each field; add per-record checks if hand-edited files show up.
  return { ok: true, state: state as unknown as GameState };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isEntity(v: unknown): v is { id: string; updatedAt: number } {
  return isObject(v) && typeof v.id === 'string' && v.id !== '' && Number.isFinite(v.updatedAt);
}
