import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { PlatformPressable } from 'expo-router/react-navigation';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { TabIcon } from '../../components/TabIcon';
import { type, useColors } from '../../components/theme';

/** Material navigation bar: 80dp, three destinations, the active one on a pill. */
export default function TabsLayout() {
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerTitleAlign: 'left',
        headerShadowVisible: false,
        headerTitleStyle: type.headline,
        tabBarStyle: { height: 80 + bottom, backgroundColor: c.surfaceVariant, borderTopWidth: 0, elevation: 0 },
        tabBarItemStyle: { paddingTop: 12 },
        tabBarIconStyle: { width: 64, height: 32 },
        tabBarLabelStyle: { ...type.label, fontSize: 12, lineHeight: 16, marginTop: 4 },
        tabBarActiveTintColor: c.onSurface,
        tabBarInactiveTintColor: c.onSurfaceVariant,
        // The default press draws a dark unbounded ripple over the bar on Android; the pill moving is the feedback.
        tabBarButton: (props) => <PlatformPressable {...props} pressColor="transparent" />,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Habits', tabBarIcon: (p) => <TabIcon name="habits" {...p} /> }} />
      <Tabs.Screen name="goals" options={{ title: 'Goals', tabBarIcon: (p) => <TabIcon name="goals" {...p} /> }} />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: (p) => <TabIcon name="profile" {...p} />,
          headerRight: () => (
            <View style={{ paddingRight: 4 }}>
              <Button title="Settings" variant="text" onPress={() => router.push('/settings')} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
