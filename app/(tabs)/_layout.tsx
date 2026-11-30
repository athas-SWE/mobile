import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { useLocale } from '@/state/PrayerContext';
import { colors } from '@/theme';

function tabColor(color: unknown): string {
  return typeof color === 'string' ? color : colors.green;
}

export default function TabLayout() {
  const { text } = useLocale();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: '#8C867C',
        tabBarStyle: {
          backgroundColor: '#FBF9F5',
          borderTopColor: colors.line,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: text.home,
          tabBarIcon: ({ color, size }) => <Ionicons name="home" color={tabColor(color)} size={size} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: text.calendar,
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar" color={tabColor(color)} size={size} />,
        }}
      />
      <Tabs.Screen
        name="mosques"
        options={{
          title: text.mosques,
          tabBarIcon: ({ color, size }) => <Ionicons name="location" color={tabColor(color)} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: text.settings,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings-sharp" color={tabColor(color)} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
