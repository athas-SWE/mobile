import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLocale } from '@/state/PrayerContext';
import { colors } from '@/theme';

function tabColor(color: unknown): string {
  return typeof color === 'string' ? color : colors.green;
}

export default function TabLayout() {
  const { text } = useLocale();
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, Platform.OS === 'ios' ? 6 : 10);

  return (
    <Tabs
      safeAreaInsets={{ top: 0, bottom: 0, left: insets.left, right: insets.right }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: '#8C867C',
        tabBarAllowFontScaling: false,
        tabBarStyle: {
          backgroundColor: '#FBF9F5',
          borderTopColor: colors.line,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 50 + bottom,
          paddingTop: 4,
          paddingBottom: bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
        tabBarItemStyle: {
          paddingTop: 2,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 1,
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
