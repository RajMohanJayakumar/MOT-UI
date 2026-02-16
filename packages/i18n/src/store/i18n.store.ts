'use client';

/**
 * i18n Store
 * Manages language state and translations using Zustand
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type SupportedLanguage = 'en' | 'es' | 'fr' | 'de' | 'pt' | 'zh' | 'ja' | 'ko' | 'ar' | 'hi';

export interface LanguageInfo {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  direction: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', direction: 'ltr' },
  { code: 'fr', name: 'French', nativeName: 'Français', direction: 'ltr' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', direction: 'ltr' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', direction: 'ltr' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', direction: 'ltr' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', direction: 'ltr' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', direction: 'ltr' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', direction: 'rtl' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', direction: 'ltr' },
];

export type TranslationKey = string;
export type TranslationValue = string;
export type Translations = Record<TranslationKey, TranslationValue>;
export type TranslationsByLanguage = Record<SupportedLanguage, Translations>;

interface I18nState {
	  // Current language
	  language: SupportedLanguage;
	  
	  // Loaded translations
	  translations: TranslationsByLanguage;
	  
	  // Loading state
	  isLoading: boolean;
	  
	  // Error state
	  error: string | null;
	  
	  // Actions
	  setLanguage: (_language: SupportedLanguage) => void;
	  setTranslations: (_language: SupportedLanguage, _translations: Translations) => void;
	  setLoading: (_isLoading: boolean) => void;
	  setError: (_error: string | null) => void;
	  
	  // Helpers
	  getLanguageInfo: () => LanguageInfo;
	  isRTL: () => boolean;
	}

const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

export const useI18nStore = create<I18nState>()(
  persist(
    (set, get) => ({
      language: DEFAULT_LANGUAGE,
      translations: {} as TranslationsByLanguage,
      isLoading: false,
      error: null,

      setLanguage: (language: SupportedLanguage) => {
        set({ language });
        // Update document direction for RTL languages
        if (typeof document !== 'undefined') {
          const langInfo = SUPPORTED_LANGUAGES.find(l => l.code === language);
          document.documentElement.dir = langInfo?.direction || 'ltr';
          document.documentElement.lang = language;
        }
      },

      setTranslations: (language: SupportedLanguage, translations: Translations) => {
        set((state) => ({
          translations: {
            ...state.translations,
            [language]: translations,
          },
        }));
      },

      setLoading: (isLoading: boolean) => set({ isLoading }),
      
      setError: (error: string | null) => set({ error }),

      getLanguageInfo: () => {
        const { language } = get();
        return SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];
      },

      isRTL: () => {
        const { language } = get();
        const langInfo = SUPPORTED_LANGUAGES.find(l => l.code === language);
        return langInfo?.direction === 'rtl';
      },
    }),
    {
      name: 'mot-i18n-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ language: state.language }),
    }
  )
);

export default useI18nStore;

