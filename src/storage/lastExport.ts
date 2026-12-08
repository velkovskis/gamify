import Storage from 'expo-sqlite/kv-store';

/** When the data was last exported. Kept on the phone only, like the running timer; not part of the backup. */
const KEY = 'lastExportAt';

export function loadLastExport(): number | null {
  const value = Storage.getItemSync(KEY);
  return value ? Number(value) : null;
}

export function saveLastExport(at: number): void {
  Storage.setItemSync(KEY, String(at));
}
