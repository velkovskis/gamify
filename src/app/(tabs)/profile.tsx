import { router } from 'expo-router';
import { Button, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useGame } from '../../storage/GameStore';

export default function ProfileScreen() {
  const { state } = useGame();
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      {state.stats.map((stat) => (
        <View key={stat.id} style={styles.row}>
          <Text style={styles.name}>{stat.name}</Text>
          <Text>{stat.xp} XP</Text>
        </View>
      ))}
      <Button title="Add or rename Stats" onPress={() => router.push('/stats')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { fontSize: 16, fontWeight: '600' },
});
