import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Image,
  FlatList,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import { useNativeAuth } from '@mot/auth/native';

type BusinessDetailRouteProp = RouteProp<RootStackParamList, 'BusinessDetail'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type TabId = 'overview' | 'menu' | 'services' | 'reviews';

interface Business {
  id: number;
  name: string;
  description?: string;
  logo_url?: string;
  category_name?: string;
  rating?: number;
  review_count?: number;
  address?: string;
  phone?: string;
  email?: string;
  is_open?: boolean;
  business_hours?: { day: string; open: string; close: string }[];
}

interface MenuItem {
  id: number;
  name: string;
  description?: string;
  price: number;
  image_url?: string;
  category_name?: string;
  is_available: boolean;
}

interface Service {
  id: number;
  name: string;
  description?: string;
  price: number;
  duration_minutes?: number;
  image_url?: string;
}

interface Review {
  id: number;
  customer_name?: string;
  rating: number;
  comment?: string;
  created_at: string;
}

// Native API services
const nativeBusinessService = {
  async getBusinessById(id: number): Promise<Business> {
    return nativeApiClient.get<Business>(`/business/${id}`);
  },
  async getMenuItems(businessId: number): Promise<MenuItem[]> {
    return nativeApiClient.get<MenuItem[]>(`/business/${businessId}/menu/items`);
  },
  async getServices(businessId: number): Promise<Service[]> {
    return nativeApiClient.get<Service[]>(`/business/${businessId}/services`);
  },
  async getReviews(businessId: number, page: number = 1): Promise<{ data: Review[]; total: number }> {
    return nativeApiClient.get<{ data: Review[]; total: number }>(`/business/${businessId}/reviews?page=${page}`);
  },
  async addToFavorites(businessId: number): Promise<void> {
    await nativeApiClient.post('/favorites/business', { entity_id: businessId });
  },
  async removeFromFavorites(businessId: number): Promise<void> {
    await nativeApiClient.delete(`/favorites/business/${businessId}`);
  },
  async joinQueue(businessId: number, partySize: number, notes?: string): Promise<{ position: number; token: string }> {
    return nativeApiClient.post<{ position: number; token: string }>('/queue/join', {
      business_id: businessId,
      party_size: partySize,
      notes,
    });
  },
};

