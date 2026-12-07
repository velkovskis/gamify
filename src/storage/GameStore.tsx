import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import type { Entity, GameState } from '../core';
import { loadState, saveChanges } from './db';

interface Game {
  state: GameState;
  /** Persists the changed records, then updates in-memory state. */
  save(changes: Partial<GameState>): Promise<void>;
}

const GameContext = createContext<Game | null>(null);

function upsertById<T extends Entity>(list: T[], changed: T[]): T[] {
  const byId = new Map(changed.map((r) => [r.id, r]));
  const merged = list.map((r) => byId.get(r.id) ?? r);
  const known = new Set(list.map((r) => r.id));
  return [...merged, ...changed.filter((r) => !known.has(r.id))];
}

/** Loads the whole GameState from SQLite once; screens read it and write through `save`. Must sit inside SQLiteProvider. */
export function GameProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [state, setState] = useState<GameState | null>(null);

  useEffect(() => {
    loadState(db).then(setState);
  }, [db]);

  const save = useCallback(
    async (changes: Partial<GameState>) => {
      await saveChanges(db, changes);
      setState((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        for (const key of Object.keys(changes) as (keyof GameState)[]) {
          next[key] = upsertById<Entity>(prev[key], changes[key]!) as never;
        }
        return next;
      });
    },
    [db],
  );

  if (!state) return null;
  return <GameContext.Provider value={{ state, save }}>{children}</GameContext.Provider>;
}

export function useGame(): Game {
  const game = useContext(GameContext);
  if (!game) throw new Error('useGame must be used inside GameProvider');
  return game;
}
