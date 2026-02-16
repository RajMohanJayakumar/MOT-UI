/**
 * SSO Login Buttons Component
 * Provides Google and Facebook login buttons for all apps
 */

'use client';

import { useState, useCallback } from 'react';

// Simple cn utility for class names
function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

// SSO Provider types
export type SSOProvider = 'google' | 'facebook';

export interface SSOButtonsProps {
	onSuccess: (_provider: SSOProvider, _idToken: string) => Promise<void>;
	onError?: (_error: string) => void;
  disabled?: boolean;
  className?: string;
  variant?: 'customer' | 'business' | 'admin';
}

// Test mode hooks - allow E2E tests to trigger SSO flow
/* eslint-disable no-unused-vars */
declare global {
	interface Window {
	  __SSO_TEST_MODE__?: boolean;
	  __triggerGoogleSSO__?: () => void;
	  __triggerFacebookSSO__?: () => void;
	}
}
/* eslint-enable no-unused-vars */

// Google Icon SVG
const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

// Facebook Icon SVG
const FacebookIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="#1877F2">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

// Get Google Client ID from environment
const getGoogleClientId = () => {
  return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
};

// Get Facebook App ID from environment
const getFacebookAppId = () => {
  return process.env.NEXT_PUBLIC_FACEBOOK_APP_ID || '';
};

