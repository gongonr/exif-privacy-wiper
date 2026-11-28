import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppConfig } from '@/config/app.config';
import { MaxContentWidth } from '@/constants/theme';
import { useI18n } from '@/core/i18n/i18n-context';
import { useUsage } from '@/core/usage/usage-context';

export default function OnboardingScreen() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const { t } = useI18n();
  const { completeOnboarding } = useUsage();
  const [step, setStep] = useState(0);

  const bg = isDark ? '#09090B' : '#FFFFFF';
  const textPrimary = isDark ? '#F8FAFC' : '#0F172A';
  const textSecondary = isDark ? '#94A3B8' : '#64748B';
  const accent = isDark ? AppConfig.brand.primaryDark : AppConfig.brand.primary;

  const slides: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    desc: string;
  }[] = [
    {
      icon: 'shield-checkmark',
      title: t('onboarding.slide1Title'),
      desc: t('onboarding.slide1Desc'),
    },
    {
      icon: 'flash',
      title: t('onboarding.slide2Title'),
      desc: t('onboarding.slide2Desc'),
    },
    {
      icon: 'infinite',
      title: t('onboarding.slide3Title'),
      desc: t('onboarding.slide3Desc'),
    },
  ];

  const finish = async () => {
    await completeOnboarding();
    router.replace('/');
  };

  const current = slides[step];
  const isLast = step === slides.length - 1;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
      <View style={styles.centeredColumn}>
        <View style={styles.topRow}>
          <Pressable onPress={finish} hitSlop={10}>
            <Text style={[styles.skipText, { color: textSecondary }]}>{t('onboarding.skip')}</Text>
          </Pressable>
        </View>

        <View style={styles.centerContent}>
          <View
            style={[
              styles.iconWrapper,
              {
                backgroundColor: isDark
                  ? AppConfig.brand.primarySoftDark
                  : AppConfig.brand.primarySoftLight,
              },
            ]}>
            <Ionicons name={current.icon} size={48} color={accent} />
          </View>
          <Text style={[styles.title, { color: textPrimary }]}>{current.title}</Text>
          <Text style={[styles.desc, { color: textSecondary }]}>{current.desc}</Text>
        </View>

        <View style={styles.bottomArea}>
          <View style={styles.dotsRow}>
            {slides.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.dot,
                  {
                    width: idx === step ? 22 : 8,
                    backgroundColor: idx === step ? accent : isDark ? '#27272A' : '#CBD5E1',
                  },
                ]}
              />
            ))}
          </View>

          <Pressable
            onPress={() => {
              if (isLast) {
                finish();
              } else {
                setStep((s) => s + 1);
              }
            }}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: accent, opacity: pressed ? 0.88 : 1 },
            ]}>
            <Text style={styles.primaryBtnText}>
              {isLast ? t('onboarding.start') : t('onboarding.next')}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  centeredColumn: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  centerContent: {
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 12,
  },
  iconWrapper: {
    width: 96,
    height: 96,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  desc: {
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
  },
  bottomArea: {
    gap: 20,
    paddingBottom: 8,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 999,
  },
  primaryBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
