import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { useGame } from './GameStore';

/**
 * The one running timer, for a Habit or a standalone Goal (never both). Only the start time is kept, so it survives
 * the app being killed or the phone locked. Timers saved before Goals have a `habitId` and still load.
 */
export type RunningTimer = { startedAt: number } & (
  | { habitId: string; goalId?: undefined }
  | { goalId: string; habitId?: undefined }
);

const KEY = 'runningTimer';

// Shared by the Habits and Goals tabs, so starting a timer on one blocks Start on the other.
let current: RunningTimer | null | undefined;
const listeners = new Set<() => void>();

function snapshot(): RunningTimer | null {
  if (current === undefined) {
    const value = Storage.getItemSync(KEY);
    current = value ? (JSON.parse(value) as RunningTimer) : null;
  }
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setTimer(timer: RunningTimer | null): void {
  if (timer) Storage.setItemSync(KEY, JSON.stringify(timer));
  else Storage.removeItemSync(KEY);
  current = timer;
  listeners.forEach((l) => l());
}

/** The running timer (null when none) and its setter, which also stores it. */
export function useTimer(): [RunningTimer | null, (timer: RunningTimer | null) => void] {
  const { state } = useGame();
  const stored = useSyncExternalStore(subscribe, snapshot);
  // A timer left on a since-archived Habit or a finished/removed/since-linked Goal must not block every Start.
  const live =
    stored &&
    (state.habits.some((h) => h.id === stored.habitId && !h.archived) ||
      state.goals.some((g) => g.id === stored.goalId && !g.removed && g.finishedAt === null && g.habitId === null));
  return [live ? stored : null, setTimer];
}
