import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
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

export default function PaywallScreen() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const { t } = useI18n();
  const { plans, isMockMode, isProcessing, purchasePlan, restorePurchases } = useBilling();

  const [selectedPlanId, setSelectedPlanId] = useState<string>(plans[0]?.id ?? 'lifetime');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const bg = isDark ? '#09090B' : '#F8FAFC';
  const cardBg = isDark ? '#18181B' : '#FFFFFF';
  const borderColor = isDark ? '#27272A' : '#E2E8F0';
  const textPrimary = isDark ? '#F8FAFC' : '#0F172A';
  const textSecondary = isDark ? '#94A3B8' : '#64748B';
  const accent = isDark ? AppConfig.brand.primaryDark : AppConfig.brand.primary;

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) ?? plans[0];

  const handlePurchase = async () => {
    if (!selectedPlan) return;
    setStatusMessage(null);
    const res = await purchasePlan(selectedPlan.id);
    if (res.ok) {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      router.back();
    } else if (!res.cancelled && res.error) {
      setStatusMessage(res.error);
    }
  };

  const handleRestore = async () => {
    setStatusMessage(null);
    const res = await restorePurchases();
    if (res.restored) {
      setStatusMessage(t('paywall.restoredSuccess'));
      setTimeout(() => router.back(), 700);
    } else {
      setStatusMessage(res.error ?? t('paywall.restoredEmpty'));
    }
  };

  const benefits = [t('paywall.benefit1'), t('paywall.benefit2'), t('paywall.benefit3')];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.centeredColumn}>
          <View style={styles.topBar}>
            {isMockMode ? (
              <View style={styles.mockPill}>
                <Text style={styles.mockPillText}>{t('paywall.mockNotice')}</Text>
              </View>
            ) : (
              <View />
            )}
            <Pressable onPress={() => router.back()} style={styles.closeBtn} hitSlop={12}>
              <Ionicons name="close-circle" size={28} color={textSecondary} />
            </Pressable>
          </View>

          <View style={styles.hero}>
            <View style={[styles.iconCircle, { backgroundColor: accent }]}>
              <Ionicons name="diamond" size={28} color="#FFFFFF" />
            </View>
            <Text style={[styles.title, { color: textPrimary }]}>{t('paywall.title')}</Text>
            <Text style={[styles.subtitle, { color: textSecondary }]}>{t('paywall.subtitle')}</Text>
          </View>

          <View style={[styles.benefitsCard, { backgroundColor: cardBg, borderColor }]}>
            {benefits.map((b, idx) => (
              <View key={idx} style={styles.benefitRow}>
                <Ionicons name="checkmark-circle" size={20} color={AppConfig.brand.success} />
                <Text style={[styles.benefitText, { color: textPrimary }]}>{b}</Text>
              </View>
            ))}
          </View>

          <View style={styles.planList}>
            {plans.map((plan) => {
              const selected = plan.id === selectedPlan?.id;
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => setSelectedPlanId(plan.id)}
                  style={[
                    styles.planCard,
                    {
                      backgroundColor: cardBg,
                      borderColor: selected ? accent : borderColor,
                      borderWidth: selected ? 2 : 1,
                    },
                  ]}>
                  {plan.badgeKey && (
                    <View style={[styles.planBadge, { backgroundColor: accent }]}>
                      <Text style={styles.planBadgeText}>{t(plan.badgeKey)}</Text>
                    </View>
                  )}
                  <View style={styles.planHeaderRow}>
                    <View style={styles.planLeft}>
                      <Ionicons
                        name={selected ? 'radio-button-on' : 'radio-button-off'}
                        size={20}
                        color={selected ? accent : textSecondary}
                      />
                      <View style={styles.planTextCol}>
                        <Text style={[styles.planPrice, { color: textPrimary }]}>
                          {plan.priceString}
                        </Text>
                        <Text style={[styles.planDesc, { color: textSecondary }]}>
                          {t(plan.periodLabelKey)}
                        </Text>
                      </View>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {statusMessage && (
            <Text style={[styles.statusMessage, { color: accent }]}>{statusMessage}</Text>
          )}

          <Pressable
            disabled={isProcessing}
            onPress={handlePurchase}
            style={({ pressed }) => [
              styles.ctaButton,
              { backgroundColor: accent, opacity: pressed || isProcessing ? 0.85 : 1 },
            ]}>
            {isProcessing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.ctaText}>
                {selectedPlan?.hasFreeTrial ? t('paywall.ctaStartTrial') : t('paywall.ctaContinue')}
              </Text>
            )}
          </Pressable>

          {/* Apple Guideline 3.1.2 Mandatory Footer Links */}
          <View style={styles.legalRow}>
            <Pressable disabled={isProcessing} onPress={handleRestore}>
              <Text style={[styles.legalLink, { color: textSecondary }]}>
                {t('paywall.restorePurchases')}
              </Text>
            </Pressable>
            <Text style={{ color: textSecondary }}>•</Text>
            <Pressable onPress={() => WebBrowser.openBrowserAsync(AppConfig.legal.termsOfUseUrl)}>
              <Text style={[styles.legalLink, { color: textSecondary }]}>{t('paywall.terms')}</Text>
            </Pressable>
            <Text style={{ color: textSecondary }}>•</Text>
            <Pressable
              onPress={() => WebBrowser.openBrowserAsync(AppConfig.legal.privacyPolicyUrl)}>
              <Text style={[styles.legalLink, { color: textSecondary }]}>
                {t('paywall.privacy')}
              </Text>
            </Pressable>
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
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 32,
    alignItems: 'center',
  },
  centeredColumn: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 18,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mockPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  mockPillText: {
    color: '#92400E',
    fontSize: 11,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 2,
  },
  hero: {
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  benefitsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  benefitText: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  planList: {
    gap: 12,
  },
  planCard: {
    borderRadius: 16,
    padding: 16,
    position: 'relative',
  },
  planBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 8,
  },
  planBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  planHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  planTextCol: {
    flex: 1,
    gap: 2,
  },
  planPrice: {
    fontSize: 18,
    fontWeight: '800',
  },
  planDesc: {
    fontSize: 12,
  },
  statusMessage: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  ctaButton: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  legalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  legalLink: {
    fontSize: 12,
    textDecorationLine: 'underline',
  },
});
