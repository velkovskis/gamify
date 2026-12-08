import type { Millis, Stat, XpByStat } from './types';

/** Fixed UUIDs so Templates can point at starter Stats even after the user renames them. */
export const STAT_IDS = {
  fitness: '00000000-0000-4000-8000-000000000001',
  knowledge: '00000000-0000-4000-8000-000000000002',
  creativity: '00000000-0000-4000-8000-000000000003',
  wellbeing: '00000000-0000-4000-8000-000000000004',
  social: '00000000-0000-4000-8000-000000000005',
} as const;

export function starterStats(now: Millis): Stat[] {
  return [
    { id: STAT_IDS.fitness, name: 'Fitness' },
    { id: STAT_IDS.knowledge, name: 'Knowledge' },
    { id: STAT_IDS.creativity, name: 'Creativity' },
    { id: STAT_IDS.wellbeing, name: 'Wellbeing' },
    { id: STAT_IDS.social, name: 'Social' },
  ].map((s) => ({ ...s, xp: 0, updatedAt: now }));
}

/** Adds (or, with negative values, removes) XP. Stat XP never drops below 0. Returns only the changed Stats. */
export function applyXp(stats: Stat[], xp: XpByStat, now: Millis): Stat[] {
  return stats
    .filter((s) => s.id in xp)
    .map((s) => ({ ...s, xp: Math.max(0, s.xp + xp[s.id]), updatedAt: now }));
}

/** A user-added Stat, starting at 0 XP. */
export function newStat(name: string, { id, now }: { id: string; now: Millis }): Stat {
  return { id, name: name.trim(), xp: 0, updatedAt: now };
}

/** The same XP taken away instead of added. */
export function negateXp(xp: XpByStat): XpByStat {
  return Object.fromEntries(Object.entries(xp).map(([id, n]) => [id, -n]));
}

/** A Stat's name for display; `null` is the overall Level. */
export function statName(stats: Stat[], id: string | null): string {
  return id === null ? 'Overall' : (stats.find((s) => s.id === id)?.name ?? 'Unknown Stat');
}
