'use client';

/**
 * useTranslation Hook
 * Provides translation function and language utilities
 */

import { useCallback } from 'react';
import { useI18nStore, SupportedLanguage, SUPPORTED_LANGUAGES } from '../store/i18n.store';

// Default English translations (fallback)
const defaultTranslations: Record<string, string> = {
  // Common
  'common.loading': 'Loading...',
  'common.error': 'An error occurred',
  'common.retry': 'Retry',
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.delete': 'Delete',
  'common.edit': 'Edit',
  'common.create': 'Create',
  'common.search': 'Search',
  'common.filter': 'Filter',
  'common.sort': 'Sort',
  'common.actions': 'Actions',
  'common.status': 'Status',
  'common.active': 'Active',
  'common.inactive': 'Inactive',
  'common.yes': 'Yes',
  'common.no': 'No',
  'common.confirm': 'Confirm',
  'common.close': 'Close',
  'common.back': 'Back',
  'common.next': 'Next',
  'common.previous': 'Previous',
  'common.submit': 'Submit',
  'common.reset': 'Reset',
  'common.clear': 'Clear',
  'common.all': 'All',
  'common.none': 'None',
  'common.select': 'Select',
  'common.view': 'View',
  'common.details': 'Details',
  'common.settings': 'Settings',
  'common.language': 'Language',
  
  // Auth
  'auth.login': 'Login',
  'auth.logout': 'Logout',
  'auth.register': 'Register',
  'auth.email': 'Email',
  'auth.password': 'Password',
  'auth.forgotPassword': 'Forgot Password?',
  'auth.rememberMe': 'Remember Me',
  
  // Navigation
  'nav.home': 'Home',
  'nav.dashboard': 'Dashboard',
  'nav.orders': 'Orders',
  'nav.services': 'Services',
  'nav.queue': 'Queue',
  'nav.bookings': 'Bookings',
  'nav.manage': 'Manage',
  'nav.analytics': 'Analytics',
  'nav.settings': 'Settings',
  'nav.profile': 'Profile',
  
  // Orders
  'orders.title': 'Orders',
  'orders.new': 'New Order',
  'orders.pending': 'Pending',
  'orders.confirmed': 'Confirmed',
  'orders.preparing': 'Preparing',
  'orders.ready': 'Ready',
  'orders.completed': 'Completed',
  'orders.cancelled': 'Cancelled',
  'orders.verifyPin': 'Verify PIN',
  'orders.pinToComplete': 'PIN to Complete',
  'orders.showQR': 'Show QR Code',
  'orders.scanQR': 'Scan QR Code',
  
  // Services
  'services.title': 'Services',
  'services.new': 'New Service',
  'services.duration': 'Duration',
  'services.price': 'Price',
  'services.category': 'Category',
  
  // Queue
  'queue.title': 'Queue',
  'queue.position': 'Position',
  'queue.estimatedWait': 'Estimated Wait',
  'queue.joinQueue': 'Join Queue',
  'queue.leaveQueue': 'Leave Queue',
  
  // Business
  'business.title': 'Business',
  'business.branches': 'Branches',
  'business.staff': 'Staff',
  'business.process': 'Process & Rules',
  'business.items': 'All Items',
  
  // Completion PIN
  'pin.title': 'Completion PIN',
  'pin.description': 'Show this PIN to staff when picking up your order',
  'pin.verify': 'Verify PIN',
  'pin.verified': 'PIN Verified',
  'pin.invalid': 'Invalid PIN',
  'pin.enterPin': 'Enter PIN',
  'pin.scanQR': 'Or scan QR code',
  
  // Errors
  'error.notFound': 'Not Found',
  'error.unauthorized': 'Unauthorized',
  'error.forbidden': 'Access Denied',
  'error.serverError': 'Server Error',
  'error.networkError': 'Network Error',
  'error.validationError': 'Validation Error',
};

interface UseTranslationReturn {
	  t: (_key: string, _params?: Record<string, string | number>) => string;
  language: SupportedLanguage;
	  setLanguage: (_language: SupportedLanguage) => void;
  languages: typeof SUPPORTED_LANGUAGES;
  isRTL: boolean;
  isLoading: boolean;
}

export function useTranslation(): UseTranslationReturn {
  const {
    language,
    translations,
    isLoading,
    setLanguage,
    isRTL,
  } = useI18nStore();

  // Translation function with interpolation support
  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      // Try to get translation from loaded translations
      let translation = translations[language]?.[key];
      
      // Fallback to default English translations
      if (!translation) {
        translation = defaultTranslations[key];
      }
      
      // If still no translation, return the key
      if (!translation) {
        return key;
      }
      
      // Interpolate parameters
      if (params) {
        Object.entries(params).forEach(([paramKey, value]) => {
          translation = translation!.replace(new RegExp(`{{${paramKey}}}`, 'g'), String(value));
        });
      }
      
      return translation;
    },
    [language, translations]
  );

  return {
    t,
    language,
    setLanguage,
    languages: SUPPORTED_LANGUAGES,
    isRTL: isRTL(),
    isLoading,
  };
}

export default useTranslation;

