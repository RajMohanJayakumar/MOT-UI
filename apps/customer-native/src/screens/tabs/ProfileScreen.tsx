import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  useColorScheme,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Image,
  Alert,
  Switch,
  TextInput,
  Modal,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNativeAuth } from '@mot/auth/native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
// Note: react-native-image-picker must be installed: npm install react-native-image-picker
// For now, we'll use a simple file selection approach
let launchImageLibrary: any;
try {
  launchImageLibrary = require('react-native-image-picker').launchImageLibrary;
} catch {
  launchImageLibrary = null;
}

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Types
type FavoriteEntityType = 'business' | 'item' | 'service' | 'product';
type TabType = 'all' | FavoriteEntityType;
type ProfileSection = 'main' | 'favorites' | 'feedback' | 'messages' | 'settings' | 'rewards';

// Customer profile types
interface CustomerProfile {
  id: number;
  name: string;
  email: string;
  phone_number?: string;
  profile_image_url?: string;
}

// Loyalty types
interface CustomerLoyalty {
  id: number;
  customer_id: number;
  program_id: number;
  points_balance: number;
  lifetime_points: number;
  tier?: string;
  joined_at: string;
  last_activity?: string;
}

interface Favorite {
  id: number;
  user_id: number;
  entity_type: FavoriteEntityType;
  entity_id: number;
  entity_name?: string;
  entity_image?: string;
  business_name?: string;
  category?: string;
  price?: number;
  rating?: number;
  notes?: string;
  tags?: string[];
  created_at: string;
}

interface FavoriteStats {
  total_favorites: number;
  business_favorites: number;
  item_favorites: number;
  service_favorites: number;
  product_favorites: number;
}

interface FeedbackItem {
  id: number;
  feedback_type: string;
  subject: string;
  message: string;
  overall_rating?: number;
  status: string;
  business_name?: string;
  created_at: string;
  responses?: any[];
}

interface Conversation {
  id: number;
  type: 'support' | 'business';
  conversation_type?: 'support' | 'booking' | 'order' | 'general';
  other_party_name: string;
  other_party_avatar?: string;
  last_message?: string;
  last_message_at?: string;
  unread_count: number;
  subject?: string;
  status?: 'active' | 'closed' | 'archived';
  business_id?: number;
  admin_id?: number;
  business_name?: string;
}

interface ChatMessage {
  id: number;
  conversation_id: number;
  sender_type: 'business' | 'customer' | 'admin';
  sender_id: number;
  message_text: string;
  message_type: 'text' | 'image' | 'file' | 'system';
  file_url?: string;
  file_name?: string;
  is_read: boolean;
  is_edited: boolean;
  is_deleted: boolean;
  created_at: string;
  reactions?: Record<string, { emoji: string; count: number }>;
}

interface QuickReply {
  id: string;
  title: string;
  message: string;
}

type ConversationFilter = 'all' | 'support' | 'business';
type MessagesMode = 'list' | 'chat';

interface NotificationPreferences {
  email_notifications: boolean;
  sms_notifications: boolean;
  push_notifications: boolean;
  order_updates: boolean;
  promotional: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
}

interface SavedLocation {
  id: number;
  user_id: number;
  label: 'home' | 'work' | 'other';
  name: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
  created_at: string;
}

interface PaymentMethod {
  id: number;
  type: 'card' | 'upi';
  last_four?: string;
  card_brand?: string;
  upi_id?: string;
  expiry_month?: number;
  expiry_year?: number;
  is_default: boolean;
  created_at: string;
}

interface LanguageOption {
  id?: number;
  code: string;
  name: string;
  native_name: string;
  is_active: boolean;
  is_default: boolean;
  language_code?: string;
}

interface TwoFASettings {
  is_enabled: boolean;
  method?: 'authenticator' | 'sms' | 'email';
  enabled_at?: string;
}

interface TrustedDevice {
  id: number;
  device_name: string;
  browser?: string;
  os?: string;
  ip_address?: string;
  last_used_at: string;
  is_current: boolean;
}

type SettingsMode = 'main' | 'locations' | 'payments' | 'language' | '2fa' | 'devices';

// Native API services
const nativeFavoritesService = {
  async getFavorites(): Promise<Favorite[]> {
    return nativeApiClient.get<Favorite[]>('/favorites');
  },
  async getFavoritesByType(type: FavoriteEntityType): Promise<Favorite[]> {
    return nativeApiClient.get<Favorite[]>(`/favorites/${type}`);
  },
  async removeFavorite(type: FavoriteEntityType, entityId: number): Promise<void> {
    await nativeApiClient.delete(`/favorites/${type}/${entityId}`);
  },
  async getFavoriteStats(): Promise<FavoriteStats> {
    return nativeApiClient.get<FavoriteStats>('/favorites/stats');
  },
};

const nativeFeedbackService = {
  async getMyFeedback(): Promise<{ data: FeedbackItem[] }> {
    return nativeApiClient.get<{ data: FeedbackItem[] }>('/feedback/my');
  },
};

const nativeChatService = {
  async getConversations(filter?: ConversationFilter): Promise<Conversation[]> {
    const result = await nativeApiClient.get<{ conversations: Conversation[] }>('/chat/conversations', {
      params: { status: 'active' }
    });
    const convs = result.conversations || [];
    if (!filter || filter === 'all') return convs;
    if (filter === 'support') return convs.filter(c => c.conversation_type === 'support' || c.admin_id);
    if (filter === 'business') return convs.filter(c => c.conversation_type !== 'support' && !c.admin_id && c.business_id);
    return convs;
  },
  async getMessages(conversationId: number): Promise<ChatMessage[]> {
    const result = await nativeApiClient.get<{ messages: ChatMessage[] }>(`/chat/conversations/${conversationId}/messages`);
    return result.messages || [];
  },
  async sendMessage(data: { conversation_id: number; message_text: string; message_type?: string }): Promise<ChatMessage> {
    return nativeApiClient.post<ChatMessage>('/chat/messages', {
      conversation_id: data.conversation_id,
      message_text: data.message_text,
      message_type: data.message_type || 'text',
      sender_type: 'customer',
    });
  },
  async createConversation(data: { subject: string; business_id?: number }): Promise<Conversation> {
    const result = await nativeApiClient.post<Conversation>('/chat/conversations', {
      business_id: data.business_id || 1, // Default business ID for help center
      subject: data.subject,
      status: 'active',
      priority: 'medium',
      conversation_type: data.business_id ? 'general' : 'support',
    });
    return result;
  },
  async markAsRead(conversationId: number, messageIds: number[]): Promise<void> {
    await nativeApiClient.post('/chat/messages/mark-read', {
      conversation_id: conversationId,
      message_ids: messageIds,
    });
  },
  async searchMessages(query: string): Promise<ChatMessage[]> {
    const result = await nativeApiClient.get<{ messages: ChatMessage[] }>('/chat/messages/search', {
      params: { q: query, limit: 20 }
    });
    return result.messages || [];
  },
  async getMessageTemplates(): Promise<QuickReply[]> {
    try {
      const result = await nativeApiClient.get<{ templates: { id: number; title: string; message: string }[] }>('/chat/templates', {
        params: { user_type: 'customer', include_system: true }
      });
      return (result.templates || []).map(t => ({ id: t.id.toString(), title: t.title, message: t.message }));
    } catch {
      return [
        { id: 'thanks', title: 'Thank you!', message: 'Thank you so much!' },
        { id: 'ok', title: 'Okay', message: 'Okay, got it!' },
        { id: 'help', title: 'Need help', message: 'I need some help with this.' },
        { id: 'later', title: 'Check later', message: "I'll check on this later, thanks!" },
      ];
    }
  },
};

const nativeSettingsService = {
  async getNotificationPreferences(): Promise<NotificationPreferences> {
    return nativeApiClient.get<NotificationPreferences>('/customer/notification-preferences');
  },
  async updateNotificationPreferences(prefs: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    return nativeApiClient.put<NotificationPreferences>('/customer/notification-preferences', prefs);
  },
  // Saved Locations
  async getSavedLocations(): Promise<SavedLocation[]> {
    return nativeApiClient.get<SavedLocation[]>('/customer/saved-locations');
  },
  async addSavedLocation(location: Omit<SavedLocation, 'id' | 'user_id' | 'created_at'>): Promise<SavedLocation> {
    return nativeApiClient.post<SavedLocation>('/customer/saved-locations', location);
  },
  async deleteSavedLocation(id: number): Promise<void> {
    await nativeApiClient.delete(`/customer/saved-locations/${id}`);
  },
  async setDefaultLocation(id: number): Promise<void> {
    await nativeApiClient.put(`/customer/saved-locations/${id}/default`, {});
  },
  // Payment Methods
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    return nativeApiClient.get<PaymentMethod[]>('/payment/methods');
  },
  async addPaymentMethod(method: Partial<PaymentMethod>): Promise<PaymentMethod> {
    return nativeApiClient.post<PaymentMethod>('/payment/methods', method);
  },
  async deletePaymentMethod(id: number): Promise<void> {
    await nativeApiClient.delete(`/payment/methods/${id}`);
  },
  async setDefaultPaymentMethod(id: number): Promise<void> {
    await nativeApiClient.put(`/payment/methods/${id}/default`, {});
  },
  // Languages
  async getLanguages(): Promise<LanguageOption[]> {
    return nativeApiClient.get<LanguageOption[]>('/i18n/languages');
  },
  async getUserLanguage(): Promise<{ language_id: number } | null> {
    return nativeApiClient.get<{ language_id: number } | null>('/i18n/user-preference');
  },
  async setUserLanguage(languageId: number): Promise<void> {
    await nativeApiClient.put('/i18n/user-preference', { language_id: languageId });
  },
  // 2FA
  async get2FASettings(): Promise<TwoFASettings | null> {
    return nativeApiClient.get<TwoFASettings | null>('/auth/2fa/settings');
  },
  async enable2FA(method: 'authenticator' | 'sms' | 'email'): Promise<{ qr_code?: string; secret_key?: string }> {
    return nativeApiClient.post<{ qr_code?: string; secret_key?: string }>('/auth/2fa/enable', { method });
  },
  async verify2FA(code: string): Promise<{ backup_codes?: string[] }> {
    return nativeApiClient.post<{ backup_codes?: string[] }>('/auth/2fa/verify', { otp_code: code });
  },
  async disable2FA(password?: string): Promise<void> {
    await nativeApiClient.post('/auth/2fa/disable', { password: password || '' });
  },
  // Trusted Devices
  async getTrustedDevices(): Promise<TrustedDevice[]> {
    return nativeApiClient.get<TrustedDevice[]>('/auth/trusted-devices');
  },
  async revokeDevice(id: number): Promise<void> {
    await nativeApiClient.delete(`/auth/trusted-devices/${id}`);
  },
};

