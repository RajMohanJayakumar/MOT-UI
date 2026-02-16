import React, { useEffect, useState } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NativeAuthProvider, nativeAuthStorage } from '@mot/auth/native';
import { nativeApiClient } from '@mot/api-client/native';
import RootNavigator from './navigation/RootNavigator';
import '../global.css';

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
  setTokens: async (accessToken: string, refreshToken: string) => {
    await nativeAuthStorage.setTokens({ access_token: accessToken, refresh_token: refreshToken });
  },
  clearTokens: async () => {
    await nativeAuthStorage.clearTokens();
  },
});

// Create a React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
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

