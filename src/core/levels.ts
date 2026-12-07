import type { Stat } from './types';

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

/** Overall XP = the sum of all Stat XP. */
export function overallXp(stats: Stat[]): number {
  return stats.reduce((sum, s) => sum + s.xp, 0);
}

/** A Level that went up or down. `statId` null means the overall Level. */
export interface LevelChange {
  statId: string | null;
  from: number;
  to: number;
}

/** Level changes from `before` to `before` with `changed` Stats (e.g. applyXp's result) merged in; overall last. */
export function levelChanges(before: Stat[], changed: Stat[]): LevelChange[] {
  const after = before.map((s) => changed.find((c) => c.id === s.id) ?? s);
  const pairs: [string | null, number, number][] = [
    ...changed.map((c): [string, number, number] => [c.id, before.find((s) => s.id === c.id)?.xp ?? 0, c.xp]),
    [null, overallXp(before), overallXp(after)],
  ];
  return pairs
    .map(([statId, a, b]) => ({ statId, from: levelOf(a).level, to: levelOf(b).level }))
    .filter((c) => c.from !== c.to);
}
