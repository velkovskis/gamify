import Storage from 'expo-sqlite/kv-store';

/**
 * The one running timer, for a Habit or a standalone Goal (never both). Only the start time is kept, so it survives
 * the app being killed or the phone locked. Timers saved before Goals have a `habitId` and still load.
 */
export type RunningTimer = { startedAt: number } & (
  | { habitId: string; goalId?: undefined }
  | { goalId: string; habitId?: undefined }
);

const KEY = 'runningTimer';

export function loadTimer(): RunningTimer | null {
  const value = Storage.getItemSync(KEY);
  return value ? (JSON.parse(value) as RunningTimer) : null;
}

export function saveTimer(timer: RunningTimer | null): void {
  if (timer) Storage.setItemSync(KEY, JSON.stringify(timer));
  else Storage.removeItemSync(KEY);
}
