import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

export interface TabDef { name: string; title: string; icon: keyof typeof Ionicons.glyphMap }

export function AppTabs({ tabs }: { tabs: TabDef[] }) {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.brand, tabBarInactiveTintColor: colors.muted, tabBarHideOnKeyboard: true }}>
      {tabs.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color, size }) => <Ionicons name={t.icon} color={color} size={size} /> }} />
      ))}
    </Tabs>
  );
}
