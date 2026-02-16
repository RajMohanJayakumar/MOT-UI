import React from 'react';
import { Platform, useColorScheme } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';

import DiscoverScreen from '../screens/tabs/DiscoverScreen';
import OrdersScreen from '../screens/tabs/OrdersScreen';
import ScanScreen from '../screens/tabs/ScanScreen';
import BookingsScreen from '../screens/tabs/BookingsScreen';
import ProfileScreen from '../screens/tabs/ProfileScreen';

export type MainTabParamList = {
  Discover: undefined;
  Orders: undefined;
  Scan: undefined;
  Bookings: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const getTabBarIcon = (name: string, focused: boolean) => {
    const color = focused
      ? (isDark ? '#60A5FA' : '#3B82F6')
      : (isDark ? '#64748B' : '#94A3B8');
    return <Icon name={name} size={24} color={color} />;
  };

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: isDark ? '#60A5FA' : '#3B82F6',
        tabBarInactiveTintColor: isDark ? '#64748B' : '#94A3B8',
        tabBarStyle: {
          backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
          borderTopColor: isDark ? '#334155' : '#E2E8F0',
          paddingTop: 8,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          height: Platform.OS === 'ios' ? 88 : 64,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
      }}
    >
      <Tab.Screen
        name="Discover"
        component={DiscoverScreen}
        options={{
          tabBarIcon: ({ focused }) => getTabBarIcon(focused ? 'compass' : 'compass-outline', focused),
          tabBarTestID: 'tab-home',
        }}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{
          tabBarIcon: ({ focused }) => getTabBarIcon(focused ? 'receipt' : 'receipt-outline', focused),
          tabBarTestID: 'tab-orders',
        }}
      />
      <Tab.Screen
        name="Scan"
        component={ScanScreen}
        options={{
          tabBarIcon: ({ focused }) => getTabBarIcon(focused ? 'qr-code' : 'qr-code-outline', focused),
          tabBarTestID: 'tab-scan',
        }}
      />
      <Tab.Screen
        name="Bookings"
        component={BookingsScreen}
        options={{
          tabBarIcon: ({ focused }) => getTabBarIcon(focused ? 'calendar' : 'calendar-outline', focused),
          tabBarTestID: 'tab-bookings',
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => getTabBarIcon(focused ? 'person' : 'person-outline', focused),
          tabBarTestID: 'tab-profile',
        }}
      />
    </Tab.Navigator>
  );
}