export default function BusinessDetailScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const route = useRoute<BusinessDetailRouteProp>();
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useNativeAuth();
  const { id: businessId } = route.params;

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [partySize, setPartySize] = useState(1);
  const [queueNotes, setQueueNotes] = useState('');

  // Fetch business details
  const { data: business, isLoading, refetch } = useQuery({
    queryKey: ['business', businessId],
    queryFn: () => nativeBusinessService.getBusinessById(businessId),
  });

  // Fetch menu items
  const { data: menuItems, isLoading: menuLoading } = useQuery({
    queryKey: ['business-menu', businessId],
    queryFn: () => nativeBusinessService.getMenuItems(businessId),
    enabled: activeTab === 'menu',
  });

  // Fetch services
  const { data: services, isLoading: servicesLoading } = useQuery({
    queryKey: ['business-services', businessId],
    queryFn: () => nativeBusinessService.getServices(businessId),
    enabled: activeTab === 'services',
  });

  // Fetch reviews
  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ['business-reviews', businessId],
    queryFn: () => nativeBusinessService.getReviews(businessId),
    enabled: activeTab === 'reviews',
  });

  // Join queue mutation
  const joinQueueMutation = useMutation({
    mutationFn: () => nativeBusinessService.joinQueue(businessId, partySize, queueNotes),
    onSuccess: (data) => {
      Alert.alert(
        'Queue Joined!',
        `You are at position ${data.position}. Keep this screen open to track your status.`,
        [{ text: 'OK', onPress: () => setShowQueueModal(false) }]
      );
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to join queue');
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const toggleFavorite = async () => {
    if (!isAuthenticated) {
      Alert.alert('Login Required', 'Please log in to add favorites');
      return;
    }
    try {
      if (isFavorited) {
        await nativeBusinessService.removeFromFavorites(businessId);
      } else {
        await nativeBusinessService.addToFavorites(businessId);
      }
      setIsFavorited(!isFavorited);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update favorites');
    }
  };

  const tabs: { id: TabId; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'menu', label: 'Menu' },
    { id: 'services', label: 'Services' },
    { id: 'reviews', label: 'Reviews' },
  ];

  if (isLoading) {
    return (
      <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      </SafeAreaView>
    );
  }

  const renderStars = (rating: number) => {
    return (
      <View className="flex-row">
        {[1, 2, 3, 4, 5].map((star) => (
          <Icon
            key={star}
            name={star <= rating ? 'star' : 'star-outline'}
            size={16}
            color={star <= rating ? '#FBBF24' : '#94A3B8'}
          />
        ))}
      </View>
    );
  };

  const renderMenuItem = ({ item }: { item: MenuItem }) => (
    <TouchableOpacity
      className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
      onPress={() => {
        // Add to cart logic
        Alert.alert('Added to Cart', `${item.name} has been added to your cart`);
      }}
    >
      <View className="flex-row">
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} className="w-20 h-20 rounded-lg" />
        ) : (
          <View className="w-20 h-20 rounded-lg bg-slate-300 items-center justify-center">
            <Icon name="fast-food-outline" size={32} color="#64748B" />
          </View>
        )}
        <View className="flex-1 ml-3">
          <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
          {item.description && (
            <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={2}>
              {item.description}
            </Text>
          )}
          <View className="flex-row items-center justify-between mt-2">
            <Text className="text-blue-500 font-bold">₹{item.price}</Text>
            <TouchableOpacity className="bg-blue-500 px-3 py-1 rounded-lg">
              <Text className="text-white text-sm font-medium">Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderService = ({ item }: { item: Service }) => (
    <TouchableOpacity className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
      <View className="flex-row items-center">
        <View className="w-12 h-12 rounded-lg bg-purple-100 items-center justify-center">
          <Icon name="cut-outline" size={24} color="#8B5CF6" />
        </View>
        <View className="flex-1 ml-3">
          <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
          {item.duration_minutes && (
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {item.duration_minutes} mins
            </Text>
          )}
        </View>
        <Text className="text-purple-500 font-bold">₹{item.price}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderReview = ({ item }: { item: Review }) => (
    <View className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
      <View className="flex-row items-center justify-between mb-2">
        <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
          {item.customer_name || 'Anonymous'}
        </Text>
        {renderStars(item.rating)}
      </View>
      {item.comment && (
        <Text className={`${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{item.comment}</Text>
      )}
      <Text className={`text-xs mt-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
        {new Date(item.created_at).toLocaleDateString()}
      </Text>
    </View>
  );

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`} edges={['top']}>
      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header Image */}
        <View className="relative">
          {business?.logo_url ? (
            <Image source={{ uri: business.logo_url }} className="w-full h-48" resizeMode="cover" />
          ) : (
            <View className="w-full h-48 bg-blue-500 items-center justify-center">
              <Icon name="storefront" size={64} color="white" />
            </View>
          )}
          {/* Back Button */}
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="absolute top-4 left-4 w-10 h-10 rounded-full bg-black/30 items-center justify-center"
          >
            <Icon name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          {/* Favorite Button */}
          <TouchableOpacity
            onPress={toggleFavorite}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/30 items-center justify-center"
          >
            <Icon name={isFavorited ? 'heart' : 'heart-outline'} size={24} color={isFavorited ? '#EF4444' : 'white'} />
          </TouchableOpacity>
        </View>

        {/* Business Info */}
        <View className="px-4 py-4">
          <View className="flex-row items-center justify-between">
            <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {business?.name}
            </Text>
            <View className={`px-2 py-1 rounded ${business?.is_open ? 'bg-green-100' : 'bg-red-100'}`}>
              <Text className={business?.is_open ? 'text-green-700' : 'text-red-700'}>
                {business?.is_open ? 'Open' : 'Closed'}
              </Text>
            </View>
          </View>

          {business?.category_name && (
            <Text className={`mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {business.category_name}
            </Text>
          )}

          {/* Rating */}
          {business?.rating && (
            <View className="flex-row items-center mt-2">
              {renderStars(business.rating)}
              <Text className={`ml-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {business.rating.toFixed(1)} ({business.review_count || 0} reviews)
              </Text>
            </View>
          )}

          {/* Address */}
          {business?.address && (
            <View className="flex-row items-center mt-3">
              <Icon name="location-outline" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
              <Text className={`ml-2 flex-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {business.address}
              </Text>
            </View>
          )}

          {/* Phone */}
          {business?.phone && (
            <View className="flex-row items-center mt-2">
              <Icon name="call-outline" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
              <Text className={`ml-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{business.phone}</Text>
            </View>
          )}

          {/* Description */}
          {business?.description && (
            <Text className={`mt-4 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{business.description}</Text>
          )}
        </View>

        {/* Action Buttons */}
        <View className="flex-row px-4 gap-3 mb-4">
          <TouchableOpacity
            onPress={() => setShowQueueModal(true)}
            className="flex-1 py-3 bg-blue-500 rounded-xl flex-row items-center justify-center"
          >
            <Icon name="people" size={20} color="white" />
            <Text className="text-white font-semibold ml-2">Join Queue</Text>
          </TouchableOpacity>
          <TouchableOpacity className="flex-1 py-3 bg-purple-500 rounded-xl flex-row items-center justify-center">
            <Icon name="calendar" size={20} color="white" />
            <Text className="text-white font-semibold ml-2">Book</Text>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View className="flex-row px-4 mb-4">
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              className={`flex-1 py-2 ${activeTab === tab.id ? 'border-b-2 border-blue-500' : ''}`}
            >
              <Text
                className={`text-center font-medium ${
                  activeTab === tab.id
                    ? 'text-blue-500'
                    : isDark
                    ? 'text-slate-400'
                    : 'text-slate-500'
                }`}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        <View className="px-4 pb-8">
          {activeTab === 'overview' && (
            <View>
              <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Business Hours
              </Text>
              {business?.business_hours?.map((hours, index) => (
                <View key={index} className="flex-row justify-between py-2">
                  <Text className={isDark ? 'text-slate-300' : 'text-slate-600'}>{hours.day}</Text>
                  <Text className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                    {hours.open} - {hours.close}
                  </Text>
                </View>
              )) || (
                <Text className={isDark ? 'text-slate-400' : 'text-slate-500'}>
                  Business hours not available
                </Text>
              )}
            </View>
          )}

          {activeTab === 'menu' && (
            <View>
              {menuLoading ? (
                <ActivityIndicator size="small" color="#3B82F6" />
              ) : menuItems && menuItems.length > 0 ? (
                <FlatList
                  data={menuItems}
                  renderItem={renderMenuItem}
                  keyExtractor={(item) => item.id.toString()}
                  scrollEnabled={false}
                />
              ) : (
                <Text className={isDark ? 'text-slate-400' : 'text-slate-500'}>No menu items available</Text>
              )}
            </View>
          )}

          {activeTab === 'services' && (
            <View>
              {servicesLoading ? (
                <ActivityIndicator size="small" color="#3B82F6" />
              ) : services && services.length > 0 ? (
                <FlatList
                  data={services}
                  renderItem={renderService}
                  keyExtractor={(item) => item.id.toString()}
                  scrollEnabled={false}
                />
              ) : (
                <Text className={isDark ? 'text-slate-400' : 'text-slate-500'}>No services available</Text>
              )}
            </View>
          )}

          {activeTab === 'reviews' && (
            <View>
              {reviewsLoading ? (
                <ActivityIndicator size="small" color="#3B82F6" />
              ) : reviewsData?.data && reviewsData.data.length > 0 ? (
                <FlatList
                  data={reviewsData.data}
                  renderItem={renderReview}
                  keyExtractor={(item) => item.id.toString()}
                  scrollEnabled={false}
                />
              ) : (
                <Text className={isDark ? 'text-slate-400' : 'text-slate-500'}>No reviews yet</Text>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Queue Modal */}
      <Modal visible={showQueueModal} transparent animationType="slide">
        <View className="flex-1 bg-black/50 justify-end">
          <View className={`rounded-t-3xl p-6 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <View className="flex-row items-center justify-between mb-6">
              <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Join Queue
              </Text>
              <TouchableOpacity onPress={() => setShowQueueModal(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>

            <Text className={`mb-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Party Size</Text>
            <View className="flex-row items-center mb-4">
              <TouchableOpacity
                onPress={() => setPartySize(Math.max(1, partySize - 1))}
                className={`w-10 h-10 rounded-lg items-center justify-center ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}
              >
                <Icon name="remove" size={20} color={isDark ? '#fff' : '#1E293B'} />
              </TouchableOpacity>
              <Text className={`mx-6 text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {partySize}
              </Text>
              <TouchableOpacity
                onPress={() => setPartySize(partySize + 1)}
                className={`w-10 h-10 rounded-lg items-center justify-center ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}
              >
                <Icon name="add" size={20} color={isDark ? '#fff' : '#1E293B'} />
              </TouchableOpacity>
            </View>

            <Text className={`mb-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Notes (optional)</Text>
            <TextInput
              value={queueNotes}
              onChangeText={setQueueNotes}
              placeholder="Any special requests..."
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              className={`p-3 rounded-lg mb-6 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              multiline
            />

            <TouchableOpacity
              onPress={() => joinQueueMutation.mutate()}
              disabled={joinQueueMutation.isPending}
              className={`py-4 rounded-xl items-center ${joinQueueMutation.isPending ? 'bg-blue-300' : 'bg-blue-500'}`}
            >
              {joinQueueMutation.isPending ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-semibold text-lg">Join Queue</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

