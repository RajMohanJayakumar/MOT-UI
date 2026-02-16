/**
 * Native Navigation Guard
 * 
 * Protects routes in React Native apps, redirecting to login if not authenticated.
 * Works with Expo Router.
 */

import React, { useEffect, ReactNode } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '../store/auth.store';
import { useNativeAuthContext } from './NativeAuthProvider';

interface NavigationGuardProps {
  children: ReactNode;
}

/**
 * NavigationGuard - Wraps the app and handles auth-based redirects
 * 
 * - Redirects to login if user is not authenticated and tries to access protected routes
 * - Redirects to home if user is authenticated and tries to access auth routes
 */
export function NavigationGuard({ children }: NavigationGuardProps) {
  const { isReady, isAuthenticated } = useNativeAuthContext();
  const router = useRouter();
  const segments = useSegments();
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  useEffect(() => {
    if (!isReady || !hasHydrated) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      // Not authenticated and not in auth group - redirect to login
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Authenticated but in auth group - redirect to home
      router.replace('/(tabs)');
    }
  }, [isReady, hasHydrated, isAuthenticated, segments, router]);

  // Show loading while checking auth
  if (!isReady || !hasHydrated) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});

/**
 * ProtectedRoute - Wrap individual screens that require authentication
 */
interface ProtectedRouteProps {
  children: ReactNode;
  requiredRoles?: string[];
  fallback?: ReactNode;
}

export function ProtectedRoute({ children, requiredRoles, fallback }: ProtectedRouteProps) {
  const { isAuthenticated } = useNativeAuthContext();
  const activeRole = useAuthStore((state) => state.activeRole);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }

    if (requiredRoles && requiredRoles.length > 0) {
      const hasRequiredRole = requiredRoles.includes(activeRole?.role_name || '');
      if (!hasRequiredRole) {
        // Redirect to appropriate screen based on role
        router.replace('/(tabs)');
      }
    }
  }, [isAuthenticated, activeRole, requiredRoles, router]);

  if (!isAuthenticated) {
    return fallback || (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  if (requiredRoles && requiredRoles.length > 0) {
    const hasRequiredRole = requiredRoles.includes(activeRole?.role_name || '');
    if (!hasRequiredRole) {
      return fallback || null;
    }
  }

  return <>{children}</>;
}

export default NavigationGuard;

