import type { GameState } from './types';

/** The one Level curve, shared by Stat and overall Levels: Level 1→2 costs 100 XP, each next Level 50 more. */
function xpToLevelUp(level: number): number {
  return 100 + 50 * (level - 1);
}

export interface LevelProgress {
  level: number;
  /** XP earned inside the current Level. */
  xpIntoLevel: number;
  /** XP the current Level spans; reaching it means the next Level. */
  xpForLevel: number;
}

export function levelOf(xp: number): LevelProgress {
  let level = 1;
  let left = xp;
  while (left >= xpToLevelUp(level)) left -= xpToLevelUp(level++);
  return { level, xpIntoLevel: left, xpForLevel: xpToLevelUp(level) };
}

/** What the Levels are computed from. */
export type XpSources = Pick<GameState, 'stats' | 'activities' | 'goals'>;

/** Goal bonus XP: every Activity's Goal bonus plus every Goal's completion bonus (removed Goals included). Misses never touch it. */
export function goalBonusXp({ activities, goals }: Pick<GameState, 'activities' | 'goals'>): number {
  return activities.reduce((sum, a) => sum + a.goalBonusXp, 0) + goals.reduce((sum, g) => sum + g.completionBonusXp, 0);
}

/** Overall XP = all Stat XP + all Goal bonus XP. */
export function overallXp(sources: XpSources): number {
  return sources.stats.reduce((sum, s) => sum + s.xp, 0) + goalBonusXp(sources);
}

/** A Level that went up or down. `statId` null means the overall Level. */
export interface LevelChange {
  statId: string | null;
  from: number;
  to: number;
}

/** Level changes from `before` to `after`: each Stat that changed Level (in `after` order), then the overall Level. */
export function levelChanges(before: XpSources, after: XpSources): LevelChange[] {
  const pairs: [string | null, number, number][] = [
    ...after.stats.map((s): [string, number, number] => [s.id, before.stats.find((b) => b.id === s.id)?.xp ?? 0, s.xp]),
    [null, overallXp(before), overallXp(after)],
  ];
  return pairs
    .map(([statId, a, b]) => ({ statId, from: levelOf(a).level, to: levelOf(b).level }))
    .filter((c) => c.from !== c.to);
}
