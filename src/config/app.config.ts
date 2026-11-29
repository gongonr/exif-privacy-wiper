export type FreeLimitMode = 'daily' | 'total';

export interface MockPlanConfig {
  id: 'annual' | 'lifetime';
  productId: string;
  priceStringByLang: {
    ja: string;
    en: string;
    es: string;
  };
  periodLabelKey: 'paywall.periodAnnual' | 'paywall.periodLifetime';
  hasFreeTrial: boolean;
  badgeKey?: 'paywall.bestValue' | 'paywall.mostPopular';
}

export const AppConfig = {
  appId: 'exif-privacy-wiper',
  appName: 'PureShot EXIF Wiper',
  iosBundleId: 'com.ryuya.exifwiper',
  androidPackage: 'com.ryuya.exifwiper',

  brand: {
    primary: '#059669',
    primaryDark: '#10B981',
    primarySoftLight: '#ECFDF5',
    primarySoftDark: '#064E3B',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
  },

  usageLimit: {
    mode: 'daily' as FreeLimitMode,
    freeCount: 3,
  },

  revenueCat: {
    iosApiKey: process.env.EXPO_PUBLIC_RC_IOS_KEY ?? '',
    androidApiKey: process.env.EXPO_PUBLIC_RC_ANDROID_KEY ?? '',
    entitlementId: 'pro',
    mockPlans: [
      {
        id: 'lifetime',
        productId: 'pureshot_pro_lifetime',
        priceStringByLang: {
          ja: '¥2,900',
          en: '$19.99',
          es: '19,99 €',
        },
        periodLabelKey: 'paywall.periodLifetime',
        hasFreeTrial: false,
        badgeKey: 'paywall.bestValue',
      },
      {
        id: 'annual',
        productId: 'pureshot_pro_annual',
        priceStringByLang: {
          ja: '¥1,500 / 年',
          en: '$9.99 / yr',
          es: '9,99 € / año',
        },
        periodLabelKey: 'paywall.periodAnnual',
        hasFreeTrial: true,
        badgeKey: 'paywall.mostPopular',
      },
    ] satisfies MockPlanConfig[],
  },

  legal: {
    termsOfUseUrl: 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/',
    privacyPolicyUrl: 'https://gongonr.github.io/exif-privacy-wiper/privacy.html',
    supportEmail: 'ryuya.dev.apps@gmail.com',
  },
} as const;
