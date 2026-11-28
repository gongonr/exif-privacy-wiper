import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, useColorScheme } from 'react-native';

import { AppConfig } from '@/config/app.config';
import { useI18n } from '@/core/i18n/i18n-context';

export default function TabsLayout() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const { t } = useI18n();

  const accent = isDark ? AppConfig.brand.primaryDark : AppConfig.brand.primary;
  const inactive = isDark ? '#71717A' : '#64748B';
  const barBg = isDark ? '#09090B' : '#FFFFFF';
  const borderColor = isDark ? '#27272A' : '#E2E8F0';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: inactive,
        tabBarStyle: {
          backgroundColor: barBg,
          borderTopColor: borderColor,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'web' ? 8 : 6,
          height: Platform.OS === 'web' ? 62 : undefined,
        },
        sceneStyle: {
          backgroundColor: isDark ? '#000000' : '#F1F5F9',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.tool'),
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'construct' : 'construct-outline'}
              size={22}
              color={typeof color === 'string' ? color : inactive}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tabs.settings'),
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'settings' : 'settings-outline'}
              size={22}
              color={typeof color === 'string' ? color : inactive}
            />
          ),
        }}
      />
    </Tabs>
  );
}
