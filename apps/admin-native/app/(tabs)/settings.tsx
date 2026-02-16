import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useNativeAuth } from '@mot/auth/native';
import Constants from 'expo-constants';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface SettingItem {
  id: string;
  icon: IconName;
  label: string;
  description?: string;
  onPress: () => void;
  danger?: boolean;
}

interface SettingSection {
  title: string;
  items: SettingItem[];
}

export default function SettingsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { user, logout } = useNativeAuth();

  const appVersion = Constants.expoConfig?.version || '1.0.0';

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const sections: SettingSection[] = [
    {
      title: 'Account',
      items: [
        {
          id: 'profile',
          icon: 'person-outline',
          label: 'Profile Settings',
          description: 'Update your admin profile',
          onPress: () => Alert.alert('Coming Soon', 'Profile settings coming soon'),
        },
        {
          id: 'security',
          icon: 'shield-checkmark-outline',
          label: 'Security',
          description: 'Password and 2FA settings',
          onPress: () => Alert.alert('Coming Soon', 'Security settings coming soon'),
        },
      ],
    },
    {
      title: 'Platform',
      items: [
        {
          id: 'notifications',
          icon: 'notifications-outline',
          label: 'Notifications',
          description: 'Configure admin notifications',
          onPress: () => Alert.alert('Coming Soon', 'Notification settings coming soon'),
        },
        {
          id: 'appearance',
          icon: 'color-palette-outline',
          label: 'Appearance',
          description: 'Theme and display settings',
          onPress: () => Alert.alert('Coming Soon', 'Appearance settings coming soon'),
        },
        {
          id: 'system',
          icon: 'settings-outline',
          label: 'System Configuration',
          description: 'Platform-wide settings',
          onPress: () => Alert.alert('Coming Soon', 'System configuration coming soon'),
        },
      ],
    },
    {
      title: 'Support',
      items: [
        {
          id: 'help',
          icon: 'help-circle-outline',
          label: 'Help Center',
          description: 'FAQs and documentation',
          onPress: () => Alert.alert('Help', 'Visit docs.mot.com for documentation'),
        },
        {
          id: 'logs',
          icon: 'document-text-outline',
          label: 'Audit Logs',
          description: 'View admin activity logs',
          onPress: () => Alert.alert('Coming Soon', 'Audit logs coming soon'),
        },
      ],
    },
    {
      title: 'Danger Zone',
      items: [
        {
          id: 'logout',
          icon: 'log-out-outline',
          label: 'Logout',
          description: 'Sign out of admin account',
          onPress: handleLogout,
          danger: true,
        },
      ],
    },
  ];

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="px-4 pt-4 pb-6">
          <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Settings</Text>
        </View>

        {/* Admin Profile Card */}
        <View className={`mx-4 mb-6 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
          <View className="flex-row items-center">
            <View className="w-14 h-14 rounded-full bg-blue-500 items-center justify-center">
              <Ionicons name="shield-checkmark" size={28} color="white" />
            </View>
            <View className="ml-4 flex-1">
              <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {user?.name || 'Admin'}
              </Text>
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {user?.email || 'admin@mot.com'}
              </Text>
              <View className="flex-row items-center mt-1">
                <View className="bg-blue-100 px-2 py-0.5 rounded-full">
                  <Text className="text-blue-700 text-xs font-medium capitalize">
                    {user?.role?.replace('_', ' ') || 'Admin'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Settings Sections */}
        {sections.map((section) => (
          <View key={section.title} className="mb-6">
            <Text className={`px-4 mb-2 text-xs font-semibold uppercase ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              {section.title}
            </Text>
            <View className={`mx-4 rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
              {section.items.map((item, index) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={item.onPress}
                  className={`flex-row items-center p-4 ${
                    index < section.items.length - 1
                      ? isDark
                        ? 'border-b border-slate-700'
                        : 'border-b border-slate-100'
                      : ''
                  }`}
                >
                  <View className={`w-10 h-10 rounded-xl items-center justify-center ${
                    item.danger ? 'bg-red-100' : isDark ? 'bg-slate-700' : 'bg-slate-100'
                  }`}>
                    <Ionicons
                      name={item.icon}
                      size={20}
                      color={item.danger ? '#EF4444' : isDark ? '#94A3B8' : '#64748B'}
                    />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className={`font-medium ${
                      item.danger ? 'text-red-500' : isDark ? 'text-white' : 'text-slate-900'
                    }`}>
                      {item.label}
                    </Text>
                    {item.description && (
                      <Text className={`text-xs mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        {item.description}
                      </Text>
                    )}
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={isDark ? '#64748B' : '#94A3B8'}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* App Version */}
        <View className="px-4 py-6 items-center">
          <Text className={`text-xs ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
            MOT Admin v{appVersion}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

