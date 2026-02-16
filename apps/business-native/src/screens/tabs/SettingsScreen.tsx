import React, { useState } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNativeAuth } from '@mot/auth/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type SettingsSection = 'main' | 'profile' | 'notifications' | 'business';

interface BusinessProfile {
  id: number;
  name: string;
  description?: string;
  phone?: string;
  email?: string;
  address?: string;
}

interface NotificationSettings {
  order_notifications: boolean;
  queue_notifications: boolean;
  message_notifications: boolean;
  email_notifications: boolean;
  push_notifications: boolean;
  sound_enabled: boolean;
}

// Native settings service
const nativeSettingsService = {
  async getBusinessProfile(businessId: number): Promise<BusinessProfile> {
    return nativeApiClient.get<BusinessProfile>(`/business/${businessId}`);
  },
  async updateBusinessProfile(businessId: number, data: Partial<BusinessProfile>): Promise<BusinessProfile> {
    return nativeApiClient.put<BusinessProfile>(`/business/${businessId}`, data);
  },
  async getNotificationSettings(): Promise<NotificationSettings> {
    return nativeApiClient.get<NotificationSettings>('/user/notification-settings');
  },
  async updateNotificationSettings(settings: Partial<NotificationSettings>): Promise<NotificationSettings> {
    return nativeApiClient.put<NotificationSettings>('/user/notification-settings', settings);
  },
};

