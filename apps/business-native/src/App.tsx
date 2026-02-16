// ============================================
// CRITICAL: Configure storage BEFORE any auth imports!
// ============================================
import '../lib/configure-storage';

import React from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NativeAuthProvider } from '@mot/auth/native';
import { nativeApiClient, initializeNativeClient } from '@mot/api-client/native';
import { nativeAuthStorage } from '@mot/auth/native';
import RootNavigator from './navigation/RootNavigator';
import '../global.css';

// Initialize native client for shared services
initializeNativeClient();

// Configure API client with token provider
nativeApiClient.setTokenProvider({
  getAccessToken: async () => {
    const tokens = await nativeAuthStorage.getTokens();
    return tokens?.access_token || null;
  },
  getRefreshToken: async () => {
    const tokens = await nativeAuthStorage.getTokens();
    return tokens?.refresh_token || null;
  },
  setTokens: async (accessToken, refreshToken) => {
    await nativeAuthStorage.setTokens({ access_token: accessToken, refresh_token: refreshToken });
  },
  clearTokens: async () => {
    await nativeAuthStorage.clearTokens();
  },
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 2,
    },
  },
});

export default function App() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <NativeAuthProvider>
            <NavigationContainer>
              <StatusBar
                barStyle={isDark ? 'light-content' : 'dark-content'}
                backgroundColor={isDark ? '#0F172A' : '#FFFFFF'}
              />
              <RootNavigator />
            </NavigationContainer>
          </NativeAuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

