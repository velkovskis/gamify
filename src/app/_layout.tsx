import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { useColorScheme, View } from 'react-native';

import { ReminderScheduler } from '../components/ReminderScheduler';
import { type, useColors } from '../components/theme';
import { DB_NAME, migrate } from '../storage/db';
import { GameProvider } from '../storage/GameStore';

export default function RootLayout() {
  const c = useColors();
  // Headers and screens take the ground colour, so the top bar sits flat on the page.
  const theme = {
    dark: useColorScheme() === 'dark',
    colors: { primary: c.primary, background: c.background, card: c.background, text: c.onSurface, border: c.background, notification: c.error },
    fonts: DefaultTheme.fonts,
  };
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="auto" />
      <Suspense fallback={<View style={{ flex: 1, backgroundColor: c.background }} />}>
        <SQLiteProvider databaseName={DB_NAME} onInit={migrate} useSuspense>
          <GameProvider>
            <ReminderScheduler />
            <Stack
              screenOptions={{
                headerShown: false,
                headerShadowVisible: false,
                headerTitleStyle: { fontSize: type.title.fontSize, fontWeight: type.title.fontWeight },
              }}
            />
          </GameProvider>
        </SQLiteProvider>
      </Suspense>
    </ThemeProvider>
  );
}
