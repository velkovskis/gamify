import { randomUUID } from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { evaluateWeeks, type Entity, type GameState } from '../core';
import { loadState, replaceAll, saveChanges } from './db';

type Changes = Partial<GameState>;

/** What a save wrote, and the state it was applied to (after any week evaluation), e.g. for Level-up messages. */
export interface Saved {
  before: GameState;
  changes: Changes;
}

interface Game {
  state: GameState;
  /**
   * Evaluates any week that just ended, then saves `update` and deletes the `removed` records, all in one transaction,
   * then updates in-memory state. Saves run one at a time. Pass `update` as a function of the latest state whenever
   * it depends on Stat XP or other records, so a stale screen (e.g. an Alert callback) can't overwrite newer XP.
   * Errors thrown by `update` (e.g. the core's RangeError) reject the save and nothing is written.
   */
  save(update: Changes | ((state: GameState) => Changes), removed?: Changes): Promise<Saved>;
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

function withChanges<T extends Changes>(state: T, changes: Changes, removed: Changes = {}): T {
  const next = { ...state };
  for (const key of Object.keys(changes) as (keyof GameState)[]) {
    next[key] = upsertById<Entity>(next[key] ?? [], changes[key]!) as never;
  }
  for (const key of Object.keys(removed) as (keyof GameState)[]) {
    const gone = new Set(removed[key]!.map((r) => r.id));
    next[key] = (next[key] as Entity[]).filter((r) => !gone.has(r.id)) as never;
  }
  return next;
}

/** Loads the whole GameState from SQLite once; screens read it and write through `save`. Must sit inside SQLiteProvider. */
export function GameProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [state, setState] = useState<GameState | null>(null);
  // The state the next save builds on: newer than `state` while a render is pending.
  const latest = useRef<GameState | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    loadState(db).then((loaded) => {
      latest.current = loaded;
      setState(loaded);
    });
  }, [db]);

  const enqueue = useCallback(<T,>(job: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(job);
    queue.current = run.catch(() => {});
    return run;
  }, []);

  const save = useCallback(
    (update: Changes | ((state: GameState) => Changes), removed: Changes = {}) =>
      enqueue(async () => {
        // Weeks that ended are charged first, so the change lands on top of the charge and can't rewrite last week.
        const due = evaluateWeeks(latest.current!, { now: Date.now(), newId: randomUUID });
        const before = withChanges(latest.current!, due);
        const changes = typeof update === 'function' ? update(before) : update;
        await saveChanges(db, withChanges<Changes>(due, changes), removed);
        latest.current = withChanges(before, changes, removed);
        setState(latest.current);
        return { before, changes };
      }),
    [db, enqueue],
  );

  const replace = useCallback(
    (next: GameState) =>
      enqueue(async () => {
        await replaceAll(db, next);
        latest.current = next;
        setState(next);
      }),
    [db, enqueue],
  );

  // Weeks are evaluated lazily, no background job: on app open, on return to the foreground, after any state change
  // (so a week ending while the app stays open is caught too), and before every save.
  useEffect(() => {
    if (!state) return;
    const catchUp = () => {
      if (evaluateWeeks(latest.current!, { now: Date.now(), newId: randomUUID }).weeks.length) save({});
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
