import { levelOf, overallXp, type XpSources } from './levels';
import { STAT_IDS } from './stats';
import type { Millis, Reward } from './types';

const STATS: readonly string[] = Object.values(STAT_IDS);

/** Built-in names under the Reward editor's name field; a tap fills the name, which stays editable. Change freely. */
export const REWARD_SUGGESTIONS: readonly string[] = [
  'Dinner out',
  'New running shoes',
  'A new book',
  'Movie night',
  'Massage',
  'Concert tickets',
  'A day off',
  'New headphones',
  'Weekend trip',
  'Favourite dessert',
];

/** Locked: its Level not reached yet. Unlocked: reached, waiting for Done. Taken: final. */
export type RewardStatus = 'locked' | 'unlocked' | 'taken';

export function rewardStatus(reward: Reward): RewardStatus {
  return reward.takenAt !== null ? 'taken' : reward.unlockedAt !== null ? 'unlocked' : 'locked';
}

/** Why the Reward can't be saved, as messages for the editor; empty when it's valid. `rewards` are the stored ones. */
export function validateReward(reward: Reward, rewards: Reward[]): string[] {
  const stored = rewards.find((r) => r.id === reward.id);
  // What's been earned isn't rewritten.
  if (stored && rewardStatus(stored) !== 'locked') return ['Only a Locked Reward can be edited'];
  const errors: string[] = [];
  if (!reward.name.trim()) errors.push('Give the Reward a name');
  if (reward.statId !== null && !STATS.includes(reward.statId)) errors.push('Pick one of the five Stats or Overall');
  // Level 1 is where everyone starts.
  if (!(Number.isInteger(reward.level) && reward.level >= 2)) errors.push('Level must be a whole number of 2 or more');
  return errors;
}

/**
 * The Locked Rewards whose Level is reached, now Unlocked. Run after every change that can raise a Level (an Activity,
 * a finished Goal, a new Reward). Unlocked-at is set once and never cleared, so losing and regaining a Level can't unlock twice.
 */
export function unlockRewards(rewards: Reward[], sources: XpSources, now: Millis): Reward[] {
  const overall = overallXp(sources);
  return rewards
    .filter((r) => {
      const xp = r.statId === null ? overall : (sources.stats.find((s) => s.id === r.statId)?.xp ?? 0);
      return r.unlockedAt === null && levelOf(xp).level >= r.level;
    })
    .map((r) => ({ ...r, unlockedAt: now, updatedAt: now }));
}

/** Done on an Unlocked Reward ("Took your reward?"): it becomes Taken, which is final. Throws a RangeError otherwise. */
export function takeReward(reward: Reward, now: Millis): Reward {
  if (rewardStatus(reward) !== 'unlocked') throw new RangeError('Only an Unlocked Reward can be taken.');
  return { ...reward, takenAt: now, updatedAt: now };
}