// Profile service for editing profile and image upload
const nativeProfileService = {
  async getProfile(): Promise<CustomerProfile> {
    return nativeApiClient.get<CustomerProfile>('/customer/profile');
  },
  async updateProfile(data: { name?: string; phone?: string }): Promise<CustomerProfile> {
    return nativeApiClient.put<CustomerProfile>('/customer/profile', data);
  },
  async uploadProfileImage(uri: string): Promise<{ file_url: string; id: number }> {
    const formData = new FormData();
    const filename = uri.split('/').pop() || 'profile.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';
    formData.append('file', {
      uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
      name: filename,
      type,
    } as any);
    formData.append('is_public', 'true');
    return nativeApiClient.post<{ file_url: string; id: number }>('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// Loyalty service for rewards
const nativeLoyaltyService = {
  async getCustomerLoyalty(): Promise<CustomerLoyalty[]> {
    try {
      return await nativeApiClient.get<CustomerLoyalty[]>('/loyalty/my');
    } catch {
      return [];
    }
  },
  async getLoyaltyTransactions(programId?: number): Promise<any[]> {
    try {
      const params = programId ? { program_id: programId } : {};
      return await nativeApiClient.get<any[]>('/loyalty/transactions', { params });
    } catch {
      return [];
    }
  },
};

// Password service
const nativePasswordService = {
  async changePassword(data: { current_password: string; new_password: string }): Promise<void> {
    await nativeApiClient.post('/auth/password/change', data);
  },
};

// Enhanced chat service with file attachments, reactions, typing indicators
const nativeEnhancedChatService = {
  async sendFileMessage(data: {
    conversation_id: number;
    file_uri: string;
    file_name: string;
  }): Promise<ChatMessage> {
    const formData = new FormData();
    const match = /\.(\w+)$/.exec(data.file_name);
    const type = match ? `application/${match[1]}` : 'application/octet-stream';
    formData.append('file', {
      uri: Platform.OS === 'ios' ? data.file_uri.replace('file://', '') : data.file_uri,
      name: data.file_name,
      type,
    } as any);
    formData.append('conversation_id', data.conversation_id.toString());
    formData.append('message_type', 'file');
    formData.append('sender_type', 'customer');
    return nativeApiClient.post<ChatMessage>('/chat/messages', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  async addReaction(messageId: number, reactionType: string): Promise<void> {
    await nativeApiClient.post(`/chat/messages/${messageId}/reactions`, { reaction_type: reactionType });
  },
  async removeReaction(messageId: number, reactionId: number): Promise<void> {
    await nativeApiClient.delete(`/chat/messages/${messageId}/reactions/${reactionId}`);
  },
  async setTypingIndicator(conversationId: number, isTyping: boolean): Promise<void> {
    await nativeApiClient.post(`/chat/conversations/${conversationId}/typing`, { is_typing: isTyping });
  },
  async getTypingIndicators(conversationId: number): Promise<{ user_id: number; name: string }[]> {
    try {
      return await nativeApiClient.get<{ user_id: number; name: string }[]>(
        `/chat/conversations/${conversationId}/typing`
      );
    } catch {
      return [];
    }
  },
};

export default function ProfileScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { user, logout } = useNativeAuth();
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();

  const [activeSection, setActiveSection] = useState<ProfileSection>('main');
  const [activeFavoriteTab, setActiveFavoriteTab] = useState<TabType>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [settingsMode, setSettingsMode] = useState<SettingsMode>('main');
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [newLocation, setNewLocation] = useState({
    label: 'home' as 'home' | 'work' | 'other',
    name: '',
    address_line1: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
    is_default: false,
  });
  const [newPaymentMethod, setNewPaymentMethod] = useState<{ type: 'card' | 'upi'; upi_id?: string; last_four?: string; card_brand?: string; expiry_month?: number; expiry_year?: number }>({ type: 'upi' });

  // Messages/Chat state
  const [messagesMode, setMessagesMode] = useState<MessagesMode>('list');
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [conversationFilter, setConversationFilter] = useState<ConversationFilter>('all');
  const [messageText, setMessageText] = useState('');
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [newConversationSubject, setNewConversationSubject] = useState('');

  // Profile editing state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editProfileData, setEditProfileData] = useState({ name: '', phone: '' });
  const [profileImageUri, setProfileImageUri] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Security/Password state
  const [showSecuritySection, setShowSecuritySection] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState(false);

  // Chat enhancements state
  const [messageSearchQuery, setMessageSearchQuery] = useState('');
  const [isSearchingMessages, setIsSearchingMessages] = useState(false);
  const [searchResults, setSearchResults] = useState<ChatMessage[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedMessageForReaction, setSelectedMessageForReaction] = useState<number | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [typingUsers, setTypingUsers] = useState<{ user_id: number; name: string }[]>([]);

  // Fetch favorites
  const { data: allFavorites = [], isLoading: isLoadingFavorites, refetch: refetchFavorites } = useQuery({
    queryKey: ['customer', 'favorites'],
    queryFn: nativeFavoritesService.getFavorites,
    enabled: activeSection === 'favorites',
  });

  const { data: favoriteStats } = useQuery({
    queryKey: ['customer', 'favorites', 'stats'],
    queryFn: nativeFavoritesService.getFavoriteStats,
    enabled: activeSection === 'favorites',
  });

  // Fetch feedback
  const { data: feedbackData, isLoading: isLoadingFeedback, refetch: refetchFeedback } = useQuery({
    queryKey: ['customer', 'feedback'],
    queryFn: nativeFeedbackService.getMyFeedback,
    enabled: activeSection === 'feedback',
  });

  // Fetch conversations
  const { data: conversations = [], isLoading: isLoadingMessages, refetch: refetchMessages } = useQuery({
    queryKey: ['customer', 'conversations', conversationFilter],
    queryFn: () => nativeChatService.getConversations(conversationFilter),
    enabled: activeSection === 'messages',
  });

  // Fetch messages for selected conversation
  const { data: messages = [], isLoading: isLoadingChatMessages, refetch: refetchChatMessages } = useQuery({
    queryKey: ['customer', 'messages', selectedConversationId],
    queryFn: () => nativeChatService.getMessages(selectedConversationId!),
    enabled: activeSection === 'messages' && messagesMode === 'chat' && selectedConversationId !== null,
  });

  // Fetch quick reply templates
  const { data: quickReplies = [] } = useQuery({
    queryKey: ['customer', 'chat-templates'],
    queryFn: nativeChatService.getMessageTemplates,
    enabled: activeSection === 'messages' && messagesMode === 'chat',
  });

  // Fetch notification preferences
  const { data: notifPrefs, isLoading: isLoadingSettings, refetch: refetchSettings } = useQuery({
    queryKey: ['customer', 'notification-preferences'],
    queryFn: nativeSettingsService.getNotificationPreferences,
    enabled: activeSection === 'settings',
  });

  // Fetch saved locations
  const { data: savedLocations = [], isLoading: isLoadingLocations, refetch: refetchLocations } = useQuery({
    queryKey: ['customer', 'saved-locations'],
    queryFn: nativeSettingsService.getSavedLocations,
    enabled: activeSection === 'settings' && settingsMode === 'locations',
  });

  // Fetch payment methods
  const { data: paymentMethods = [], isLoading: isLoadingPayments, refetch: refetchPayments } = useQuery({
    queryKey: ['customer', 'payment-methods'],
    queryFn: nativeSettingsService.getPaymentMethods,
    enabled: activeSection === 'settings' && settingsMode === 'payments',
  });

  // Fetch languages
  const { data: languages = [], isLoading: isLoadingLanguages } = useQuery({
    queryKey: ['i18n', 'languages'],
    queryFn: nativeSettingsService.getLanguages,
    enabled: activeSection === 'settings' && settingsMode === 'language',
  });

  const { data: userLangPref } = useQuery({
    queryKey: ['i18n', 'user-preference'],
    queryFn: nativeSettingsService.getUserLanguage,
    enabled: activeSection === 'settings' && settingsMode === 'language',
  });

  // Fetch 2FA settings
  const { data: twoFASettings, isLoading: isLoading2FA, refetch: refetch2FA } = useQuery({
    queryKey: ['auth', '2fa-settings'],
    queryFn: nativeSettingsService.get2FASettings,
    enabled: activeSection === 'settings' && settingsMode === '2fa',
  });

  // Fetch trusted devices
  const { data: trustedDevices = [], isLoading: isLoadingDevices, refetch: refetchDevices } = useQuery({
    queryKey: ['auth', 'trusted-devices'],
    queryFn: nativeSettingsService.getTrustedDevices,
    enabled: activeSection === 'settings' && settingsMode === 'devices',
  });

  // Remove favorite mutation
  const removeFavoriteMutation = useMutation({
    mutationFn: ({ type, entityId }: { type: FavoriteEntityType; entityId: number }) =>
      nativeFavoritesService.removeFavorite(type, entityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'favorites'] });
    },
  });

  // Update notification preferences mutation
  const updateNotifPrefsMutation = useMutation({
    mutationFn: (prefs: Partial<NotificationPreferences>) =>
      nativeSettingsService.updateNotificationPreferences(prefs),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'notification-preferences'] });
    },
  });

  // Location mutations
  const addLocationMutation = useMutation({
    mutationFn: (location: typeof newLocation) => nativeSettingsService.addSavedLocation(location),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'saved-locations'] });
      setShowAddLocation(false);
      setNewLocation({ label: 'home', name: '', address_line1: '', city: '', state: '', postal_code: '', country: 'India', is_default: false });
      Alert.alert('Success', 'Location saved successfully');
    },
    onError: () => Alert.alert('Error', 'Failed to save location'),
  });

  const deleteLocationMutation = useMutation({
    mutationFn: (id: number) => nativeSettingsService.deleteSavedLocation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'saved-locations'] });
      Alert.alert('Success', 'Location deleted');
    },
  });

  const setDefaultLocationMutation = useMutation({
    mutationFn: (id: number) => nativeSettingsService.setDefaultLocation(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['customer', 'saved-locations'] }),
  });

  // Payment mutations
  const addPaymentMutation = useMutation({
    mutationFn: (method: typeof newPaymentMethod) => nativeSettingsService.addPaymentMethod(method),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'payment-methods'] });
      setShowAddPayment(false);
      setNewPaymentMethod({ type: 'upi' });
      Alert.alert('Success', 'Payment method added');
    },
    onError: () => Alert.alert('Error', 'Failed to add payment method'),
  });

  const deletePaymentMutation = useMutation({
    mutationFn: (id: number) => nativeSettingsService.deletePaymentMethod(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'payment-methods'] });
      Alert.alert('Success', 'Payment method removed');
    },
  });

  const setDefaultPaymentMutation = useMutation({
    mutationFn: (id: number) => nativeSettingsService.setDefaultPaymentMethod(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['customer', 'payment-methods'] }),
  });

  // Language mutation
  const setLanguageMutation = useMutation({
    mutationFn: (languageId: number) => nativeSettingsService.setUserLanguage(languageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['i18n', 'user-preference'] });
      Alert.alert('Success', 'Language preference updated');
    },
  });

  // Device mutation
  const revokeDeviceMutation = useMutation({
    mutationFn: (id: number) => nativeSettingsService.revokeDevice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'trusted-devices'] });
      Alert.alert('Success', 'Device removed');
    },
  });

  // Chat mutations
  const sendMessageMutation = useMutation({
    mutationFn: (data: { conversation_id: number; message_text: string }) => nativeChatService.sendMessage(data),
    onSuccess: () => {
      setMessageText('');
      queryClient.invalidateQueries({ queryKey: ['customer', 'messages', selectedConversationId] });
      queryClient.invalidateQueries({ queryKey: ['customer', 'conversations'] });
    },
    onError: () => Alert.alert('Error', 'Failed to send message'),
  });

  const createConversationMutation = useMutation({
    mutationFn: (data: { subject: string; business_id?: number }) => nativeChatService.createConversation(data),
    onSuccess: (conversation) => {
      setShowNewConversation(false);
      setNewConversationSubject('');
      setSelectedConversationId(conversation.id);
      setMessagesMode('chat');
      queryClient.invalidateQueries({ queryKey: ['customer', 'conversations'] });
    },
    onError: () => Alert.alert('Error', 'Failed to create conversation'),
  });

  const markAsReadMutation = useMutation({
    mutationFn: (data: { conversationId: number; messageIds: number[] }) => nativeChatService.markAsRead(data.conversationId, data.messageIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['customer', 'conversations'] }),
  });

  // Fetch customer loyalty data
  const { data: loyaltyData = [], isLoading: isLoadingLoyalty } = useQuery({
    queryKey: ['customer', 'loyalty'],
    queryFn: nativeLoyaltyService.getCustomerLoyalty,
    enabled: activeSection === 'rewards',
  });

  // Profile update mutation
  const updateProfileMutation = useMutation({
    mutationFn: (data: { name?: string; phone?: string }) => nativeProfileService.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'profile'] });
      setIsEditingProfile(false);
      Alert.alert('Success', 'Profile updated successfully');
    },
    onError: () => Alert.alert('Error', 'Failed to update profile'),
  });

  // Password change mutation
  const changePasswordMutation = useMutation({
    mutationFn: (data: { current_password: string; new_password: string }) =>
      nativePasswordService.changePassword(data),
    onSuccess: () => {
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setShowSecuritySection(false);
      Alert.alert('Success', 'Password changed successfully');
    },
    onError: () => Alert.alert('Error', 'Failed to change password. Please check your current password.'),
  });

  // Reaction mutation
  const addReactionMutation = useMutation({
    mutationFn: (data: { messageId: number; reactionType: string }) =>
      nativeEnhancedChatService.addReaction(data.messageId, data.reactionType),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'messages', selectedConversationId] });
      setSelectedMessageForReaction(null);
      setShowEmojiPicker(false);
    },
  });

  // Profile editing handlers
  const handleStartEditProfile = () => {
    setEditProfileData({
      name: user?.name || '',
      phone: user?.phone_number || '',
    });
    setIsEditingProfile(true);
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate(editProfileData);
  };

  const handleImagePick = async () => {
    if (!launchImageLibrary) {
      Alert.alert('Info', 'Image picker is not available. Please install react-native-image-picker.');
      return;
    }
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 800,
        maxHeight: 800,
      });
      if (result.assets && result.assets[0]?.uri) {
        setIsUploadingImage(true);
        try {
          const response = await nativeProfileService.uploadProfileImage(result.assets[0].uri);
          setProfileImageUri(response.file_url);
          Alert.alert('Success', 'Profile image uploaded');
        } catch {
          Alert.alert('Error', 'Failed to upload image');
        } finally {
          setIsUploadingImage(false);
        }
      }
    } catch {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  // Password change handler
  const handleChangePassword = () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (passwordData.newPassword.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }
    changePasswordMutation.mutate({
      current_password: passwordData.currentPassword,
      new_password: passwordData.newPassword,
    });
  };

  // Message search handler
  const handleMessageSearch = async () => {
    if (!messageSearchQuery.trim() || !selectedConversationId) return;
    setIsSearchingMessages(true);
    try {
      const results = await nativeChatService.searchMessages(messageSearchQuery);
      setSearchResults(results);
    } catch {
      Alert.alert('Error', 'Search failed');
    } finally {
      setIsSearchingMessages(false);
    }
  };

  // Typing indicator handler
  const handleTypingIndicator = (text: string) => {
    setMessageText(text);
    if (!selectedConversationId) return;
    // Debounce typing indicator
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    nativeEnhancedChatService.setTypingIndicator(selectedConversationId, true).catch(() => {});
    typingTimeoutRef.current = setTimeout(() => {
      if (selectedConversationId) {
        nativeEnhancedChatService.setTypingIndicator(selectedConversationId, false).catch(() => {});
      }
    }, 3000);
  };

  // Fetch typing indicators periodically
  useEffect(() => {
    if (activeSection !== 'messages' || messagesMode !== 'chat' || !selectedConversationId) return;
    const interval = setInterval(async () => {
      try {
        const users = await nativeEnhancedChatService.getTypingIndicators(selectedConversationId);
        setTypingUsers(users);
      } catch {
        setTypingUsers([]);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [activeSection, messagesMode, selectedConversationId]);

  const handleLogout = async () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
          } catch (error) {
            console.error('Logout failed:', error);
          }
        },
      },
    ]);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    switch (activeSection) {
      case 'favorites':
        await refetchFavorites();
        break;
      case 'feedback':
        await refetchFeedback();
        break;
      case 'messages':
        if (messagesMode === 'chat' && selectedConversationId) {
          await refetchChatMessages();
        } else {
          await refetchMessages();
        }
        break;
      case 'settings':
        await refetchSettings();
        if (settingsMode === 'locations') await refetchLocations();
        else if (settingsMode === 'payments') await refetchPayments();
        else if (settingsMode === '2fa') await refetch2FA();
        else if (settingsMode === 'devices') await refetchDevices();
        break;
    }
    setRefreshing(false);
  }, [activeSection, settingsMode, messagesMode, selectedConversationId, refetchFavorites, refetchFeedback, refetchMessages, refetchChatMessages, refetchSettings, refetchLocations, refetchPayments, refetch2FA, refetchDevices]);

  const handleRemoveFavorite = (type: FavoriteEntityType, entityId: number) => {
    Alert.alert('Remove Favorite', 'Are you sure you want to remove this from favorites?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => removeFavoriteMutation.mutate({ type, entityId }),
      },
    ]);
  };

  const getCurrentFavorites = () => {
    if (activeFavoriteTab === 'all') return allFavorites;
    return allFavorites.filter(f => f.entity_type === activeFavoriteTab);
  };

  const feedbackItems = feedbackData?.data || [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return isDark ? 'bg-emerald-900' : 'bg-emerald-100';
      case 'in_review': return isDark ? 'bg-blue-900' : 'bg-blue-100';
      case 'pending': return isDark ? 'bg-amber-900' : 'bg-amber-100';
      default: return isDark ? 'bg-slate-700' : 'bg-slate-100';
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  // Header with back button for sub-sections
  const handleHeaderBack = () => {
    // For messages, handle chat mode navigation
    if (activeSection === 'messages' && messagesMode === 'chat') {
      setMessagesMode('list');
      setSelectedConversationId(null);
      return;
    }
    setActiveSection('main');
    // Reset messages state when leaving messages section
    if (activeSection === 'messages') {
      setMessagesMode('list');
      setSelectedConversationId(null);
      setConversationFilter('all');
    }
  };

  const renderHeader = () => {
    // Don't show header when in chat mode (it has its own header)
    if (activeSection === 'messages' && messagesMode === 'chat') {
      return null;
    }

    return (
      <View className="px-4 pt-2 pb-4 flex-row items-center">
        {activeSection !== 'main' && (
          <TouchableOpacity
            onPress={handleHeaderBack}
            className="mr-3 p-2"
            testID="profile-back-button"
          >
            <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1e293b'} />
          </TouchableOpacity>
        )}
        <Text className={`text-2xl font-bold flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          {activeSection === 'main' && 'Profile'}
          {activeSection === 'favorites' && 'My Favorites'}
          {activeSection === 'feedback' && 'My Feedback'}
          {activeSection === 'messages' && 'Messages'}
          {activeSection === 'settings' && 'Settings'}
          {activeSection === 'rewards' && 'My Rewards'}
        </Text>
      </View>
    );
  };

  // Main profile section
  const renderMainSection = () => (
    <View className="flex-1 px-4">
      {/* Profile Header with Edit/Image Upload */}
      <View className="items-center py-6">
        <TouchableOpacity testID="profile-image-button" onPress={handleImagePick} disabled={isUploadingImage}>
          <View className={`w-24 h-24 rounded-full items-center justify-center ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
            {profileImageUri ? (
              <Image
                source={{ uri: profileImageUri }}
                className="w-24 h-24 rounded-full"
              />
            ) : (
              <Icon name="person" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
            )}
            {isUploadingImage && (
              <View className="absolute inset-0 bg-black/50 rounded-full items-center justify-center">
                <ActivityIndicator color="white" />
              </View>
            )}
          </View>
          <View className="absolute bottom-0 right-0 bg-blue-500 rounded-full p-2">
            <Icon name="camera" size={16} color="white" />
          </View>
        </TouchableOpacity>

        {isEditingProfile ? (
          <View className="w-full mt-4 space-y-3">
            <TextInput
              testID="profile-name-input"
              value={editProfileData.name}
              onChangeText={(text) => setEditProfileData(prev => ({ ...prev, name: text }))}
              placeholder="Your name"
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              className={`px-4 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
            />
            <TextInput
              testID="profile-phone-input"
              value={editProfileData.phone}
              onChangeText={(text) => setEditProfileData(prev => ({ ...prev, phone: text }))}
              placeholder="Phone number"
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              keyboardType="phone-pad"
              className={`px-4 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
            />
            <View className="flex-row space-x-2 mt-2">
              <TouchableOpacity
                testID="profile-cancel-edit-button"
                onPress={() => setIsEditingProfile(false)}
                className={`flex-1 py-3 rounded-lg items-center ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}
              >
                <Text className={isDark ? 'text-white' : 'text-slate-900'}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="profile-save-button"
                onPress={handleSaveProfile}
                disabled={updateProfileMutation.isPending}
                className="flex-1 py-3 rounded-lg items-center bg-blue-500"
              >
                <Text className="text-white font-semibold">
                  {updateProfileMutation.isPending ? 'Saving...' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <Text className={`text-xl font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {user?.name || 'Guest'}
            </Text>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {user?.email || 'Not logged in'}
            </Text>
            {user?.phone_number && (
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {user.phone_number}
              </Text>
            )}
            <TouchableOpacity
              testID="profile-edit-button"
              onPress={handleStartEditProfile}
              className="mt-2 px-4 py-2 bg-blue-500 rounded-full"
            >
              <Text className="text-white text-sm font-medium">Edit Profile</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Quick Actions - Updated with Rewards */}
      <View className="flex-row justify-around mb-6">
        <TouchableOpacity
          className={`items-center p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
          onPress={() => setActiveSection('favorites')}
          testID="profile-favorites-quick"
        >
          <Icon name="heart" size={28} color="#EF4444" />
          <Text className={`text-xs mt-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Favorites</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`items-center p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
          onPress={() => setActiveSection('rewards')}
          testID="profile-rewards-quick"
        >
          <Icon name="gift" size={28} color="#F59E0B" />
          <Text className={`text-xs mt-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Rewards</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`items-center p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
          onPress={() => setActiveSection('messages')}
          testID="profile-messages-quick"
        >
          <Icon name="mail" size={28} color="#10B981" />
          <Text className={`text-xs mt-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Messages</Text>
        </TouchableOpacity>
      </View>

      {/* Menu Items */}
      <View className={`rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
        <TouchableOpacity
          testID="profile-favorites-button"
          className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
          onPress={() => setActiveSection('favorites')}
        >
          <Icon name="heart-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
          <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>My Favorites</Text>
          <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
        </TouchableOpacity>
        <TouchableOpacity
          testID="profile-feedback-button"
          className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
          onPress={() => setActiveSection('feedback')}
        >
          <Icon name="chatbubble-ellipses-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
          <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>My Feedback</Text>
          <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
        </TouchableOpacity>
        <TouchableOpacity
          testID="profile-rewards-button"
          className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
          onPress={() => setActiveSection('rewards')}
        >
          <Icon name="gift-outline" size={24} color="#F59E0B" />
          <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>My Rewards</Text>
          <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
        </TouchableOpacity>
        <TouchableOpacity
          testID="profile-security-button"
          className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
          onPress={() => setShowSecuritySection(true)}
        >
          <Icon name="lock-closed-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
          <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Change Password</Text>
          <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
        </TouchableOpacity>
        <TouchableOpacity
          testID="profile-messages-button"
          className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
          onPress={() => setActiveSection('messages')}
        >
          <Icon name="mail-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
          <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Messages</Text>
          {conversations.filter(c => c.unread_count > 0).length > 0 && (
            <View className="bg-red-500 px-2 py-0.5 rounded-full mr-2">
              <Text className="text-white text-xs font-semibold">
                {conversations.reduce((sum, c) => sum + c.unread_count, 0)}
              </Text>
            </View>
          )}
          <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
        </TouchableOpacity>
        <TouchableOpacity
          testID="profile-settings-button"
          className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
          onPress={() => setActiveSection('settings')}
        >
          <Icon name="settings-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
          <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Settings</Text>
          <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
        </TouchableOpacity>
        <TouchableOpacity
          testID="profile-help-button"
          className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
        >
          <Icon name="help-circle-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
          <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Help & Support</Text>
          <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
        </TouchableOpacity>
        <TouchableOpacity testID="profile-logout-button" className="flex-row items-center px-4 py-4" onPress={handleLogout}>
          <Icon name="log-out-outline" size={24} color="#EF4444" />
          <Text className="flex-1 ml-4 text-red-500">Log Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Favorites section
  const renderFavoritesSection = () => {
    const currentFavorites = getCurrentFavorites();
    const favoriteTabs = [
      { id: 'all' as TabType, label: 'All', icon: 'heart', count: favoriteStats?.total_favorites || 0 },
      { id: 'business' as TabType, label: 'Businesses', icon: 'storefront', count: favoriteStats?.business_favorites || 0 },
      { id: 'item' as TabType, label: 'Items', icon: 'cart', count: favoriteStats?.item_favorites || 0 },
      { id: 'service' as TabType, label: 'Services', icon: 'briefcase', count: favoriteStats?.service_favorites || 0 },
      { id: 'product' as TabType, label: 'Products', icon: 'cube', count: favoriteStats?.product_favorites || 0 },
    ];

    return (
      <View testID="profile-favorites-section" className="flex-1">
        {/* Stats */}
        {favoriteStats && (
          <View className="px-4 mb-4">
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {favoriteStats.total_favorites} {favoriteStats.total_favorites === 1 ? 'favorite' : 'favorites'}
            </Text>
          </View>
        )}

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="px-4 mb-4"
          contentContainerStyle={{ gap: 8 }}
        >
          {favoriteTabs.map(tab => (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setActiveFavoriteTab(tab.id)}
              className={`flex-row items-center px-4 py-2.5 rounded-lg ${
                activeFavoriteTab === tab.id
                  ? 'bg-blue-500'
                  : isDark ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            >
              <Icon
                name={activeFavoriteTab === tab.id ? tab.icon : `${tab.icon}-outline`}
                size={18}
                color={activeFavoriteTab === tab.id ? '#fff' : (isDark ? '#94A3B8' : '#64748B')}
              />
              <Text className={`ml-2 text-sm font-medium ${
                activeFavoriteTab === tab.id
                  ? 'text-white'
                  : isDark ? 'text-slate-300' : 'text-slate-600'
              }`}>
                {tab.label}
              </Text>
              {tab.count > 0 && (
                <View className={`ml-2 px-1.5 py-0.5 rounded-full ${
                  activeFavoriteTab === tab.id
                    ? 'bg-white/20'
                    : isDark ? 'bg-slate-700' : 'bg-slate-200'
                }`}>
                  <Text className={`text-xs font-semibold ${
                    activeFavoriteTab === tab.id
                      ? 'text-white'
                      : isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}>
                    {tab.count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Favorites Grid */}
        {isLoadingFavorites ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#3B82F6" />
          </View>
        ) : currentFavorites.length === 0 ? (
          <View className="flex-1 items-center justify-center px-8">
            <Icon name="heart-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
            <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              No {activeFavoriteTab !== 'all' ? activeFavoriteTab : ''} favorites yet
            </Text>
            <TouchableOpacity
              className="mt-4 bg-blue-500 px-6 py-3 rounded-lg"
              onPress={() => navigation.navigate('Main')}
            >
              <Text className="text-white font-semibold">Discover Businesses</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView className="flex-1 px-4">
            {currentFavorites.map(fav => (
              <TouchableOpacity
                key={fav.id}
                className={`mb-4 rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
                onPress={() => {
                  if (fav.entity_type === 'business') {
                    navigation.navigate('BusinessDetail', { id: String(fav.entity_id) });
                  }
                }}
              >
                {fav.entity_image && (
                  <Image
                    source={{ uri: fav.entity_image }}
                    className="h-32 w-full"
                    resizeMode="cover"
                  />
                )}
                <View className="p-4">
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1">
                      <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {fav.entity_name || 'Unnamed'}
                      </Text>
                      {fav.business_name && (
                        <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {fav.business_name}
                        </Text>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => handleRemoveFavorite(fav.entity_type, fav.entity_id)}
                      className="p-2"
                    >
                      <Icon name="trash-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                  <View className="flex-row items-center mt-2 gap-4">
                    {fav.price && (
                      <Text className="text-blue-500 font-semibold">₹{fav.price.toFixed(2)}</Text>
                    )}
                    {fav.rating && (
                      <View className="flex-row items-center">
                        <Icon name="star" size={14} color="#F59E0B" />
                        <Text className={`ml-1 text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                          {fav.rating.toFixed(1)}
                        </Text>
                      </View>
                    )}
                    <View className={`px-2 py-0.5 rounded ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                      <Text className={`text-xs capitalize ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {fav.entity_type}
                      </Text>
                    </View>
                  </View>
                  {fav.notes && (
                    <Text className={`text-sm mt-2 italic ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      "{fav.notes}"
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
            <View className="h-8" />
          </ScrollView>
        )}
      </View>
    );
  };

  // Rewards section
  const renderRewardsSection = () => (
    <View testID="profile-rewards-section" className="flex-1 px-4">
      {isLoadingLoyalty ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : loyaltyData.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="gift-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            No Rewards Yet
          </Text>
          <Text className={`text-sm text-center mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Start ordering from businesses to earn loyalty points and rewards!
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {loyaltyData.map((loyalty) => (
            <View
              key={loyalty.id}
              className={`mb-4 p-6 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
            >
              <View className="flex-row items-start justify-between mb-4">
                <View>
                  <Text className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Program #{loyalty.program_id}
                  </Text>
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Member since {new Date(loyalty.joined_at).toLocaleDateString()}
                  </Text>
                </View>
                {loyalty.tier && (
                  <View className="flex-row items-center bg-amber-500 px-3 py-1 rounded-full">
                    <Icon name="medal" size={14} color="white" />
                    <Text className="text-white text-sm font-medium ml-1">{loyalty.tier}</Text>
                  </View>
                )}
              </View>

              <View className="flex-row gap-4">
                <View className="flex-1 bg-blue-500/10 rounded-lg p-4 items-center">
                  <View className="flex-row items-center">
                    <Icon name="star" size={20} color="#3B82F6" />
                    <Text className="text-2xl font-bold text-blue-500 ml-1">
                      {loyalty.points_balance?.toLocaleString() || 0}
                    </Text>
                  </View>
                  <Text className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Available Points
                  </Text>
                </View>
                <View className={`flex-1 rounded-lg p-4 items-center ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                  <View className="flex-row items-center">
                    <Icon name="trending-up" size={20} color="#22C55E" />
                    <Text className={`text-2xl font-bold ml-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {loyalty.lifetime_points?.toLocaleString() || 0}
                    </Text>
                  </View>
                  <Text className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Lifetime Points
                  </Text>
                </View>
              </View>

              {loyalty.last_activity && (
                <View className={`mt-4 pt-4 border-t ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                  <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Last activity: {new Date(loyalty.last_activity).toLocaleDateString()}
                  </Text>
                </View>
              )}
            </View>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  // Security/Password Modal
  const renderSecurityModal = () => (
    <Modal
      testID="password-change-modal"
      visible={showSecuritySection}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowSecuritySection(false)}
    >
      <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
          <TouchableOpacity testID="cancel-password-change-button" onPress={() => setShowSecuritySection(false)} className="mr-3 p-2">
            <Icon name="close" size={24} color={isDark ? '#fff' : '#1e293b'} />
          </TouchableOpacity>
          <Text className={`text-xl font-bold flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Change Password
          </Text>
        </View>

        <ScrollView className="flex-1 px-4 py-6" keyboardShouldPersistTaps="handled">
          <View className="space-y-4">
            <View>
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Current Password
              </Text>
              <View className="flex-row items-center">
                <TextInput
                  testID="current-password-input"
                  value={passwordData.currentPassword}
                  onChangeText={(text) => setPasswordData(prev => ({ ...prev, currentPassword: text }))}
                  secureTextEntry={!showPasswords}
                  placeholder="Enter current password"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  className={`flex-1 px-4 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
                />
                <TouchableOpacity onPress={() => setShowPasswords(!showPasswords)} className="ml-2 p-3">
                  <Icon name={showPasswords ? 'eye-off' : 'eye'} size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                </TouchableOpacity>
              </View>
            </View>

            <View>
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                New Password
              </Text>
              <TextInput
                testID="new-password-input"
                value={passwordData.newPassword}
                onChangeText={(text) => setPasswordData(prev => ({ ...prev, newPassword: text }))}
                secureTextEntry={!showPasswords}
                placeholder="Enter new password"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                className={`px-4 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              />
            </View>

            <View>
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Confirm New Password
              </Text>
              <TextInput
                testID="confirm-password-input"
                value={passwordData.confirmPassword}
                onChangeText={(text) => setPasswordData(prev => ({ ...prev, confirmPassword: text }))}
                secureTextEntry={!showPasswords}
                placeholder="Confirm new password"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                className={`px-4 py-3 rounded-lg ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              />
            </View>

            <TouchableOpacity
              testID="submit-password-change-button"
              onPress={handleChangePassword}
              disabled={changePasswordMutation.isPending || !passwordData.currentPassword || !passwordData.newPassword}
              className={`py-4 rounded-lg items-center mt-4 ${
                changePasswordMutation.isPending || !passwordData.currentPassword || !passwordData.newPassword
                  ? 'bg-slate-400'
                  : 'bg-blue-500'
              }`}
            >
              <Text className="text-white font-semibold">
                {changePasswordMutation.isPending ? 'Changing Password...' : 'Change Password'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  // Feedback section
  const renderFeedbackSection = () => {
    const stats = {
      total: feedbackItems.length,
      avgRating: feedbackItems.filter(f => f.overall_rating).reduce((sum, f) => sum + (f.overall_rating || 0), 0) /
        (feedbackItems.filter(f => f.overall_rating).length || 1),
      resolved: feedbackItems.filter(f => f.status === 'resolved').length,
      pending: feedbackItems.filter(f => f.status === 'pending').length,
    };

    return (
      <View className="flex-1">
        {isLoadingFeedback ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#3B82F6" />
          </View>
        ) : feedbackItems.length === 0 ? (
          <View className="flex-1 items-center justify-center px-8">
            <Icon name="chatbubble-ellipses-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
            <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              No feedback submitted yet
            </Text>
          </View>
        ) : (
          <ScrollView className="flex-1 px-4">
            {/* Stats Cards */}
            <View className="flex-row gap-3 mb-4">
              <View className={`flex-1 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.total}</Text>
                <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total</Text>
              </View>
              <View className={`flex-1 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                <View className="flex-row items-center">
                  <Icon name="star" size={18} color="#F59E0B" />
                  <Text className={`text-2xl font-bold ml-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {stats.avgRating.toFixed(1)}
                  </Text>
                </View>
                <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Avg Rating</Text>
              </View>
              <View className={`flex-1 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                <Text className={`text-2xl font-bold text-emerald-500`}>{stats.resolved}</Text>
                <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Resolved</Text>
              </View>
            </View>

            {/* Feedback List */}
            {feedbackItems.map(item => (
              <View
                key={item.id}
                className={`mb-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
              >
                <View className="flex-row items-start justify-between mb-2">
                  <View className="flex-1">
                    <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {item.subject || item.feedback_type}
                    </Text>
                    {item.business_name && (
                      <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {item.business_name}
                      </Text>
                    )}
                  </View>
                  <View className="flex-row items-center gap-2">
                    {item.overall_rating && (
                      <View className="flex-row items-center">
                        <Icon name="star" size={14} color="#F59E0B" />
                        <Text className={`ml-1 font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                          {item.overall_rating}
                        </Text>
                      </View>
                    )}
                    <View className={`px-2 py-1 rounded-full ${getStatusColor(item.status)}`}>
                      <Text className={`text-xs font-medium capitalize ${isDark ? 'text-white' : 'text-slate-700'}`}>
                        {item.status.replace('_', ' ')}
                      </Text>
                    </View>
                  </View>
                </View>
                <Text
                  className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}
                  numberOfLines={2}
                >
                  {item.message}
                </Text>
                <View className="flex-row items-center justify-between mt-3">
                  <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    {formatDate(item.created_at)}
                  </Text>
                  {item.responses && item.responses.length > 0 && (
                    <View className="flex-row items-center">
                      <Icon name="chatbubble" size={12} color={isDark ? '#64748B' : '#94A3B8'} />
                      <Text className={`ml-1 text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        {item.responses.length} responses
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            ))}
            <View className="h-8" />
          </ScrollView>
        )}
      </View>
    );
  };

  // Messages section - handles both list and chat views
  const handleSelectConversation = (conv: Conversation) => {
    setSelectedConversationId(conv.id);
    setMessagesMode('chat');
    // Mark messages as read
    if (conv.unread_count > 0) {
      markAsReadMutation.mutate({ conversationId: conv.id, messageIds: [] });
    }
  };

  const handleSendMessage = () => {
    if (!messageText.trim() || !selectedConversationId) return;
    sendMessageMutation.mutate({ conversation_id: selectedConversationId, message_text: messageText.trim() });
  };

  const handleCreateConversation = () => {
    if (!newConversationSubject.trim()) return;
    createConversationMutation.mutate({ subject: newConversationSubject.trim() });
  };

  const selectedConversation = conversations.find(c => c.id === selectedConversationId);

  const renderConversationsList = () => (
    <View testID="messages-screen" className="flex-1">
      {/* Filter Tabs */}
      <View className="flex-row px-4 py-2 mb-2">
        {(['all', 'support', 'business'] as ConversationFilter[]).map(filter => (
          <TouchableOpacity
            key={filter}
            className={`px-4 py-2 mr-2 rounded-full ${conversationFilter === filter ? 'bg-blue-500' : isDark ? 'bg-slate-700' : 'bg-slate-200'}`}
            onPress={() => setConversationFilter(filter)}
          >
            <Text className={conversationFilter === filter ? 'text-white font-medium' : isDark ? 'text-slate-300' : 'text-slate-600'}>
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* New Conversation Button */}
      <TouchableOpacity
        className="mx-4 mb-4 p-3 bg-blue-500 rounded-xl flex-row items-center justify-center"
        onPress={() => setShowNewConversation(true)}
      >
        <Icon name="add" size={20} color="#fff" />
        <Text className="text-white font-medium ml-2">New Conversation</Text>
      </TouchableOpacity>

      {isLoadingMessages ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : conversations.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="mail-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No messages yet
          </Text>
          <Text className={`text-sm mt-2 text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Start a conversation with a business or contact support
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4">
          {conversations.map(conv => (
            <TouchableOpacity
              key={conv.id}
              className={`flex-row items-center p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
              onPress={() => handleSelectConversation(conv)}
            >
              <View className={`w-12 h-12 rounded-full items-center justify-center ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                {conv.other_party_avatar ? (
                  <Image source={{ uri: conv.other_party_avatar }} className="w-12 h-12 rounded-full" />
                ) : (
                  <Icon
                    name={conv.type === 'support' || conv.conversation_type === 'support' ? 'headset' : 'storefront'}
                    size={24}
                    color={isDark ? '#94A3B8' : '#64748B'}
                  />
                )}
              </View>
              <View className="flex-1 ml-3">
                <View className="flex-row items-center justify-between">
                  <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {conv.other_party_name || conv.subject || 'Conversation'}
                  </Text>
                  {conv.last_message_at && (
                    <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                      {formatDate(conv.last_message_at)}
                    </Text>
                  )}
                </View>
                {conv.subject && (
                  <Text className={`text-xs mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} numberOfLines={1}>
                    {conv.subject}
                  </Text>
                )}
                <View className="flex-row items-center justify-between mt-1">
                  <Text className={`text-sm flex-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={1}>
                    {conv.last_message || 'No messages yet'}
                  </Text>
                  {conv.unread_count > 0 && (
                    <View className="bg-blue-500 w-5 h-5 rounded-full items-center justify-center ml-2">
                      <Text className="text-white text-xs font-semibold">{conv.unread_count}</Text>
                    </View>
                  )}
                </View>
              </View>
              <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
            </TouchableOpacity>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}

      {/* New Conversation Modal */}
      <Modal visible={showNewConversation} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/50">
          <View className={`rounded-t-3xl p-6 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <View className="flex-row justify-between items-center mb-4">
              <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>New Conversation</Text>
              <TouchableOpacity onPress={() => setShowNewConversation(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>
            <Text className={`mb-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Subject</Text>
            <TextInput
              className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              placeholder="What do you need help with?"
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              value={newConversationSubject}
              onChangeText={setNewConversationSubject}
            />
            <TouchableOpacity
              className={`p-4 rounded-xl items-center ${newConversationSubject.trim() ? 'bg-blue-500' : 'bg-slate-400'}`}
              onPress={handleCreateConversation}
              disabled={!newConversationSubject.trim() || createConversationMutation.isPending}
            >
              {createConversationMutation.isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white font-semibold">Start Conversation</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );

  const renderChatView = () => (
    <View className="flex-1">
      {/* Chat Header */}
      <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <TouchableOpacity onPress={() => { setMessagesMode('list'); setSelectedConversationId(null); }} className="mr-3">
          <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1e293b'} />
        </TouchableOpacity>
        <View className={`w-10 h-10 rounded-full items-center justify-center ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
          <Icon
            name={selectedConversation?.type === 'support' || selectedConversation?.conversation_type === 'support' ? 'headset' : 'storefront'}
            size={20}
            color={isDark ? '#94A3B8' : '#64748B'}
          />
        </View>
        <View className="flex-1 ml-3">
          <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {selectedConversation?.other_party_name || selectedConversation?.subject || 'Chat'}
          </Text>
          {typingUsers.length > 0 ? (
            <Text testID="typing-indicator" className="text-xs text-blue-500 italic">
              {typingUsers.map(u => u.name).join(', ')} typing...
            </Text>
          ) : selectedConversation?.status && (
            <Text className={`text-xs ${selectedConversation.status === 'active' ? 'text-green-500' : 'text-slate-500'}`}>
              {selectedConversation.status.charAt(0).toUpperCase() + selectedConversation.status.slice(1)}
            </Text>
          )}
        </View>
        <TouchableOpacity onPress={() => setShowMessageSearch(!showMessageSearch)} className="p-2">
          <Icon name={showMessageSearch ? 'close' : 'search'} size={22} color={isDark ? '#94A3B8' : '#64748B'} />
        </TouchableOpacity>
      </View>

      {/* Message Search Bar */}
      {showMessageSearch && (
        <View className={`flex-row items-center px-4 py-2 border-b ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
          <TextInput
            testID="messages-search-input"
            className={`flex-1 px-4 py-2 rounded-lg mr-2 ${isDark ? 'bg-slate-700 text-white' : 'bg-white text-slate-900'}`}
            placeholder="Search messages..."
            placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
            value={messageSearchQuery}
            onChangeText={setMessageSearchQuery}
            onSubmitEditing={handleMessageSearch}
            returnKeyType="search"
          />
          <TouchableOpacity
            testID="messages-search-button"
            onPress={handleMessageSearch}
            disabled={isSearchingMessages}
            className={`p-2 rounded-lg ${isDark ? 'bg-slate-600' : 'bg-slate-200'}`}
          >
            {isSearchingMessages ? (
              <ActivityIndicator size="small" color="#3B82F6" />
            ) : (
              <Icon name="search" size={20} color="#3B82F6" />
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Search Results */}
      {searchResults.length > 0 && showMessageSearch && (
        <View testID="messages-search-results" className={`max-h-48 border-b ${isDark ? 'border-slate-700 bg-slate-800/50' : 'border-slate-200 bg-slate-50'}`}>
          <ScrollView>
            {searchResults.map(result => (
              <TouchableOpacity
                key={result.id}
                className={`px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}
                onPress={() => {
                  setShowMessageSearch(false);
                  setSearchResults([]);
                  // Scroll to message - would need ref in real impl
                }}
              >
                <Text className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`} numberOfLines={1}>
                  {result.message_text}
                </Text>
                <Text className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  {formatDate(result.created_at)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Messages */}
      {isLoadingChatMessages ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 py-2">
          {messages.length === 0 ? (
            <View className="flex-1 items-center justify-center py-12">
              <Icon name="chatbubbles-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text className={`mt-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No messages yet. Say hello!</Text>
            </View>
          ) : (
            messages.map(msg => {
              const isOwnMessage = msg.sender_type === 'customer';
              return (
                <TouchableOpacity
                  key={msg.id}
                  className={`mb-3 flex-row ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                  onLongPress={() => {
                    setSelectedMessageForReaction(msg.id);
                    setShowEmojiPicker(true);
                  }}
                  delayLongPress={500}
                >
                  <View className={`max-w-[80%] px-4 py-3 rounded-2xl ${isOwnMessage ? 'bg-blue-500 rounded-br-md' : isDark ? 'bg-slate-700 rounded-bl-md' : 'bg-slate-200 rounded-bl-md'}`}>
                    {msg.message_type === 'system' && (
                      <Text className={`text-xs mb-1 ${isOwnMessage ? 'text-blue-200' : isDark ? 'text-slate-400' : 'text-slate-500'}`}>System</Text>
                    )}
                    <Text className={isOwnMessage ? 'text-white' : isDark ? 'text-white' : 'text-slate-900'}>
                      {msg.message_text}
                    </Text>
                    <View className="flex-row items-center justify-between mt-1">
                      <Text className={`text-xs ${isOwnMessage ? 'text-blue-200' : isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        {formatDate(msg.created_at)}
                      </Text>
                      {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                        <View className="flex-row ml-2">
                          {Object.entries(msg.reactions).slice(0, 3).map(([key, r]) => (
                            <Text key={key} className="text-xs">{r.emoji}{r.count > 1 ? ` ${r.count}` : ''}</Text>
                          ))}
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
          <View className="h-4" />
        </ScrollView>
      )}

      {/* Emoji Picker Modal */}
      <Modal
        testID="emoji-picker"
        visible={showEmojiPicker}
        transparent
        animationType="fade"
        onRequestClose={() => { setShowEmojiPicker(false); setSelectedMessageForReaction(null); }}
      >
        <TouchableOpacity
          className="flex-1 bg-black/50 justify-center items-center"
          activeOpacity={1}
          onPress={() => { setShowEmojiPicker(false); setSelectedMessageForReaction(null); }}
        >
          <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <Text className={`text-center mb-3 font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Add Reaction</Text>
            <View className="flex-row gap-3">
              {['👍', '❤️', '😂', '😮', '😢', '🎉'].map(emoji => (
                <TouchableOpacity
                  key={emoji}
                  testID={`emoji-${emoji}`}
                  className="p-3"
                  onPress={() => {
                    if (selectedMessageForReaction) {
                      addReactionMutation.mutate({ messageId: selectedMessageForReaction, reactionType: emoji });
                    }
                  }}
                >
                  <Text className="text-2xl">{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Quick Replies */}
      {quickReplies.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 py-2 max-h-12">
          {quickReplies.map(reply => (
            <TouchableOpacity
              key={reply.id}
              className={`px-3 py-1.5 mr-2 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}
              onPress={() => setMessageText(reply.message)}
            >
              <Text className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{reply.title}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Message Input */}
      <View className={`flex-row items-center px-4 py-3 border-t ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'}`}>
        <TouchableOpacity
          testID="attachment-button"
          className="p-2 mr-1"
          onPress={() => Alert.alert('Attachments', 'File attachment requires expo-document-picker to be installed.')}
        >
          <Icon name="attach" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
        </TouchableOpacity>
        <TextInput
          testID="message-input"
          className={`flex-1 p-3 rounded-2xl mr-2 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
          placeholder="Type a message..."
          placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
          value={messageText}
          onChangeText={handleTypingIndicator}
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          testID="send-message-button"
          className={`w-12 h-12 rounded-full items-center justify-center ${messageText.trim() ? 'bg-blue-500' : isDark ? 'bg-slate-700' : 'bg-slate-300'}`}
          onPress={handleSendMessage}
          disabled={!messageText.trim() || sendMessageMutation.isPending}
        >
          {sendMessageMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Icon name="send" size={20} color={messageText.trim() ? '#fff' : isDark ? '#64748B' : '#94A3B8'} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderMessagesSection = () => {
    if (messagesMode === 'chat' && selectedConversationId) {
      return renderChatView();
    }
    return renderConversationsList();
  };

  // Settings section
  const renderSettingsSection = () => {
    const handleToggle = (key: keyof NotificationPreferences, value: boolean) => {
      updateNotifPrefsMutation.mutate({ [key]: value });
    };

    return (
      <View className="flex-1">
        {isLoadingSettings ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#3B82F6" />
          </View>
        ) : (
          <ScrollView className="flex-1 px-4">
            {/* Notification Preferences */}
            <Text className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Notifications
            </Text>
            <View className={`rounded-xl mb-6 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className={`flex-row items-center justify-between px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                <View className="flex-row items-center flex-1">
                  <Icon name="mail-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                  <View className="ml-4">
                    <Text className={`${isDark ? 'text-white' : 'text-slate-900'}`}>Email Notifications</Text>
                    <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Receive updates via email</Text>
                  </View>
                </View>
                <Switch
                  value={notifPrefs?.email_notifications ?? true}
                  onValueChange={(v) => handleToggle('email_notifications', v)}
                  trackColor={{ false: isDark ? '#475569' : '#CBD5E1', true: '#3B82F6' }}
                />
              </View>
              <View className={`flex-row items-center justify-between px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                <View className="flex-row items-center flex-1">
                  <Icon name="chatbubble-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                  <View className="ml-4">
                    <Text className={`${isDark ? 'text-white' : 'text-slate-900'}`}>SMS Notifications</Text>
                    <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Receive updates via SMS</Text>
                  </View>
                </View>
                <Switch
                  value={notifPrefs?.sms_notifications ?? false}
                  onValueChange={(v) => handleToggle('sms_notifications', v)}
                  trackColor={{ false: isDark ? '#475569' : '#CBD5E1', true: '#3B82F6' }}
                />
              </View>
              <View className={`flex-row items-center justify-between px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                <View className="flex-row items-center flex-1">
                  <Icon name="notifications-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                  <View className="ml-4">
                    <Text className={`${isDark ? 'text-white' : 'text-slate-900'}`}>Push Notifications</Text>
                    <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Receive push notifications</Text>
                  </View>
                </View>
                <Switch
                  value={notifPrefs?.push_notifications ?? true}
                  onValueChange={(v) => handleToggle('push_notifications', v)}
                  trackColor={{ false: isDark ? '#475569' : '#CBD5E1', true: '#3B82F6' }}
                />
              </View>
              <View className={`flex-row items-center justify-between px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                <View className="flex-row items-center flex-1">
                  <Icon name="receipt-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                  <View className="ml-4">
                    <Text className={`${isDark ? 'text-white' : 'text-slate-900'}`}>Order Updates</Text>
                    <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Get notified about order status</Text>
                  </View>
                </View>
                <Switch
                  value={notifPrefs?.order_updates ?? true}
                  onValueChange={(v) => handleToggle('order_updates', v)}
                  trackColor={{ false: isDark ? '#475569' : '#CBD5E1', true: '#3B82F6' }}
                />
              </View>
              <View className="flex-row items-center justify-between px-4 py-4">
                <View className="flex-row items-center flex-1">
                  <Icon name="megaphone-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                  <View className="ml-4">
                    <Text className={`${isDark ? 'text-white' : 'text-slate-900'}`}>Promotional</Text>
                    <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Offers, discounts & promotions</Text>
                  </View>
                </View>
                <Switch
                  value={notifPrefs?.promotional ?? false}
                  onValueChange={(v) => handleToggle('promotional', v)}
                  trackColor={{ false: isDark ? '#475569' : '#CBD5E1', true: '#3B82F6' }}
                />
              </View>
            </View>

            {/* Quiet Hours / Smart Notifications */}
            <Text className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Smart Notifications
            </Text>
            <View testID="settings-notifications-section" className={`rounded-xl mb-6 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className={`flex-row items-center justify-between px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                <View className="flex-row items-center flex-1">
                  <Icon name="moon-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                  <View className="ml-4">
                    <Text className={`${isDark ? 'text-white' : 'text-slate-900'}`}>Enable Quiet Hours</Text>
                    <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Mute non-urgent notifications
                    </Text>
                  </View>
                </View>
                <Switch
                  testID="quiet-hours-toggle"
                  value={notifPrefs?.quiet_hours_enabled ?? false}
                  onValueChange={(v) => handleToggle('quiet_hours_enabled', v)}
                  trackColor={{ false: isDark ? '#475569' : '#CBD5E1', true: '#3B82F6' }}
                />
              </View>
              {notifPrefs?.quiet_hours_enabled && (
                <View testID="quiet-hours-settings">
                  <View className={`px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center flex-1">
                        <Icon name="time-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                        <Text className={`ml-3 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Start Time</Text>
                      </View>
                      <View className={`px-3 py-2 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                        <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {notifPrefs?.quiet_hours_start || '22:00'}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View className={`px-4 py-4 ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center flex-1">
                        <Icon name="time-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                        <Text className={`ml-3 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>End Time</Text>
                      </View>
                      <View className={`px-3 py-2 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                        <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {notifPrefs?.quiet_hours_end || '08:00'}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <Text className={`px-4 pb-4 text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    During quiet hours, only critical order updates will notify you.
                  </Text>
                </View>
              )}
            </View>

            {/* Account Section */}
            <Text className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Account
            </Text>
            <View className={`rounded-xl mb-6 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <TouchableOpacity
                onPress={() => setSettingsMode('2fa')}
                className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
              >
                <Icon name="shield-checkmark-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Two-Factor Authentication</Text>
                <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSettingsMode('payments')}
                className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
              >
                <Icon name="card-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Payment Methods</Text>
                <Text className={`mr-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{paymentMethods.length} saved</Text>
                <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSettingsMode('locations')}
                className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
              >
                <Icon name="location-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Saved Locations</Text>
                <Text className={`mr-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{savedLocations.length} saved</Text>
                <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSettingsMode('language')}
                className={`flex-row items-center px-4 py-4 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
              >
                <Icon name="language-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Language</Text>
                <Text className={`mr-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {languages.find(l => l.id === userLangPref?.language_id)?.name || 'English'}
                </Text>
                <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSettingsMode('devices')}
                className="flex-row items-center px-4 py-4"
              >
                <Icon name="phone-portrait-outline" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                <Text className={`flex-1 ml-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Trusted Devices</Text>
                <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
              </TouchableOpacity>
            </View>

            <View className="h-8" />
          </ScrollView>
        )}
      </View>
    );
  };

  // Saved Locations Sub-section
  const renderLocationsSection = () => (
    <View className="flex-1">
      <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <TouchableOpacity onPress={() => setSettingsMode('main')} className="p-2 -ml-2 mr-2">
          <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1E293B'} />
        </TouchableOpacity>
        <Text className={`text-lg font-semibold flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Saved Locations</Text>
        <TouchableOpacity onPress={() => setShowAddLocation(true)} className="p-2">
          <Icon name="add" size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>
      {isLoadingLocations ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : savedLocations.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="location-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No saved locations
          </Text>
          <TouchableOpacity
            onPress={() => setShowAddLocation(true)}
            className="mt-4 bg-blue-500 px-6 py-3 rounded-xl"
          >
            <Text className="text-white font-semibold">Add Location</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          {savedLocations.map((location) => (
            <View key={location.id} className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className="flex-row items-start justify-between">
                <View className="flex-row items-center flex-1">
                  <Icon
                    name={location.label === 'home' ? 'home' : location.label === 'work' ? 'briefcase' : 'location'}
                    size={24}
                    color={location.is_default ? '#3B82F6' : (isDark ? '#94A3B8' : '#64748B')}
                  />
                  <View className="flex-1 ml-3">
                    <View className="flex-row items-center">
                      <Text className={`font-semibold capitalize ${isDark ? 'text-white' : 'text-slate-900'}`}>{location.name || location.label}</Text>
                      {location.is_default && (
                        <View className="ml-2 px-2 py-0.5 rounded bg-blue-100">
                          <Text className="text-xs text-blue-700">Default</Text>
                        </View>
                      )}
                    </View>
                    <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={2}>
                      {location.address_line1}, {location.city}
                    </Text>
                  </View>
                </View>
                <View className="flex-row items-center">
                  {!location.is_default && (
                    <TouchableOpacity onPress={() => setDefaultLocationMutation.mutate(location.id)} className="p-2">
                      <Icon name="star-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={() => Alert.alert('Delete Location', 'Are you sure?', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => deleteLocationMutation.mutate(location.id) },
                    ])}
                    className="p-2"
                  >
                    <Icon name="trash-outline" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
      {/* Add Location Modal */}
      <Modal visible={showAddLocation} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className={`rounded-t-3xl p-6 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
            <View className="flex-row items-center justify-between mb-6">
              <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Add Location</Text>
              <TouchableOpacity onPress={() => setShowAddLocation(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>
            <View className="flex-row gap-2 mb-4">
              {(['home', 'work', 'other'] as const).map(label => (
                <TouchableOpacity
                  key={label}
                  onPress={() => setNewLocation(prev => ({ ...prev, label }))}
                  className={`flex-1 py-2 rounded-lg items-center ${newLocation.label === label ? 'bg-blue-500' : (isDark ? 'bg-slate-800' : 'bg-slate-100')}`}
                >
                  <Text className={`capitalize ${newLocation.label === label ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-600')}`}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              placeholder="Name (e.g., My Home)"
              value={newLocation.name}
              onChangeText={t => setNewLocation(prev => ({ ...prev, name: t }))}
              className={`p-4 rounded-xl mb-3 ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
            />
            <TextInput
              placeholder="Address"
              value={newLocation.address_line1}
              onChangeText={t => setNewLocation(prev => ({ ...prev, address_line1: t }))}
              className={`p-4 rounded-xl mb-3 ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
            />
            <View className="flex-row gap-3 mb-3">
              <TextInput
                placeholder="City"
                value={newLocation.city}
                onChangeText={t => setNewLocation(prev => ({ ...prev, city: t }))}
                className={`flex-1 p-4 rounded-xl ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              />
              <TextInput
                placeholder="State"
                value={newLocation.state}
                onChangeText={t => setNewLocation(prev => ({ ...prev, state: t }))}
                className={`flex-1 p-4 rounded-xl ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              />
            </View>
            <TextInput
              placeholder="Postal Code"
              value={newLocation.postal_code}
              onChangeText={t => setNewLocation(prev => ({ ...prev, postal_code: t }))}
              className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              keyboardType="numeric"
            />
            <TouchableOpacity
              onPress={() => addLocationMutation.mutate(newLocation)}
              disabled={!newLocation.address_line1 || !newLocation.city}
              className={`py-4 rounded-xl items-center ${(!newLocation.address_line1 || !newLocation.city) ? 'bg-slate-300' : 'bg-blue-500'}`}
            >
              <Text className="text-white font-semibold">Save Location</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );

  // Payment Methods Sub-section
  const renderPaymentsSection = () => (
    <View className="flex-1">
      <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <TouchableOpacity onPress={() => setSettingsMode('main')} className="p-2 -ml-2 mr-2">
          <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1E293B'} />
        </TouchableOpacity>
        <Text className={`text-lg font-semibold flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Payment Methods</Text>
        <TouchableOpacity onPress={() => setShowAddPayment(true)} className="p-2">
          <Icon name="add" size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>
      {isLoadingPayments ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : paymentMethods.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="card-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No payment methods saved
          </Text>
          <TouchableOpacity onPress={() => setShowAddPayment(true)} className="mt-4 bg-blue-500 px-6 py-3 rounded-xl">
            <Text className="text-white font-semibold">Add Payment Method</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          {paymentMethods.map((method) => (
            <View key={method.id} className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1">
                  <Icon
                    name={method.type === 'card' ? 'card' : 'phone-portrait'}
                    size={24}
                    color={method.is_default ? '#3B82F6' : (isDark ? '#94A3B8' : '#64748B')}
                  />
                  <View className="ml-3 flex-1">
                    <View className="flex-row items-center">
                      <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {method.type === 'card' ? `${method.card_brand || 'Card'} •••• ${method.last_four}` : method.upi_id}
                      </Text>
                      {method.is_default && (
                        <View className="ml-2 px-2 py-0.5 rounded bg-blue-100">
                          <Text className="text-xs text-blue-700">Default</Text>
                        </View>
                      )}
                    </View>
                    {method.type === 'card' && method.expiry_month && method.expiry_year && (
                      <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Expires {method.expiry_month}/{method.expiry_year}
                      </Text>
                    )}
                  </View>
                </View>
                <View className="flex-row items-center">
                  {!method.is_default && (
                    <TouchableOpacity onPress={() => setDefaultPaymentMutation.mutate(method.id)} className="p-2">
                      <Icon name="star-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={() => Alert.alert('Remove Payment', 'Are you sure?', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Remove', style: 'destructive', onPress: () => deletePaymentMutation.mutate(method.id) },
                    ])}
                    className="p-2"
                  >
                    <Icon name="trash-outline" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
      {/* Add Payment Modal */}
      <Modal visible={showAddPayment} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className={`rounded-t-3xl p-6 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
            <View className="flex-row items-center justify-between mb-6">
              <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Add Payment Method</Text>
              <TouchableOpacity onPress={() => setShowAddPayment(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>
            <View className="flex-row gap-3 mb-4">
              <TouchableOpacity
                onPress={() => setNewPaymentMethod({ type: 'upi' })}
                className={`flex-1 py-3 rounded-lg items-center ${newPaymentMethod.type === 'upi' ? 'bg-blue-500' : (isDark ? 'bg-slate-800' : 'bg-slate-100')}`}
              >
                <Icon name="phone-portrait" size={24} color={newPaymentMethod.type === 'upi' ? '#fff' : (isDark ? '#94A3B8' : '#64748B')} />
                <Text className={`mt-1 ${newPaymentMethod.type === 'upi' ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-600')}`}>UPI</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setNewPaymentMethod({ type: 'card' })}
                className={`flex-1 py-3 rounded-lg items-center ${newPaymentMethod.type === 'card' ? 'bg-blue-500' : (isDark ? 'bg-slate-800' : 'bg-slate-100')}`}
              >
                <Icon name="card" size={24} color={newPaymentMethod.type === 'card' ? '#fff' : (isDark ? '#94A3B8' : '#64748B')} />
                <Text className={`mt-1 ${newPaymentMethod.type === 'card' ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-600')}`}>Card</Text>
              </TouchableOpacity>
            </View>
            {newPaymentMethod.type === 'upi' ? (
              <TextInput
                placeholder="UPI ID (e.g., name@upi)"
                value={newPaymentMethod.upi_id || ''}
                onChangeText={t => setNewPaymentMethod(prev => ({ ...prev, upi_id: t }))}
                className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                autoCapitalize="none"
              />
            ) : (
              <>
                <TextInput
                  placeholder="Card Number"
                  value={newPaymentMethod.last_four || ''}
                  onChangeText={t => setNewPaymentMethod(prev => ({ ...prev, last_four: t.slice(-4) }))}
                  className={`p-4 rounded-xl mb-3 ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  keyboardType="numeric"
                  maxLength={16}
                />
                <View className="flex-row gap-3 mb-4">
                  <TextInput
                    placeholder="MM"
                    value={newPaymentMethod.expiry_month?.toString() || ''}
                    onChangeText={t => setNewPaymentMethod(prev => ({ ...prev, expiry_month: parseInt(t) || undefined }))}
                    className={`flex-1 p-4 rounded-xl ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
                    placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                    keyboardType="numeric"
                    maxLength={2}
                  />
                  <TextInput
                    placeholder="YY"
                    value={newPaymentMethod.expiry_year?.toString() || ''}
                    onChangeText={t => setNewPaymentMethod(prev => ({ ...prev, expiry_year: parseInt(t) || undefined }))}
                    className={`flex-1 p-4 rounded-xl ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
                    placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                    keyboardType="numeric"
                    maxLength={2}
                  />
                </View>
              </>
            )}
            <TouchableOpacity
              onPress={() => addPaymentMutation.mutate(newPaymentMethod)}
              disabled={newPaymentMethod.type === 'upi' ? !newPaymentMethod.upi_id : !newPaymentMethod.last_four}
              className={`py-4 rounded-xl items-center ${(newPaymentMethod.type === 'upi' ? !newPaymentMethod.upi_id : !newPaymentMethod.last_four) ? 'bg-slate-300' : 'bg-blue-500'}`}
            >
              <Text className="text-white font-semibold">Save Payment Method</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );

  // Language Sub-section
  const renderLanguageSection = () => (
    <View className="flex-1">
      <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <TouchableOpacity onPress={() => setSettingsMode('main')} className="p-2 -ml-2 mr-2">
          <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1E293B'} />
        </TouchableOpacity>
        <Text className={`text-lg font-semibold flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Language</Text>
      </View>
      {isLoadingLanguages ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          {languages.map((lang) => (
            <TouchableOpacity
              key={lang.code}
              onPress={() => lang.id && setLanguageMutation.mutate(lang.id)}
              className={`flex-row items-center p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
            >
              <View className="flex-1">
                <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{lang.name}</Text>
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{lang.native_name}</Text>
              </View>
              {(lang.id === userLangPref?.language_id || (!userLangPref && lang.is_default)) && (
                <Icon name="checkmark-circle" size={24} color="#3B82F6" />
              )}
            </TouchableOpacity>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  // 2FA Sub-section
  const render2FASection = () => (
    <View className="flex-1">
      <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <TouchableOpacity onPress={() => setSettingsMode('main')} className="p-2 -ml-2 mr-2">
          <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1E293B'} />
        </TouchableOpacity>
        <Text className={`text-lg font-semibold flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Two-Factor Authentication</Text>
      </View>
      {isLoading2FA ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          <View className={`p-6 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <View className="items-center mb-4">
              <View className={`w-16 h-16 rounded-full items-center justify-center ${twoFASettings?.is_enabled ? 'bg-green-100' : 'bg-slate-200'}`}>
                <Icon name={twoFASettings?.is_enabled ? 'shield-checkmark' : 'shield-outline'} size={32} color={twoFASettings?.is_enabled ? '#10B981' : '#64748B'} />
              </View>
              <Text className={`text-lg font-semibold mt-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {twoFASettings?.is_enabled ? '2FA is Enabled' : '2FA is Disabled'}
              </Text>
              <Text className={`text-sm mt-1 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {twoFASettings?.is_enabled
                  ? `Using ${twoFASettings.method || 'authenticator'} for verification`
                  : 'Add an extra layer of security to your account'}
              </Text>
            </View>
            {!twoFASettings?.is_enabled ? (
              <View>
                <Text className={`text-sm font-medium mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Choose a method:</Text>
                {(['authenticator', 'sms', 'email'] as const).map((method) => (
                  <TouchableOpacity
                    key={method}
                    onPress={() => Alert.alert('Enable 2FA', `Set up ${method} authentication?`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Enable', onPress: async () => {
                        try {
                          await nativeSettingsService.enable2FA(method);
                          refetch2FA();
                          Alert.alert('Success', '2FA has been enabled');
                        } catch { Alert.alert('Error', 'Failed to enable 2FA'); }
                      }},
                    ])}
                    className={`flex-row items-center p-4 mb-2 rounded-xl ${isDark ? 'bg-slate-700' : 'bg-white'}`}
                  >
                    <Icon
                      name={method === 'authenticator' ? 'key' : method === 'sms' ? 'chatbubble' : 'mail'}
                      size={24}
                      color={isDark ? '#94A3B8' : '#64748B'}
                    />
                    <Text className={`flex-1 ml-3 capitalize ${isDark ? 'text-white' : 'text-slate-900'}`}>{method} App</Text>
                    <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => Alert.alert('Disable 2FA', 'Are you sure you want to disable two-factor authentication?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Disable', style: 'destructive', onPress: async () => {
                    try {
                      await nativeSettingsService.disable2FA();
                      refetch2FA();
                      Alert.alert('Success', '2FA has been disabled');
                    } catch { Alert.alert('Error', 'Failed to disable 2FA'); }
                  }},
                ])}
                className="py-3 px-4 rounded-xl bg-red-500 items-center"
              >
                <Text className="text-white font-semibold">Disable 2FA</Text>
              </TouchableOpacity>
            )}
          </View>
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  // Trusted Devices Sub-section
  const renderDevicesSection = () => (
    <View className="flex-1">
      <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <TouchableOpacity onPress={() => setSettingsMode('main')} className="p-2 -ml-2 mr-2">
          <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1E293B'} />
        </TouchableOpacity>
        <Text className={`text-lg font-semibold flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Trusted Devices</Text>
      </View>
      {isLoadingDevices ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : trustedDevices.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="phone-portrait-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No trusted devices
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          {trustedDevices.map((device) => (
            <View key={device.id} className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className="flex-row items-start justify-between">
                <View className="flex-row items-center flex-1">
                  <Icon name="phone-portrait" size={24} color={device.is_current ? '#3B82F6' : (isDark ? '#94A3B8' : '#64748B')} />
                  <View className="flex-1 ml-3">
                    <View className="flex-row items-center">
                      <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{device.device_name}</Text>
                      {device.is_current && (
                        <View className="ml-2 px-2 py-0.5 rounded bg-green-100">
                          <Text className="text-xs text-green-700">Current</Text>
                        </View>
                      )}
                    </View>
                    <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {device.browser} • {device.os}
                    </Text>
                    <Text className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                      Last used: {formatDate(device.last_used_at)}
                    </Text>
                  </View>
                </View>
                {!device.is_current && (
                  <TouchableOpacity
                    onPress={() => Alert.alert('Remove Device', 'Are you sure you want to remove this device?', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Remove', style: 'destructive', onPress: () => revokeDeviceMutation.mutate(device.id) },
                    ])}
                    className="p-2"
                  >
                    <Icon name="close-circle" size={20} color="#EF4444" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  // Modified render for settings section with routing
  const renderSettingsSectionWithRouting = () => {
    if (settingsMode === 'locations') return renderLocationsSection();
    if (settingsMode === 'payments') return renderPaymentsSection();
    if (settingsMode === 'language') return renderLanguageSection();
    if (settingsMode === '2fa') return render2FASection();
    if (settingsMode === 'devices') return renderDevicesSection();
    return renderSettingsSection();
  };

  return (
    <SafeAreaView testID="profile-screen" className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {renderHeader()}
      <ScrollView
        className="flex-1"
        refreshControl={
          activeSection !== 'main' ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          ) : undefined
        }
      >
        {activeSection === 'main' && renderMainSection()}
        {activeSection === 'favorites' && renderFavoritesSection()}
        {activeSection === 'feedback' && renderFeedbackSection()}
        {activeSection === 'messages' && renderMessagesSection()}
        {activeSection === 'settings' && renderSettingsSectionWithRouting()}
        {activeSection === 'rewards' && renderRewardsSection()}
      </ScrollView>
      {renderSecurityModal()}
    </SafeAreaView>
  );
}

