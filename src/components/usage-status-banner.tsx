import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { AppConfig } from '@/config/app.config';
import { useBilling } from '@/core/billing/billing-context';
import { useI18n } from '@/core/i18n/i18n-context';
import { useUsage } from '@/core/usage/usage-context';

export function UsageStatusBanner() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const { t } = useI18n();
  const { isPro } = useBilling();
  const { remainingFreeUses } = useUsage();

  const accent = isDark ? AppConfig.brand.primaryDark : AppConfig.brand.primary;
  const bg = isDark ? AppConfig.brand.primarySoftDark : AppConfig.brand.primarySoftLight;
  const textColor = isDark ? '#F8FAFC' : '#0F172A';

  if (isPro) {
    return (
      <View style={[styles.banner, { backgroundColor: bg, borderColor: AppConfig.brand.success }]}>
        <View style={styles.leftRow}>
          <Ionicons name="shield-checkmark" size={18} color={AppConfig.brand.success} />
          <Text style={[styles.statusText, { color: textColor }]}>{t('common.unlimitedPro')}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: AppConfig.brand.success }]}>
          <Text style={styles.badgeText}>{t('common.proBadge')}</Text>
        </View>
      </View>
    );
  }

  const labelKey =
    AppConfig.usageLimit.mode === 'daily'
      ? 'common.freeUsesRemaining'
      : 'common.totalFreeUsesRemaining';

  return (
    <Pressable
      onPress={() => router.push('/paywall')}
      style={({ pressed }) => [
        styles.banner,
        {
          backgroundColor: bg,
          borderColor: remainingFreeUses === 0 ? AppConfig.brand.warning : accent,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <View style={styles.leftRow}>
        <Ionicons
          name={remainingFreeUses === 0 ? 'lock-closed' : 'flash'}
          size={18}
          color={remainingFreeUses === 0 ? AppConfig.brand.warning : accent}
        />
        <Text style={[styles.statusText, { color: textColor }]}>
          {t(labelKey, { count: remainingFreeUses })}
        </Text>
      </View>
      <View style={[styles.badge, { backgroundColor: accent }]}>
        <Text style={styles.badgeText}>{t('common.proBadge')}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginLeft: 8,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
