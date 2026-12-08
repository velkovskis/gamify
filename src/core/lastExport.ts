import type { Millis } from './types';
import { dayStart } from './week';

/** Settings text for when the data was last exported, counted in local days. */
export function lastExportLabel(lastExportAt: Millis | null, now: Millis): string {
  if (lastExportAt === null) return 'Never exported';
  const days = Math.round((dayStart(now) - dayStart(lastExportAt)) / 86_400_000);
  return days <= 0 ? 'Last export: today' : `Last export: ${days} day${days === 1 ? '' : 's'} ago`;
}
