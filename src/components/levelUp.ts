import { Alert } from 'react-native';

import { levelChanges, type Stat } from '../core';

/** The Level-up moment: call after saving an Activity with the Stats before it and the Stats it changed. */
export function celebrateLevelUps(before: Stat[], changed: Stat[]) {
  const ups = levelChanges(before, changed).filter((c) => c.to > c.from);
  if (!ups.length) return;
  const lines = ups.map(
    (c) => `${c.statId ? before.find((s) => s.id === c.statId)!.name : 'Overall'}: Level ${c.to}`,
  );
  // shortcut: a plain Alert is the moment; upgrade to an animated screen when #6 adds the XP-earned screen.
  Alert.alert('Level up!', lines.join('\n'));
}
