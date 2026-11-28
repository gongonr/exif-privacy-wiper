import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { AppConfig } from '@/config/app.config';

const USAGE_STORAGE_KEY = `@${AppConfig.appId}:usage_state_v1`;
const ONBOARDING_STORAGE_KEY = `@${AppConfig.appId}:onboarding_done_v1`;

interface StoredUsageState {
  dateKey: string;
  dailyUsed: number;
  totalUsed: number;
}

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface UsageContextValue {
  isHydrated: boolean;
  hasSeenOnboarding: boolean;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
  remainingFreeUses: number;
  canUseFeature: boolean;
  /**
   * 機能実行時に呼び出すゲート関数。
   * - Pro会員なら常に true を返す
   * - 無料枠が残っていればカウントを1消費して true を返す
   * - 無料枠切れなら false を返す（呼び出し側で Paywall を開く）
   */
  consumeUse: () => Promise<boolean>;
  resetUsageCounter: () => Promise<void>;
}

const UsageContext = createContext<UsageContextValue | null>(null);

export function UsageProvider({
  children,
  isPro,
}: {
  children: React.ReactNode;
  isPro: boolean;
}) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(true);
  const [usage, setUsage] = useState<StoredUsageState>(() => ({
    dateKey: getTodayKey(),
    dailyUsed: 0,
    totalUsed: 0,
  }));

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      try {
        const [rawUsage, rawOnboarding] = await Promise.all([
          AsyncStorage.getItem(USAGE_STORAGE_KEY),
          AsyncStorage.getItem(ONBOARDING_STORAGE_KEY),
        ]);

        if (mounted) {
          setHasSeenOnboarding(rawOnboarding === 'true');
          if (rawUsage) {
            const parsed = JSON.parse(rawUsage) as StoredUsageState;
            const today = getTodayKey();
            setUsage({
              dateKey: today,
              dailyUsed: parsed.dateKey === today ? parsed.dailyUsed : 0,
              totalUsed: parsed.totalUsed ?? 0,
            });
          }
        }
      } catch {
        // Fallback safely on corrupted storage
      } finally {
        if (mounted) setIsHydrated(true);
      }
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const persistUsage = useCallback(async (next: StoredUsageState) => {
    setUsage(next);
    try {
      await AsyncStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const remainingFreeUses = useMemo(() => {
    if (isPro) return Number.POSITIVE_INFINITY;
    const today = getTodayKey();
    const used =
      AppConfig.usageLimit.mode === 'daily'
        ? usage.dateKey === today
          ? usage.dailyUsed
          : 0
        : usage.totalUsed;
    return Math.max(0, AppConfig.usageLimit.freeCount - used);
  }, [isPro, usage]);

  const canUseFeature = isPro || remainingFreeUses > 0;

  const consumeUse = useCallback(async (): Promise<boolean> => {
    if (isPro) return true;

    const today = getTodayKey();
    const currentDaily = usage.dateKey === today ? usage.dailyUsed : 0;
    const currentUsed =
      AppConfig.usageLimit.mode === 'daily' ? currentDaily : usage.totalUsed;

    if (currentUsed >= AppConfig.usageLimit.freeCount) {
      return false;
    }

    const next: StoredUsageState = {
      dateKey: today,
      dailyUsed: currentDaily + 1,
      totalUsed: usage.totalUsed + 1,
    };
    await persistUsage(next);
    return true;
  }, [isPro, persistUsage, usage]);

  const resetUsageCounter = useCallback(async () => {
    const fresh: StoredUsageState = {
      dateKey: getTodayKey(),
      dailyUsed: 0,
      totalUsed: 0,
    };
    await persistUsage(fresh);
  }, [persistUsage]);

  const completeOnboarding = useCallback(async () => {
    setHasSeenOnboarding(true);
    try {
      await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  const resetOnboarding = useCallback(async () => {
    setHasSeenOnboarding(false);
    try {
      await AsyncStorage.removeItem(ONBOARDING_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo(
    () => ({
      isHydrated,
      hasSeenOnboarding,
      completeOnboarding,
      resetOnboarding,
      remainingFreeUses,
      canUseFeature,
      consumeUse,
      resetUsageCounter,
    }),
    [
      isHydrated,
      hasSeenOnboarding,
      completeOnboarding,
      resetOnboarding,
      remainingFreeUses,
      canUseFeature,
      consumeUse,
      resetUsageCounter,
    ]
  );

  return <UsageContext.Provider value={value}>{children}</UsageContext.Provider>;
}

export function useUsage(): UsageContextValue {
  const ctx = useContext(UsageContext);
  if (!ctx) {
    throw new Error('useUsage must be used within UsageProvider');
  }
  return ctx;
}
