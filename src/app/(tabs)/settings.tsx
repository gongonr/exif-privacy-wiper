import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppConfig } from '@/config/app.config';
import { MaxContentWidth } from '@/constants/theme';
import { useBilling } from '@/core/billing/billing-context';
import { useI18n } from '@/core/i18n/i18n-context';
import { LanguageLabels, SupportedLanguage } from '@/core/i18n/translations';
import { useUsage } from '@/core/usage/usage-context';

export default function SettingsScreen() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const { language, setLanguage, t } = useI18n();
  const { isPro, isMockMode, isProcessing, restorePurchases, revokeMockPro } = useBilling();
  const { resetUsageCounter, resetOnboarding } = useUsage();
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const cardBg = isDark ? '#18181B' : '#FFFFFF';
  const borderColor = isDark ? '#27272A' : '#E2E8F0';
  const textPrimary = isDark ? '#F8FAFC' : '#0F172A';
  const textSecondary = isDark ? '#94A3B8' : '#64748B';
  const accent = isDark ? AppConfig.brand.primaryDark : AppConfig.brand.primary;

  const handleRestore = async () => {
    const res = await restorePurchases();
    if (res.restored) {
      setFeedbackMessage(t('paywall.restoredSuccess'));
    } else {
      setFeedbackMessage(res.error ?? t('paywall.restoredEmpty'));
    }
  };

  const languages: SupportedLanguage[] = ['ja', 'en', 'es'];

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.centeredColumn}>
          <Text style={[styles.screenTitle, { color: textPrimary }]}>{t('settings.title')}</Text>

          {feedbackMessage && (
            <View style={[styles.feedbackBanner, { borderColor: accent, backgroundColor: cardBg }]}>
              <Text style={[styles.feedbackText, { color: textPrimary }]}>{feedbackMessage}</Text>
            </View>
          )}

          {/* Plan Section */}
          <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
            <Text style={[styles.sectionHeader, { color: textSecondary }]}>
              {t('settings.planSection')}
            </Text>
            <View style={styles.planRow}>
              <View style={styles.planInfo}>
                <Ionicons
                  name={isPro ? 'checkmark-circle' : 'sparkles-outline'}
                  size={20}
                  color={isPro ? AppConfig.brand.success : accent}
                />
                <Text style={[styles.planTitle, { color: textPrimary }]}>
                  {isPro ? t('settings.currentPlanPro') : t('settings.currentPlanFree')}
                </Text>
              </View>
              {!isPro && (
                <Pressable
                  onPress={() => router.push('/paywall')}
                  style={[styles.upgradeBtn, { backgroundColor: accent }]}>
                  <Text style={styles.upgradeBtnText}>{t('settings.upgradeNow')}</Text>
                </Pressable>
              )}
            </View>

            <Pressable
              disabled={isProcessing}
              onPress={handleRestore}
              style={[styles.rowButton, { borderTopColor: borderColor }]}>
              <Text style={[styles.rowButtonText, { color: accent }]}>
                {t('settings.restorePurchases')}
              </Text>
              <Ionicons name="refresh" size={16} color={accent} />
            </Pressable>
          </View>

          {/* Language Switcher */}
          <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
            <Text style={[styles.sectionHeader, { color: textSecondary }]}>
              {t('settings.languageSection')}
            </Text>
            <View style={styles.langRow}>
              {languages.map((lang) => {
                const active = language === lang;
                return (
                  <Pressable
                    key={lang}
                    onPress={() => setLanguage(lang)}
                    style={[
                      styles.langChip,
                      {
                        borderColor: active ? accent : borderColor,
                        backgroundColor: active
                          ? isDark
                            ? AppConfig.brand.primarySoftDark
                            : AppConfig.brand.primarySoftLight
                          : 'transparent',
                      },
                    ]}>
                    <Text
                      style={{
                        color: active ? textPrimary : textSecondary,
                        fontWeight: active ? '700' : '500',
                        fontSize: 13,
                      }}>
                      {LanguageLabels[lang]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Privacy & Legal */}
          <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
            <Text style={[styles.sectionHeader, { color: textSecondary }]}>
              {t('settings.privacySection')}
            </Text>
            <View style={styles.zeroDataBox}>
              <Ionicons name="shield-checkmark-outline" size={20} color={AppConfig.brand.success} />
              <View style={styles.zeroDataTextWrap}>
                <Text style={[styles.zeroDataTitle, { color: textPrimary }]}>
                  {t('settings.zeroDataTitle')}
                </Text>
                <Text style={[styles.zeroDataBody, { color: textSecondary }]}>
                  {t('settings.zeroDataBody')}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => WebBrowser.openBrowserAsync(AppConfig.legal.termsOfUseUrl)}
              style={[styles.rowButton, { borderTopColor: borderColor }]}>
              <Text style={[styles.rowButtonText, { color: textPrimary }]}>
                {t('paywall.terms')}
              </Text>
              <Ionicons name="open-outline" size={16} color={textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => WebBrowser.openBrowserAsync(AppConfig.legal.privacyPolicyUrl)}
              style={[styles.rowButton, { borderTopColor: borderColor }]}>
              <Text style={[styles.rowButtonText, { color: textPrimary }]}>
                {t('paywall.privacy')}
              </Text>
              <Ionicons name="open-outline" size={16} color={textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => Linking.openURL(`mailto:${AppConfig.legal.supportEmail}`)}
              style={[styles.rowButton, { borderTopColor: borderColor }]}>
              <Text style={[styles.rowButtonText, { color: textPrimary }]}>
                {t('settings.contactSupport')}
              </Text>
              <Ionicons name="mail-outline" size={16} color={textSecondary} />
            </Pressable>
          </View>

          {/* Dev / Mock Controls */}
          {isMockMode && (
            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
              <Text style={[styles.sectionHeader, { color: AppConfig.brand.warning }]}>
                {t('settings.devSection')}
              </Text>
              <Pressable
                onPress={async () => {
                  await resetUsageCounter();
                  setFeedbackMessage(t('settings.devUsageResetDone'));
                }}
                style={[styles.rowButton, { borderTopColor: borderColor }]}>
                <Text style={[styles.rowButtonText, { color: textPrimary }]}>
                  {t('settings.devResetUsage')}
                </Text>
                <Ionicons name="reload-outline" size={16} color={textSecondary} />
              </Pressable>

              <Pressable
                onPress={async () => {
                  await resetOnboarding();
                  router.replace('/onboarding');
                }}
                style={[styles.rowButton, { borderTopColor: borderColor }]}>
                <Text style={[styles.rowButtonText, { color: textPrimary }]}>
                  {t('settings.devResetOnboarding')}
                </Text>
                <Ionicons name="sparkles-outline" size={16} color={textSecondary} />
              </Pressable>

              {isPro && (
                <Pressable
                  onPress={async () => {
                    await revokeMockPro();
                    setFeedbackMessage(t('settings.devProRevokedDone'));
                  }}
                  style={[styles.rowButton, { borderTopColor: borderColor }]}>
                  <Text style={[styles.rowButtonText, { color: AppConfig.brand.warning }]}>
                    {t('settings.devRevokePro')}
                  </Text>
                  <Ionicons name="close-circle-outline" size={16} color={AppConfig.brand.warning} />
                </Pressable>
              )}
            </View>
          )}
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
  screenTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  feedbackBanner: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  planInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  planTitle: {
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  upgradeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  upgradeBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  langRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  langChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  zeroDataBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  zeroDataTextWrap: {
    flex: 1,
    gap: 2,
  },
  zeroDataTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  zeroDataBody: {
    fontSize: 12,
    lineHeight: 18,
  },
  rowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  rowButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
