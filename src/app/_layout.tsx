import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { Suspense } from 'react';
import { Text } from 'react-native';

import { DB_NAME, migrate } from '../storage/db';
import { GameProvider } from '../storage/GameStore';

export default function RootLayout() {
  return (
    <Suspense fallback={<Text>Loading…</Text>}>
      <SQLiteProvider databaseName={DB_NAME} onInit={migrate} useSuspense>
        <GameProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </GameProvider>
      </SQLiteProvider>
    </Suspense>
  );
}
