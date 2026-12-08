import { randomUUID } from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { evaluateWeeks, type Entity, type GameState } from '../core';
import { loadState, replaceAll, saveChanges } from './db';

interface Game {
  state: GameState;
  /** Persists the changed records and deletes the `removed` ones in one transaction, then updates in-memory state. */
  save(changes: Partial<GameState>, removed?: Partial<GameState>): Promise<void>;
  /** Import: replaces all stored data with `state` in one transaction. */
  replace(state: GameState): Promise<void>;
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
    async (changes: Partial<GameState>, removed: Partial<GameState> = {}) => {
      await saveChanges(db, changes, removed);
      setState((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        for (const key of Object.keys(changes) as (keyof GameState)[]) {
          next[key] = upsertById<Entity>(next[key], changes[key]!) as never;
        }
        for (const key of Object.keys(removed) as (keyof GameState)[]) {
          const gone = new Set(removed[key]!.map((r) => r.id));
          next[key] = (next[key] as Entity[]).filter((r) => !gone.has(r.id)) as never;
        }
        return next;
      });
    },
    [db],
  );

  const replace = useCallback(
    async (next: GameState) => {
      await replaceAll(db, next);
      setState(next);
    },
    [db],
  );

  // Weeks are evaluated lazily, no background job: on app open, on return to the foreground, and after any save
  // (so a week ending while the app stays open is caught too). Saved weeks make the next run a no-op.
  const evaluating = useRef(false);
  useEffect(() => {
    if (!state) return;
    const catchUp = () => {
      if (evaluating.current) return;
      const result = evaluateWeeks(state, { now: Date.now(), newId: randomUUID });
      if (!result.weeks.length) return;
      evaluating.current = true;
      save(result).finally(() => (evaluating.current = false));
    };
    catchUp();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && catchUp());
    return () => sub.remove();
  }, [state, save]);

  if (!state) return null;
  return <GameContext.Provider value={{ state, save, replace }}>{children}</GameContext.Provider>;
}

export function useGame(): Game {
  const game = useContext(GameContext);
  if (!game) throw new Error('useGame must be used inside GameProvider');
  return game;
}
