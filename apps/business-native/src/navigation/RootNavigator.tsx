import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useColorScheme } from 'react-native';
import { useNativeAuth } from '@mot/auth/native';
import AuthNavigator from './AuthNavigator';
import MainTabNavigator from './MainTabNavigator';
import OrderDetailScreen from '../screens/order/OrderDetailScreen';
import QueueDetailScreen from '../screens/queue/QueueDetailScreen';
import ItemEditScreen from '../screens/item/ItemEditScreen';
import PrinterScreen from '../screens/printer/PrinterScreen';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  OrderDetail: { id: string };
  QueueDetail: { id: string };
  ItemEdit: { id: string };
  Printer: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { isAuthenticated, isLoading } = useNativeAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  if (isLoading) {
    return null;
  }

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
            name="OrderDetail"
            component={OrderDetailScreen}
            options={{
              headerShown: true,
              headerTitle: 'Order Details',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="QueueDetail"
            component={QueueDetailScreen}
            options={{
              headerShown: true,
              headerTitle: 'Queue Entry',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="ItemEdit"
            component={ItemEditScreen}
            options={{
              headerShown: true,
              headerTitle: 'Edit Item',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="Printer"
            component={PrinterScreen}
            options={{
              headerShown: true,
              headerTitle: 'Printer Settings',
              headerBackTitle: 'Back',
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

