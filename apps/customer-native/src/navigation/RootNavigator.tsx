import React from 'react';
import { useColorScheme } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNativeAuth } from '@mot/auth/native';

import AuthNavigator from './AuthNavigator';
import MainTabNavigator from './MainTabNavigator';
import BusinessDetailScreen from '../screens/business/BusinessDetailScreen';
import SelfOrderScreen from '../screens/self-order/SelfOrderScreen';
import CheckoutScreen from '../screens/checkout/CheckoutScreen';
import TrackOrderScreen from '../screens/track/TrackOrderScreen';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  BusinessDetail: { id: string };
  SelfOrder: { tableId: string };
  Checkout: undefined;
  TrackOrder: { orderId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { isAuthenticated } = useNativeAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        },
      }}
    >
      {!isAuthenticated ? (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      ) : (
        <>
          <Stack.Screen name="Main" component={MainTabNavigator} />
          <Stack.Screen
            name="BusinessDetail"
            component={BusinessDetailScreen}
            options={{
              headerShown: true,
              headerTitle: '',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="SelfOrder"
            component={SelfOrderScreen}
            options={{
              headerShown: true,
              headerTitle: 'Self Order',
            }}
          />
          <Stack.Screen
            name="Checkout"
            component={CheckoutScreen}
            options={{
              headerShown: true,
              headerTitle: 'Checkout',
              presentation: 'modal',
            }}
          />
          <Stack.Screen
            name="TrackOrder"
            component={TrackOrderScreen}
            options={{
              headerShown: true,
              headerTitle: 'Track Order',
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

