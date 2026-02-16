import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { NativeAuthProvider, NavigationGuard } from '@mot/auth/native';
import { nativeApiClient } from '@mot/api-client/native';
import { nativeAuthStorage } from '@mot/auth/native';
import '../global.css';

// Prevent the splash screen from auto-hiding
SplashScreen.preventAutoHideAsync();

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

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 2,
    },
  },
});

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <NativeAuthProvider>
        <NavigationGuard>
          <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: {
                backgroundColor: colorScheme === 'dark' ? '#0F172A' : '#FFFFFF',
              },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen
              name="business/[id]"
              options={{
                headerShown: true,
                headerTitle: 'Business Details',
                headerBackTitle: 'Back',
              }}
            />
            <Stack.Screen
              name="user/[id]"
              options={{
                headerShown: true,
                headerTitle: 'User Details',
                headerBackTitle: 'Back',
              }}
            />
            <Stack.Screen
              name="category/[id]"
              options={{
                headerShown: true,
                headerTitle: 'Category Details',
                headerBackTitle: 'Back',
              }}
            />
          </Stack>
        </NavigationGuard>
      </NativeAuthProvider>
    </QueryClientProvider>
  );
}

