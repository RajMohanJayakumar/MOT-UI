import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useColorScheme, Platform } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import DashboardScreen from '../screens/tabs/DashboardScreen';
import OrdersScreen from '../screens/tabs/OrdersScreen';
import QueueScreen from '../screens/tabs/QueueScreen';
import MenuScreen from '../screens/tabs/MenuScreen';
import SettingsScreen from '../screens/tabs/SettingsScreen';

export type MainTabParamList = {
  Dashboard: undefined;
  Orders: undefined;
  Queue: undefined;
  Menu: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const getTabBarIcon = (name: string, focused: boolean) => {
    return (
      <Icon
        name={name}
        size={24}
        color={focused
          ? (isDark ? '#60A5FA' : '#3B82F6')
          : (isDark ? '#64748B' : '#94A3B8')
        }
      />
    );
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
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ focused }) => getTabBarIcon(focused ? 'grid' : 'grid-outline', focused),
          tabBarTestID: 'tab-dashboard',
        }}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{
          title: 'Orders',
          tabBarIcon: ({ focused }) => getTabBarIcon(focused ? 'receipt' : 'receipt-outline', focused),
          tabBarTestID: 'tab-orders',
        }}
      />
      <Tab.Screen
        name="Queue"
        component={QueueScreen}
        options={{
          title: 'Queue',
          tabBarIcon: ({ focused }) => getTabBarIcon(focused ? 'people' : 'people-outline', focused),
          tabBarTestID: 'tab-queue',
        }}
      />
      <Tab.Screen
        name="Menu"
        component={MenuScreen}
        options={{
          title: 'Menu',
          tabBarIcon: ({ focused }) => getTabBarIcon(focused ? 'restaurant' : 'restaurant-outline', focused),
          tabBarTestID: 'tab-menu',
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: 'Settings',
          tabBarIcon: ({ focused }) => getTabBarIcon(focused ? 'settings' : 'settings-outline', focused),
          tabBarTestID: 'tab-settings',
        }}
      />
    </Tab.Navigator>
  );
}

