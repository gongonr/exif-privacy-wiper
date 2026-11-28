import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { AppConfig } from '@/config/app.config';
import { SupportedLanguage, TranslationKey } from '@/core/i18n/translations';

const MOCK_PRO_STORAGE_KEY = `@${AppConfig.appId}:mock_pro_active`;

export interface BillingPlan {
  id: string;
  productId: string;
  priceString: string;
  periodLabelKey: TranslationKey;
  hasFreeTrial: boolean;
  badgeKey?: TranslationKey;
  rcPackage?: unknown;
}

interface BillingContextValue {
  isReady: boolean;
  isPro: boolean;
  isMockMode: boolean;
  isProcessing: boolean;
  plans: BillingPlan[];
  purchasePlan: (planId: string) => Promise<{ ok: boolean; cancelled?: boolean; error?: string }>;
  restorePurchases: () => Promise<{ ok: boolean; restored: boolean; error?: string }>;
  revokeMockPro: () => Promise<void>;
}

const BillingContext = createContext<BillingContextValue | null>(null);

function getActiveRevenueCatKey(): string {
  if (Platform.OS === 'ios') return AppConfig.revenueCat.iosApiKey.trim();
  if (Platform.OS === 'android') return AppConfig.revenueCat.androidApiKey.trim();
  return '';
}

function canUseNativeRevenueCat(): boolean {
  if (Platform.OS === 'web') return false;
  // Expo Go does not bundle custom native StoreKit configurations without dev client
  if (Constants.appOwnership === 'expo') return false;
  return getActiveRevenueCatKey().length > 0;
}

export function BillingProvider({
  children,
  language,
}: {
  children: React.ReactNode;
  language: SupportedLanguage;
}) {
  const isMockMode = !canUseNativeRevenueCat();
  const [isReady, setIsReady] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [nativePlans, setNativePlans] = useState<BillingPlan[] | null>(null);

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (isMockMode) {
        try {
          const saved = await AsyncStorage.getItem(MOCK_PRO_STORAGE_KEY);
          if (mounted) setIsPro(saved === 'true');
        } catch {
          // ignore
        } finally {
          if (mounted) setIsReady(true);
        }
        return;
      }

      try {
        const PurchasesModule = await import('react-native-purchases');
        const Purchases = PurchasesModule.default;
        Purchases.configure({ apiKey: getActiveRevenueCatKey() });

        const customerInfo = await Purchases.getCustomerInfo();
        const active = Boolean(
          customerInfo.entitlements.active[AppConfig.revenueCat.entitlementId]
        );
        if (mounted) setIsPro(active);

        const offerings = await Purchases.getOfferings();
        if (offerings.current && offerings.current.availablePackages.length > 0 && mounted) {
          const mapped: BillingPlan[] = offerings.current.availablePackages.map((pkg) => {
            const isLifetime = pkg.packageType === 'LIFETIME';
            return {
              id: pkg.identifier,
              productId: pkg.product.identifier,
              priceString: pkg.product.priceString,
              periodLabelKey: isLifetime ? 'paywall.periodLifetime' : 'paywall.periodAnnual',
              hasFreeTrial: Boolean(pkg.product.introPrice),
              badgeKey: isLifetime ? 'paywall.bestValue' : 'paywall.mostPopular',
              rcPackage: pkg,
            };
          });
          setNativePlans(mapped);
        }
      } catch (err) {
        console.warn('[Billing] Falling back cleanly due to init error:', err);
      } finally {
        if (mounted) setIsReady(true);
      }
    }

    init();
    return () => {
      mounted = false;
    };
  }, [isMockMode]);

  const plans = useMemo<BillingPlan[]>(() => {
    if (nativePlans && nativePlans.length > 0) return nativePlans;
    return AppConfig.revenueCat.mockPlans.map((mp) => ({
      id: mp.id,
      productId: mp.productId,
      priceString: mp.priceStringByLang[language] ?? mp.priceStringByLang.en,
      periodLabelKey: mp.periodLabelKey,
      hasFreeTrial: mp.hasFreeTrial,
      badgeKey: mp.badgeKey,
    }));
  }, [nativePlans, language]);

  const purchasePlan = useCallback(
    async (planId: string) => {
      setIsProcessing(true);
      try {
        if (isMockMode) {
          await new Promise((resolve) => setTimeout(resolve, 500));
          await AsyncStorage.setItem(MOCK_PRO_STORAGE_KEY, 'true');
          setIsPro(true);
          return { ok: true };
        }

        const target = plans.find((p) => p.id === planId);
        if (!target?.rcPackage) {
          return { ok: false, error: 'Package not available' };
        }

        const PurchasesModule = await import('react-native-purchases');
        const Purchases = PurchasesModule.default;
        const { customerInfo } = await Purchases.purchasePackage(target.rcPackage as never);
        const active = Boolean(
          customerInfo.entitlements.active[AppConfig.revenueCat.entitlementId]
        );
        setIsPro(active);
        return { ok: active };
      } catch (err: unknown) {
        const userCancelled =
          typeof err === 'object' && err !== null && 'userCancelled' in err && Boolean((err as { userCancelled?: boolean }).userCancelled);
        if (userCancelled) {
          return { ok: false, cancelled: true };
        }
        return { ok: false, error: err instanceof Error ? err.message : 'Purchase failed' };
      } finally {
        setIsProcessing(false);
      }
    },
    [isMockMode, plans]
  );

  const restorePurchases = useCallback(async () => {
    setIsProcessing(true);
    try {
      if (isMockMode) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const saved = await AsyncStorage.getItem(MOCK_PRO_STORAGE_KEY);
        const restored = saved === 'true';
        setIsPro(restored);
        return { ok: true, restored };
      }

      const PurchasesModule = await import('react-native-purchases');
      const Purchases = PurchasesModule.default;
      const customerInfo = await Purchases.restorePurchases();
      const restored = Boolean(
        customerInfo.entitlements.active[AppConfig.revenueCat.entitlementId]
      );
      setIsPro(restored);
      return { ok: true, restored };
    } catch (err: unknown) {
      return {
        ok: false,
        restored: false,
        error: err instanceof Error ? err.message : 'Restore failed',
      };
    } finally {
      setIsProcessing(false);
    }
  }, [isMockMode]);

  const revokeMockPro = useCallback(async () => {
    if (!isMockMode) return;
    await AsyncStorage.removeItem(MOCK_PRO_STORAGE_KEY);
    setIsPro(false);
  }, [isMockMode]);

  const value = useMemo(
    () => ({
      isReady,
      isPro,
      isMockMode,
      isProcessing,
      plans,
      purchasePlan,
      restorePurchases,
      revokeMockPro,
    }),
    [isReady, isPro, isMockMode, isProcessing, plans, purchasePlan, restorePurchases, revokeMockPro]
  );

  return <BillingContext.Provider value={value}>{children}</BillingContext.Provider>;
}

export function useBilling(): BillingContextValue {
  const ctx = useContext(BillingContext);
  if (!ctx) {
    throw new Error('useBilling must be used within BillingProvider');
  }
  return ctx;
}
