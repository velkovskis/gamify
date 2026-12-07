import Storage from 'expo-sqlite/kv-store';

/** The one running timer. Only the start time is kept, so it survives the app being killed or the phone locked. */
export interface RunningTimer {
  habitId: string;
  startedAt: number;
}

const KEY = 'runningTimer';

export function loadTimer(): RunningTimer | null {
  const value = Storage.getItemSync(KEY);
  return value ? (JSON.parse(value) as RunningTimer) : null;
}

export function saveTimer(timer: RunningTimer | null): void {
  if (timer) Storage.setItemSync(KEY, JSON.stringify(timer));
  else Storage.removeItemSync(KEY);
}