export function SSOButtons({
  onSuccess,
  onError,
  disabled = false,
  className,
  variant = 'customer',
}: SSOButtonsProps) {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isFacebookLoading, setIsFacebookLoading] = useState(false);

  // Handle Google Sign-In using Google Identity Services
  const handleGoogleLogin = useCallback(async () => {
    setIsGoogleLoading(true);
    try {
      // Test mode: allow E2E tests to trigger SSO with mock token
      if (typeof window !== 'undefined' && window.__SSO_TEST_MODE__) {
        await onSuccess('google', 'mock-google-id-token-for-testing');
        setIsGoogleLoading(false);
        return;
      }

      const clientId = getGoogleClientId();
      if (!clientId) {
        throw new Error('Google Client ID not configured');
      }

      // Load Google Identity Services script if not loaded
      if (!(window as any).google?.accounts?.id) {
        await new Promise<void>((resolve, reject) => {
          // Check if script is already loading
          if (document.querySelector('script[src*="accounts.google.com/gsi/client"]')) {
            const checkLoaded = setInterval(() => {
              if ((window as any).google?.accounts?.id) {
                clearInterval(checkLoaded);
                resolve();
              }
            }, 100);
            setTimeout(() => {
              clearInterval(checkLoaded);
              reject(new Error('Timeout loading Google Sign-In'));
            }, 10000);
            return;
          }

          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client';
          script.async = true;
          script.defer = true;
          script.onload = () => {
            // Wait for google.accounts to be available
            const checkLoaded = setInterval(() => {
              if ((window as any).google?.accounts?.id) {
                clearInterval(checkLoaded);
                resolve();
              }
            }, 100);
            setTimeout(() => {
              clearInterval(checkLoaded);
              reject(new Error('Timeout initializing Google Sign-In'));
            }, 5000);
          };
          script.onerror = () => reject(new Error('Failed to load Google Sign-In'));
          document.head.appendChild(script);
        });
      }

      const google = (window as any).google;

      // Initialize with callback
      google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response: { credential: string; error?: string }) => {
          if (response.error || !response.credential) {
            setIsGoogleLoading(false);
            onError?.(response.error || 'No credential received');
            return;
          }
          try {
            await onSuccess('google', response.credential);
          } catch (err: any) {
            onError?.(err.message || 'Google login failed');
          } finally {
            setIsGoogleLoading(false);
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
        itp_support: true,
      });

      // Try to show One Tap - this is the recommended approach
	      google.accounts.id.prompt((notification: any) => {
        if (notification.isNotDisplayed()) {
          const reason = notification.getNotDisplayedReason();
	          console.warn('Google One Tap not displayed:', reason);

          // If One Tap is suppressed, render a popup button
          if (reason === 'suppressed_by_user' || reason === 'opt_out_or_no_session') {
            // Create popup manually
            setIsGoogleLoading(false);
            onError?.('Please clear your browser cookies or try incognito mode, then try again.');
          } else {
            setIsGoogleLoading(false);
            onError?.(`Google Sign-In unavailable: ${reason}`);
          }
        } else if (notification.isSkippedMoment()) {
          const reason = notification.getSkippedReason();
	          console.warn('Google One Tap skipped:', reason);
          setIsGoogleLoading(false);
          if (reason !== 'user_cancel') {
            onError?.('Google Sign-In was skipped. Please try again.');
          }
        } else if (notification.isDismissedMoment()) {
          const reason = notification.getDismissedReason();
	          console.warn('Google One Tap dismissed:', reason);
          setIsGoogleLoading(false);
          // Don't show error for user cancellation
        }
      });

    } catch (err: any) {
      setIsGoogleLoading(false);
      onError?.(err.message || 'Google login failed');
    }
  }, [onSuccess, onError]);

  // Handle Facebook Login
  const handleFacebookLogin = useCallback(async () => {
    setIsFacebookLoading(true);
    try {
      // Test mode: allow E2E tests to trigger SSO with mock token
      if (typeof window !== 'undefined' && window.__SSO_TEST_MODE__) {
        await onSuccess('facebook', 'mock-facebook-access-token-for-testing');
        setIsFacebookLoading(false);
        return;
      }

      const appId = getFacebookAppId();
      if (!appId) {
        throw new Error('Facebook App ID not configured');
      }

      // Load Facebook SDK
      const FB = (window as any).FB;
      if (!FB) {
        await new Promise<void>((resolve, reject) => {
          (window as any).fbAsyncInit = function () {
            (window as any).FB.init({
              appId: appId,
              cookie: true,
              xfbml: true,
              version: 'v18.0',
            });
            resolve();
          };
          const script = document.createElement('script');
          script.src = 'https://connect.facebook.net/en_US/sdk.js';
          script.async = true;
          script.defer = true;
          script.onerror = () => reject(new Error('Failed to load Facebook SDK'));
          document.head.appendChild(script);
        });
      }

      // Login with Facebook
      (window as any).FB.login(
        async (response: any) => {
          if (response.authResponse) {
            try {
              await onSuccess('facebook', response.authResponse.accessToken);
            } catch (err: any) {
              onError?.(err.message || 'Facebook login failed');
            }
          } else {
            onError?.('Facebook login was cancelled');
          }
          setIsFacebookLoading(false);
        },
        { scope: 'email,public_profile' }
      );
    } catch (err: any) {
      setIsFacebookLoading(false);
      onError?.(err.message || 'Facebook login failed');
    }
  }, [onSuccess, onError]);

  const isLoading = isGoogleLoading || isFacebookLoading;

  return (
    <div className={cn('space-y-3', className)}>
      {/* Google Button */}
      <button
        type="button"
        data-testid="sso-google-button"
        onClick={handleGoogleLogin}
        disabled={disabled || isLoading}
        className={cn(
          'w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg lg:rounded-xl font-medium transition-all',
          'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'focus:outline-none focus:ring-2 focus:ring-offset-2',
          variant === 'customer' && 'focus:ring-primary',
          variant === 'business' && 'focus:ring-green-500',
          variant === 'admin' && 'focus:ring-red-500'
        )}
        style={{ minHeight: '48px' }}
      >
        <GoogleIcon />
        <span>{isGoogleLoading ? 'Signing in...' : 'Continue with Google'}</span>
      </button>

      {/* Facebook Button */}
      <button
        type="button"
        data-testid="sso-facebook-button"
        onClick={handleFacebookLogin}
        disabled={disabled || isLoading}
        className={cn(
          'w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg lg:rounded-xl font-medium transition-all',
          'bg-[#1877F2] text-white hover:bg-[#166FE5]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'focus:outline-none focus:ring-2 focus:ring-[#1877F2] focus:ring-offset-2'
        )}
        style={{ minHeight: '48px' }}
      >
        <FacebookIcon />
        <span>{isFacebookLoading ? 'Signing in...' : 'Continue with Facebook'}</span>
      </button>
    </div>
  );
}

