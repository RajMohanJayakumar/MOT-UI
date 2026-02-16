'use client';

/**
 * I18nProvider Component
 * Initializes i18n and loads translations
 */

import { useEffect, ReactNode } from 'react';
import { useI18nStore, SupportedLanguage, Translations } from '../store/i18n.store';

interface I18nProviderProps {
  children: ReactNode;
  defaultLanguage?: SupportedLanguage;
	  loadTranslations?: (_language: SupportedLanguage) => Promise<Translations>;
}

export function I18nProvider({
  children,
  defaultLanguage,
  loadTranslations,
}: I18nProviderProps) {
  const { language, setLanguage, setTranslations, setLoading, setError } = useI18nStore();

  // Set default language on mount if provided
  useEffect(() => {
    if (defaultLanguage && !localStorage.getItem('mot-i18n-storage')) {
      setLanguage(defaultLanguage);
    }
  }, [defaultLanguage, setLanguage]);

  // Update document direction on language change
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const langInfo = useI18nStore.getState().getLanguageInfo();
      document.documentElement.dir = langInfo.direction;
      document.documentElement.lang = language;
    }
  }, [language]);

  // Load translations when language changes
  useEffect(() => {
    if (loadTranslations) {
      const fetchTranslations = async () => {
        setLoading(true);
        setError(null);
        try {
          const translations = await loadTranslations(language);
          setTranslations(language, translations);
        } catch (error) {
          console.error('Failed to load translations:', error);
          setError('Failed to load translations');
        } finally {
          setLoading(false);
        }
      };
      fetchTranslations();
    }
  }, [language, loadTranslations, setTranslations, setLoading, setError]);

  return <>{children}</>;
}

export default I18nProvider;

