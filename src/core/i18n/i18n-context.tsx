import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { AppConfig } from '@/config/app.config';

import { SupportedLanguage, TranslationKey, translations } from './translations';

const LANG_STORAGE_KEY = `@${AppConfig.appId}:language`;

function detectSystemLanguage(): SupportedLanguage {
  try {
    const code = getLocales()[0]?.languageCode?.toLowerCase();
    if (code === 'ja') return 'ja';
    if (code === 'es') return 'es';
    return 'en';
  } catch {
    return 'en';
  }
}

function resolvePath(lang: SupportedLanguage, key: TranslationKey): string {
  const parts = key.split('.');
  let current: unknown = translations[lang] ?? translations.en;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === 'string' ? current : key;
}

interface I18nContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(detectSystemLanguage);

  useEffect(() => {
    AsyncStorage.getItem(LANG_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'ja' || saved === 'en' || saved === 'es') {
          setLanguageState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = useCallback(async (lang: SupportedLanguage) => {
    setLanguageState(lang);
    try {
      await AsyncStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors on restricted webviews
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) => {
      let raw = resolvePath(language, key);
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          raw = raw.replaceAll(`{{${k}}}`, String(v));
        }
      }
      return raw;
    },
    [language]
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
