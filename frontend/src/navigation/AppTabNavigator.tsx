import { Tabs } from 'expo-router';
import { History, Home, UserRound } from 'lucide-react-native';
import React from 'react';
import { Platform } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export function AppTabNavigator() {
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.tabBarBackground,
          borderTopColor: theme.tabBarBorder,
          borderTopWidth: 1,
          height: Platform.select({ android: 68, ios: 84, default: 64 }),
          paddingTop: 6,
          paddingBottom: Platform.select({ android: 10, ios: 24, default: 8 }),
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '700',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarAccessibilityLabel: 'Home Dashboard Tab',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} strokeWidth={2.2} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarAccessibilityLabel: 'Activity History Tab',
          tabBarIcon: ({ color, size }) => (
            <History size={size} color={color} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarAccessibilityLabel: 'User Profile and Settings Tab',
          tabBarIcon: ({ color, size }) => (
            <UserRound size={size} color={color} strokeWidth={2.2} />
          ),
        }}
      />
    </Tabs>
  );
}
