import { randomUUID } from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { evaluateWeeks, unlockRewards, type Entity, type GameState, type Reward } from '../core';
import { deleteRecord, loadState, replaceAll, saveChanges } from './db';

type Changes = Partial<GameState>;

/** What a save wrote, the state it was applied to (after any week evaluation) and the state after, e.g. for Level-up messages. */
export interface Saved {
  before: GameState;
  changes: Changes;
  after: GameState;
  /** Rewards this save unlocked, for the "Reward unlocked!" moment. */
  unlocked: Reward[];
}

interface Game {
  state: GameState;
  /**
   * Evaluates any week that just ended, then saves `update`, all in one transaction,
   * then updates in-memory state. Saves run one at a time. Pass `update` as a function of the latest state whenever
   * it depends on Stat XP or other records, so a stale screen (e.g. an Alert callback) can't overwrite newer XP.
   * Errors thrown by `update` (e.g. the core's RangeError) reject the save and nothing is written.
   */
  save(update: Changes | ((state: GameState) => Changes)): Promise<Saved>;
  /** Import: replaces all stored data with `state` in one transaction. */
  replace(state: GameState): Promise<void>;
  /** Deletes one record for good (e.g. a Reward). */
  remove(table: keyof GameState, id: string): Promise<void>;
}

const GameContext = createContext<Game | null>(null);

function upsertById<T extends Entity>(list: T[], changed: T[]): T[] {
  const byId = new Map(changed.map((r) => [r.id, r]));
  const merged = list.map((r) => byId.get(r.id) ?? r);
  const known = new Set(list.map((r) => r.id));
  return [...merged, ...changed.filter((r) => !known.has(r.id))];
}

function withChanges<T extends Changes>(state: T, changes: Changes): T {
  const next = { ...state };
  for (const key of Object.keys(changes) as (keyof GameState)[]) {
    next[key] = upsertById<Entity>(next[key] ?? [], changes[key]!) as never;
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
    (update: Changes | ((state: GameState) => Changes)) =>
      enqueue(async () => {
        // Weeks that ended are charged first, so the change lands on top of the charge and can't rewrite last week.
        const now = Date.now();
        const due = evaluateWeeks(latest.current!, { now, newId: randomUUID });
        const before = withChanges(latest.current!, due);
        const requested = typeof update === 'function' ? update(before) : update;
        // Any save can raise a Level (an Activity, a finished Goal, a Reward for a Level already held): unlock Rewards.
        const applied = withChanges(before, requested);
        const unlocked = unlockRewards(applied.rewards, applied, now);
        const changes = unlocked.length ? withChanges<Changes>(requested, { rewards: unlocked }) : requested;
        await saveChanges(db, withChanges<Changes>(due, changes));
        latest.current = withChanges(before, changes);
        setState(latest.current);
        return { before, changes, after: latest.current, unlocked };
      }),
    [db, enqueue],
  );

  const replace = useCallback(
    (imported: GameState) =>
      enqueue(async () => {
        // Only a hand-edited backup can hold a reached Level with its Reward still Locked; unlock it like any save would.
        const next = withChanges(imported, { rewards: unlockRewards(imported.rewards, imported, Date.now()) });
        await replaceAll(db, next);
        latest.current = next;
        setState(next);
      }),
    [db, enqueue],
  );

  const remove = useCallback(
    (table: keyof GameState, id: string) =>
      enqueue(async () => {
        await deleteRecord(db, table, id);
        latest.current = { ...latest.current!, [table]: (latest.current![table] as Entity[]).filter((r) => r.id !== id) };
        setState(latest.current);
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
  return <GameContext.Provider value={{ state, save, replace, remove }}>{children}</GameContext.Provider>;
}

export function useGame(): Game {
  const game = useContext(GameContext);
  if (!game) throw new Error('useGame must be used inside GameProvider');
  return game;
}
