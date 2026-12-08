import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { Stamp } from '../components/Stamps';
import { inkOf, onInkOf, themed, type, useColors } from '../components/theme';
import { statName } from '../core';
import { useGame } from '../storage/GameStore';

const STAMP = 232;

/** Shown right after saving an Activity: the XP it earned lands as one large stamp, then per Stat, with its Goal bonus toward the overall Level. */
export default function XpEarnedScreen() {
  const c = useColors();
  const styles = useStyles();
  const { activityId } = useLocalSearchParams<{ activityId: string }>();
  const { state } = useGame();
  const activity = state.activities.find((a) => a.id === activityId);
  const owner =
    state.habits.find((h) => h.id === activity?.habitId) ?? state.goals.find((g) => g.id === activity?.goalId);
  const goalBonusXp = activity?.goalBonusXp ?? 0;
  const xp = Object.entries(activity?.xp ?? {});
  const total = xp.reduce((sum, [, earned]) => sum + earned, 0) + goalBonusXp;
  // The big stamp prints in the ink of the Stat that earned most.
  const topStat = xp.reduce<string | null>((top, [id, earned]) => (top === null || earned > activity!.xp[top] ? id : top), null);
  const ink = inkOf(c, topStat);

  // The stamp comes down onto the page (`land`: 0 raised, 1 landed), then the press pushes a ring of ink outward
  // (`press`: 0 to 1). With animations off it is simply there.
  const land = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return land.setValue(1);
      Animated.sequence([
        // The delay lets the screen finish sliding in, so the landing is seen.
        Animated.timing(land, { toValue: 1, delay: 150, duration: 240, easing: Easing.out(Easing.exp), useNativeDriver: true }),
        Animated.timing(press, { toValue: 1, duration: 300, easing: Easing.out(Easing.exp), useNativeDriver: true }),
      ]).start();
    });
  }, [land, press]);
  const landing = { transform: [{ scale: land.interpolate({ inputRange: [0, 1], outputRange: [1.5, 1] }) }] };
  const pressed = {
    borderColor: ink,
    opacity: press.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 0.5, 0] }),
    transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }],
  };

  return (
    <Screen contentContainerStyle={styles.screen}>
      <Stack.Screen options={{ headerShown: true, title: 'XP earned' }} />
      <View style={styles.stamp}>
        <Animated.View style={[styles.press, pressed]} />
        <Animated.View style={landing} accessible accessibilityLabel={`+${total} XP`}>
          <Stamp kind="done" size={STAMP} ink={ink}>
            <Text style={[styles.total, { color: onInkOf(c, ink) }]} numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false}>
              +{total}
            </Text>
            <Text style={[styles.unit, { color: onInkOf(c, ink) }]} allowFontScaling={false}>
              XP
            </Text>
          </Stamp>
        </Animated.View>
      </View>
      {owner && <Text style={styles.owner}>{owner.name}</Text>}
      <View style={styles.rows}>
        {xp.map(([statId, earned]) => (
          <View key={statId} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: inkOf(c, statId) }]} />
            <Text style={styles.stat}>{statName(state.stats, statId)}</Text>
            <Text style={styles.earned}>+{earned} XP</Text>
          </View>
        ))}
        {goalBonusXp > 0 && (
          <View style={styles.row}>
            <View style={[styles.dot, { backgroundColor: c.overall }]} />
            <Text style={styles.stat}>Goal bonus (overall Level)</Text>
            <Text style={styles.earned}>+{goalBonusXp} XP</Text>
          </View>
        )}
      </View>
      <Button title="Nice" onPress={() => router.back()} />
    </Screen>
  );
}

const useStyles = themed((c) =>
  StyleSheet.create({
    screen: { flexGrow: 1, justifyContent: 'center', padding: 32, gap: 24 },
    stamp: { alignSelf: 'center', width: STAMP, height: STAMP },
    press: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: STAMP / 2, borderWidth: 6 },
    total: { ...type.display, fontSize: 88, lineHeight: 96, width: 184, textAlign: 'center' },
    unit: { ...type.title, ...type.numeral },
    owner: { ...type.title, textAlign: 'center', color: c.onSurface },
    rows: { gap: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    // Which ink the XP went to.
    dot: { width: 12, height: 12, borderRadius: 6 },
    stat: { ...type.body, flex: 1, color: c.onSurface },
    earned: { ...type.body, ...type.numeral, color: c.onSurface },
  }),
);
