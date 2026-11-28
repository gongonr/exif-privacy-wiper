import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UsageStatusBanner } from '@/components/usage-status-banner';
import { MaxContentWidth } from '@/constants/theme';
import { useI18n } from '@/core/i18n/i18n-context';
import { ToolWorkspace } from '@/features/tool/tool-workspace';

export default function ToolScreen() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const { t } = useI18n();

  const textPrimary = isDark ? '#F8FAFC' : '#0F172A';
  const textSecondary = isDark ? '#94A3B8' : '#475569';

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.centeredColumn}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: textPrimary }]}>{t('tool.headerTitle')}</Text>
            <Text style={[styles.subtitle, { color: textSecondary }]}>
              {t('tool.headerSubtitle')}
            </Text>
          </View>

          <UsageStatusBanner />

          <ToolWorkspace />

          <View style={styles.privacyFooter}>
            <Ionicons name="lock-closed-outline" size={14} color={textSecondary} />
            <Text style={[styles.privacyText, { color: textSecondary }]}>
              {t('common.privacyPromise')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 36,
    alignItems: 'center',
  },
  centeredColumn: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 16,
  },
  header: {
    gap: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  privacyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  privacyText: {
    fontSize: 12,
    textAlign: 'center',
    flexShrink: 1,
  },
});