export default function SettingsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { logout, user, businessId: authBusinessId } = useNativeAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const queryClient = useQueryClient();

  const businessId = authBusinessId || 0;
  const [activeSection, setActiveSection] = useState<SettingsSection>('main');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editField, setEditField] = useState<{ key: string; value: string; label: string } | null>(null);

  // Fetch business profile
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['business-profile', businessId],
    queryFn: () => nativeSettingsService.getBusinessProfile(businessId),
    enabled: !!businessId && activeSection === 'profile',
  });

  // Fetch notification settings
  const { data: notifSettings } = useQuery({
    queryKey: ['notification-settings'],
    queryFn: () => nativeSettingsService.getNotificationSettings(),
    enabled: activeSection === 'notifications',
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: (data: Partial<BusinessProfile>) => nativeSettingsService.updateBusinessProfile(businessId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-profile'] });
      setShowEditModal(false);
      Alert.alert('Success', 'Profile updated');
    },
    onError: () => Alert.alert('Error', 'Failed to update profile'),
  });

  // Update notification settings mutation
  const updateNotifMutation = useMutation({
    mutationFn: (settings: Partial<NotificationSettings>) => nativeSettingsService.updateNotificationSettings(settings),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notification-settings'] }),
    onError: () => Alert.alert('Error', 'Failed to update settings'),
  });

  const openEditModal = (key: string, value: string, label: string) => {
    setEditField({ key, value, label });
    setShowEditModal(true);
  };

  const handleSaveEdit = () => {
    if (editField) {
      updateProfileMutation.mutate({ [editField.key]: editField.value });
    }
  };

  const toggleNotification = (key: keyof NotificationSettings, value: boolean) => {
    updateNotifMutation.mutate({ [key]: value });
  };

  // Main settings items
  const mainSettingsItems = [
    { icon: 'storefront-outline', label: 'Business Profile', onPress: () => setActiveSection('profile') },
    { icon: 'notifications-outline', label: 'Notifications', onPress: () => setActiveSection('notifications') },
    { icon: 'print-outline', label: 'Printer Settings', onPress: () => navigation.navigate('Printer') },
    { icon: 'language-outline', label: 'Language', onPress: () => Alert.alert('Language', 'Coming soon') },
    { icon: 'cash-outline', label: 'Currency', onPress: () => Alert.alert('Currency', 'Coming soon') },
    { icon: 'help-circle-outline', label: 'Help & Support', onPress: () => Alert.alert('Support', 'Contact support@motapp.com') },
    { icon: 'information-circle-outline', label: 'About', onPress: () => Alert.alert('About', 'MOT Business App v1.0.0') },
  ];

  // Render section header with back button
  const renderSectionHeader = (title: string) => (
    <View className="flex-row items-center px-4 pt-4 pb-2">
      <TouchableOpacity onPress={() => setActiveSection('main')} className="mr-3">
        <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#0F172A'} />
      </TouchableOpacity>
      <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</Text>
    </View>
  );

  // Render main settings
  const renderMainSettings = () => (
    <>
      <View className="px-4 pt-4 pb-2">
        <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Settings</Text>
      </View>
      <ScrollView className="flex-1 px-4">
        {/* User Info Card */}
        <View className={`mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <View className="flex-row items-center">
            <View className="w-14 h-14 rounded-full bg-blue-500 items-center justify-center">
              <Text className="text-white text-xl font-bold">{user?.name?.charAt(0) || 'B'}</Text>
            </View>
            <View className="ml-4">
              <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {user?.name || 'Business User'}
              </Text>
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{user?.email}</Text>
            </View>
          </View>
        </View>

        {/* Settings List */}
        <View className={`mt-4 rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          {mainSettingsItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              onPress={item.onPress}
              className={`flex-row items-center px-4 py-4 ${
                index < mainSettingsItems.length - 1 ? (isDark ? 'border-b border-slate-700' : 'border-b border-slate-200') : ''
              }`}
            >
              <Icon name={item.icon} size={22} color={isDark ? '#94A3B8' : '#64748B'} />
              <Text className={`flex-1 ml-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.label}</Text>
              <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          testID="settings-logout-button"
          onPress={logout}
          className="mt-6 mb-8 bg-red-500 py-4 rounded-xl flex-row items-center justify-center"
        >
          <Icon name="log-out-outline" size={20} color="white" />
          <Text className="text-white font-semibold ml-2">Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </>
  );

  // Render profile settings
  const renderProfileSettings = () => (
    <>
      {renderSectionHeader('Business Profile')}
      <ScrollView className="flex-1 px-4">
        {profileLoading ? (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#3B82F6" />
          </View>
        ) : profile ? (
          <View className={`mt-4 rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            {[
              { key: 'name', label: 'Business Name', value: profile.name },
              { key: 'description', label: 'Description', value: profile.description || 'Not set' },
              { key: 'phone', label: 'Phone', value: profile.phone || 'Not set' },
              { key: 'email', label: 'Email', value: profile.email || 'Not set' },
              { key: 'address', label: 'Address', value: profile.address || 'Not set' },
            ].map((item, index, arr) => (
              <TouchableOpacity
                key={item.key}
                onPress={() => openEditModal(item.key, item.value === 'Not set' ? '' : item.value, item.label)}
                className={`px-4 py-4 ${index < arr.length - 1 ? (isDark ? 'border-b border-slate-700' : 'border-b border-slate-200') : ''}`}
              >
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.label}</Text>
                <View className="flex-row items-center justify-between mt-1">
                  <Text className={`flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`} numberOfLines={1}>
                    {item.value}
                  </Text>
                  <Icon name="pencil" size={16} color="#3B82F6" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View className="py-12 items-center">
            <Icon name="alert-circle" size={48} color="#EF4444" />
            <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Failed to load profile</Text>
          </View>
        )}
      </ScrollView>
    </>
  );

  // Render notification settings
  const renderNotificationSettings = () => (
    <>
      {renderSectionHeader('Notifications')}
      <ScrollView className="flex-1 px-4">
        <View className={`mt-4 rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          {[
            { key: 'order_notifications', label: 'Order Notifications', desc: 'Get notified about new orders' },
            { key: 'queue_notifications', label: 'Queue Notifications', desc: 'Get notified when customers join queue' },
            { key: 'message_notifications', label: 'Message Notifications', desc: 'Get notified about new messages' },
            { key: 'push_notifications', label: 'Push Notifications', desc: 'Enable push notifications' },
            { key: 'email_notifications', label: 'Email Notifications', desc: 'Receive email alerts' },
            { key: 'sound_enabled', label: 'Sound', desc: 'Play sound for notifications' },
          ].map((item, index, arr) => (
            <View
              key={item.key}
              className={`flex-row items-center justify-between px-4 py-4 ${
                index < arr.length - 1 ? (isDark ? 'border-b border-slate-700' : 'border-b border-slate-200') : ''
              }`}
            >
              <View className="flex-1 mr-4">
                <Text className={`${isDark ? 'text-white' : 'text-slate-900'}`}>{item.label}</Text>
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.desc}</Text>
              </View>
              <Switch
                value={notifSettings?.[item.key as keyof NotificationSettings] ?? true}
                onValueChange={(value) => toggleNotification(item.key as keyof NotificationSettings, value)}
                trackColor={{ false: '#767577', true: '#3B82F6' }}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </>
  );

  return (
    <SafeAreaView testID="settings-screen" className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {activeSection === 'main' && renderMainSettings()}
      {activeSection === 'profile' && renderProfileSettings()}
      {activeSection === 'notifications' && renderNotificationSettings()}

      {/* Edit Modal */}
      <Modal visible={showEditModal} transparent animationType="slide">
        <View className="flex-1 bg-black/50 justify-end">
          <View className={`rounded-t-3xl p-6 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <View className="flex-row items-center justify-between mb-6">
              <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Edit {editField?.label}
              </Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>

            <TextInput
              value={editField?.value || ''}
              onChangeText={(text) => editField && setEditField({ ...editField, value: text })}
              placeholder={`Enter ${editField?.label?.toLowerCase()}`}
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              multiline={editField?.key === 'description' || editField?.key === 'address'}
              className={`p-4 rounded-xl mb-6 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              style={editField?.key === 'description' || editField?.key === 'address' ? { minHeight: 100, textAlignVertical: 'top' } : {}}
            />

            <TouchableOpacity
              onPress={handleSaveEdit}
              disabled={updateProfileMutation.isPending}
              className={`py-4 rounded-xl items-center ${updateProfileMutation.isPending ? 'bg-blue-300' : 'bg-blue-500'}`}
            >
              {updateProfileMutation.isPending ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-semibold text-lg">Save</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

