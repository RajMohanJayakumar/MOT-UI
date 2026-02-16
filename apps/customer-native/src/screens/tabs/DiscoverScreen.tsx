import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  useColorScheme,
  ActivityIndicator,
  Image,
  FlatList,
  Modal,
  Switch,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import { useNativeAuth } from '@mot/auth/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface BusinessCategory {
  id: number;
  name: string;
  description: string;
  icon: string;
}

interface City {
  name: string;
  business_count: number;
}

interface BusinessWithDistance {
  id: number;
  name: string;
  description?: string;
  logo_url?: string;
  category_name?: string;
  rating?: number;
  distance_km?: number;
  is_open?: boolean;
  price_range?: string;
  address?: string;
}

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
}

interface DiscoveryFilters {
  search?: string;
  category_id?: number;
  city?: string;
  is_open_now?: boolean;
  sort_by?: 'distance' | 'rating' | 'popularity';
  page?: number;
  page_size?: number;
}

const nativeDiscoveryService = {
  async getCategories(): Promise<BusinessCategory[]> {
    return nativeApiClient.get<BusinessCategory[]>('/business/categories');
  },
  async getCities(): Promise<City[]> {
    return nativeApiClient.get<City[]>('/discover/cities');
  },
  async discoverBusinesses(filters?: DiscoveryFilters): Promise<PaginatedResponse<BusinessWithDistance>> {
    return nativeApiClient.get<PaginatedResponse<BusinessWithDistance>>('/discover', { params: filters });
  },
  async getRecommendations(limit: number = 6): Promise<BusinessWithDistance[]> {
    return nativeApiClient.get<BusinessWithDistance[]>(`/discover/recommendations?limit=${limit}`);
  },
  async getPopularBusinesses(city?: string, categoryId?: number, limit: number = 6): Promise<{ business: BusinessWithDistance }[]> {
    const params: any = { limit };
    if (city) params.city = city;
    if (categoryId) params.category_id = categoryId;
    return nativeApiClient.get<{ business: BusinessWithDistance }[]>('/discover/popular', { params });
  },
};

export default function DiscoverScreen() {
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useNativeAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInputValue, setSearchInputValue] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | undefined>();
  const [selectedCity, setSelectedCity] = useState<string | undefined>();
  const [showFilters, setShowFilters] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [sortBy, setSortBy] = useState<'distance' | 'rating' | 'popularity'>('distance');
  const [openNow, setOpenNow] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(searchInputValue), 300);
    return () => clearTimeout(timer);
  }, [searchInputValue]);

  const filters: DiscoveryFilters = {
    search: searchQuery || undefined,
    category_id: selectedCategoryId,
    city: selectedCity,
    is_open_now: openNow || undefined,
    sort_by: sortBy,
    page: 1,
    page_size: 20,
  };

  const isInitialState = !searchQuery && !selectedCategoryId && !openNow;

  // Queries
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => nativeDiscoveryService.getCategories(),
    staleTime: 1000 * 60 * 30,
  });

  const { data: cities = [] } = useQuery({
    queryKey: ['cities'],
    queryFn: () => nativeDiscoveryService.getCities(),
    staleTime: 1000 * 60 * 30,
  });

  const { data: businessesData, isLoading, refetch } = useQuery({
    queryKey: ['discovery', 'businesses', filters],
    queryFn: () => nativeDiscoveryService.discoverBusinesses(filters),
    staleTime: 1000 * 60 * 5,
  });

  const { data: recommendations = [] } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => nativeDiscoveryService.getRecommendations(6),
    enabled: isAuthenticated && isInitialState,
    staleTime: 1000 * 60 * 10,
  });

  const { data: popularData = [] } = useQuery({
    queryKey: ['popular-businesses', selectedCity, selectedCategoryId],
    queryFn: () => nativeDiscoveryService.getPopularBusinesses(selectedCity, selectedCategoryId, 6),
    enabled: isInitialState,
    staleTime: 1000 * 60 * 10,
  });

  const businesses = businessesData?.data || [];
  const popularBusinesses = popularData.map((item: any) => item.business || item);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['discovery'] });
    await queryClient.invalidateQueries({ queryKey: ['recommendations'] });
    await queryClient.invalidateQueries({ queryKey: ['popular-businesses'] });
    setRefreshing(false);
  }, [queryClient]);

  const handleBusinessPress = (businessId: number) => {
    navigation.navigate('BusinessDetail', { id: String(businessId) });
  };

  const clearSearch = () => {
    setSearchInputValue('');
    setSearchQuery('');
  };

  const renderBusinessCard = (business: BusinessWithDistance, isCompact: boolean = false) => (
    <TouchableOpacity
      key={business.id}
      testID={`business-card-${business.id}`}
      onPress={() => handleBusinessPress(business.id)}
      className={`rounded-xl overflow-hidden ${isCompact ? 'w-44 mr-3' : 'mb-4'} ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
      style={isCompact ? { width: 176 } : undefined}
    >
      {business.logo_url ? (
        <Image source={{ uri: business.logo_url }} className={`${isCompact ? 'h-24' : 'h-32'} w-full`} resizeMode="cover" />
      ) : (
        <View className={`${isCompact ? 'h-24' : 'h-32'} ${isDark ? 'bg-slate-700' : 'bg-slate-200'} items-center justify-center`}>
          <Icon name="storefront-outline" size={isCompact ? 28 : 40} color={isDark ? '#64748B' : '#94A3B8'} />
        </View>
      )}
      <View className={`${isCompact ? 'p-2' : 'p-4'}`}>
        <Text numberOfLines={1} className={`${isCompact ? 'text-sm' : 'text-lg'} font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{business.name}</Text>
        <Text numberOfLines={1} className={`${isCompact ? 'text-xs' : 'text-sm'} ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{business.category_name || business.description}</Text>
        <View className="flex-row items-center mt-1 gap-2">
          {business.rating !== undefined && business.rating > 0 && (
            <View className="flex-row items-center">
              <Icon name="star" size={isCompact ? 10 : 14} color="#F59E0B" />
              <Text className={`ml-1 ${isCompact ? 'text-xs' : 'text-sm'} ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{business.rating.toFixed(1)}</Text>
            </View>
          )}
          {business.is_open !== undefined && (
            <View className={`px-1.5 py-0.5 rounded ${business.is_open ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
              <Text className={`text-xs ${business.is_open ? 'text-emerald-600' : 'text-red-500'}`}>{business.is_open ? 'Open' : 'Closed'}</Text>
            </View>
          )}
          {business.distance_km !== undefined && !isCompact && (
            <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{business.distance_km.toFixed(1)} km</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderHorizontalSection = (title: string, icon: string, iconColor: string, data: BusinessWithDistance[]) => {
    if (data.length === 0) return null;
    return (
      <View className="mb-6">
        <View className="flex-row items-center mb-3 px-4">
          <Icon name={icon} size={20} color={iconColor} />
          <Text className={`ml-2 text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</Text>
        </View>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={data}
          keyExtractor={(item) => `${title}-${item.id}`}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          renderItem={({ item }) => renderBusinessCard(item, true)}
        />
      </View>
    );
  };

  return (
    <SafeAreaView testID="discover-screen" className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <View className="px-4 pt-2 pb-2">
        <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Discover</Text>
        <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Find the best services near you</Text>
      </View>

      {/* Search Bar + City + Filters */}
      <View className="px-4 mb-2">
        <View className="flex-row items-center gap-2">
          {/* City Selector */}
          <TouchableOpacity
            testID="city-selector"
            onPress={() => setShowCityPicker(true)}
            className={`flex-row items-center px-3 py-3 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
          >
            <Icon name="location" size={18} color="#3B82F6" />
            <Text numberOfLines={1} className={`ml-1 text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {selectedCity || 'City'}
            </Text>
            <Icon name="chevron-down" size={14} color={isDark ? '#94A3B8' : '#64748B'} />
          </TouchableOpacity>

          {/* Search Bar */}
          <View className={`flex-1 flex-row items-center px-3 py-2.5 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
            <Icon name="search" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
            <TextInput
              testID="discover-search-input"
              className={`flex-1 ml-2 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
              placeholder="Search..."
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              value={searchInputValue}
              onChangeText={setSearchInputValue}
            />
            {searchInputValue.length > 0 && (
              <TouchableOpacity onPress={clearSearch}>
                <Icon name="close-circle" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Button */}
          <TouchableOpacity
            testID="filter-button"
            onPress={() => setShowFilters(true)}
            className={`p-3 rounded-lg ${showFilters || openNow ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
          >
            <Icon name="options" size={20} color={showFilters || openNow ? 'white' : isDark ? '#94A3B8' : '#64748B'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Category Scroll */}
      <View className="mb-2">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          <TouchableOpacity
            testID="category-all"
            onPress={() => setSelectedCategoryId(undefined)}
            className={`px-4 py-2 rounded-full ${!selectedCategoryId ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
          >
            <Text className={`text-sm font-medium ${!selectedCategoryId ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>All</Text>
          </TouchableOpacity>
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              testID={`category-${category.id}`}
              onPress={() => setSelectedCategoryId(category.id)}
              className={`px-4 py-2 rounded-full ${selectedCategoryId === category.id ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
            >
              <Text className={`text-sm font-medium ${selectedCategoryId === category.id ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>{category.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Active Filters Summary */}
      {(openNow || sortBy !== 'distance') && (
        <View className="px-4 mb-2 flex-row flex-wrap gap-2">
          {openNow && (
            <View className="flex-row items-center px-2 py-1 rounded bg-emerald-500/20">
              <Text className="text-xs text-emerald-600 font-medium">Open Now</Text>
              <TouchableOpacity onPress={() => setOpenNow(false)} className="ml-1">
                <Icon name="close" size={12} color="#059669" />
              </TouchableOpacity>
            </View>
          )}
          {sortBy !== 'distance' && (
            <View className="flex-row items-center px-2 py-1 rounded bg-blue-500/20">
              <Text className="text-xs text-blue-600 font-medium">Sort: {sortBy}</Text>
              <TouchableOpacity onPress={() => setSortBy('distance')} className="ml-1">
                <Icon name="close" size={12} color="#3B82F6" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Main Content */}
      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {isLoading && (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#3B82F6" />
            <Text className={`mt-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Finding businesses...</Text>
          </View>
        )}

        {!isLoading && (
          <>
            {/* Recommendations Section - for authenticated users */}
            {isInitialState && isAuthenticated && recommendations.length > 0 && renderHorizontalSection('Recommended for You', 'sparkles', '#8B5CF6', recommendations)}

            {/* Popular Section */}
            {isInitialState && popularBusinesses.length > 0 && renderHorizontalSection('Popular Near You', 'trending-up', '#F97316', popularBusinesses)}

            {/* Results Header */}
            {!isInitialState && businessesData && (
              <View className="px-4 mb-3">
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Found <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{businessesData.total || businesses.length}</Text> businesses
                </Text>
              </View>
            )}

            {/* All Businesses Header */}
            {isInitialState && businesses.length > 0 && (
              <View className="px-4 mb-3">
                <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>All Businesses</Text>
              </View>
            )}

            {/* Business Grid */}
            <View className="px-4">
              {businesses.length === 0 && !isLoading ? (
                <View className="items-center py-12">
                  <Icon name="search-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
                  <Text className={`text-lg font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>No businesses found</Text>
                  <Text className={`text-center mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Try adjusting your filters or search query</Text>
                </View>
              ) : (
                businesses.map((business) => renderBusinessCard(business))
              )}
            </View>
            <View className="h-8" />
          </>
        )}
      </ScrollView>

      {/* City Picker Modal */}
      <Modal visible={showCityPicker} transparent animationType="slide" onRequestClose={() => setShowCityPicker(false)}>
        <View className="flex-1 justify-end bg-black/50">
          <View className={`rounded-t-3xl ${isDark ? 'bg-slate-900' : 'bg-white'}`} style={{ maxHeight: '70%' }}>
            <View className="flex-row items-center justify-between p-4 border-b border-slate-200">
              <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Select City</Text>
              <TouchableOpacity onPress={() => setShowCityPicker(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>
            <ScrollView className="p-4">
              <TouchableOpacity
                onPress={() => { setSelectedCity(undefined); setShowCityPicker(false); }}
                className={`flex-row items-center justify-between p-4 rounded-lg mb-2 ${!selectedCity ? 'bg-blue-500/10' : ''}`}
              >
                <Text className={`${!selectedCity ? 'text-blue-500 font-medium' : isDark ? 'text-white' : 'text-slate-900'}`}>All Cities</Text>
                {!selectedCity && <Icon name="checkmark" size={20} color="#3B82F6" />}
              </TouchableOpacity>
              {cities.map((city) => (
                <TouchableOpacity
                  key={city.name}
                  onPress={() => { setSelectedCity(city.name); setShowCityPicker(false); }}
                  className={`flex-row items-center justify-between p-4 rounded-lg mb-2 ${selectedCity === city.name ? 'bg-blue-500/10' : ''}`}
                >
                  <View>
                    <Text className={`${selectedCity === city.name ? 'text-blue-500 font-medium' : isDark ? 'text-white' : 'text-slate-900'}`}>{city.name}</Text>
                    <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{city.business_count} businesses</Text>
                  </View>
                  {selectedCity === city.name && <Icon name="checkmark" size={20} color="#3B82F6" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Filters Modal */}
      <Modal visible={showFilters} transparent animationType="slide" onRequestClose={() => setShowFilters(false)}>
        <View className="flex-1 justify-end bg-black/50">
          <View className={`rounded-t-3xl ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
            <View className="flex-row items-center justify-between p-4 border-b border-slate-200">
              <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Filters</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>
            <View className="p-4">
              {/* Open Now Toggle */}
              <View className="flex-row items-center justify-between py-4 border-b border-slate-200">
                <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Open Now</Text>
                <Switch value={openNow} onValueChange={setOpenNow} trackColor={{ true: '#3B82F6' }} />
              </View>

              {/* Sort By */}
              <View className="py-4">
                <Text className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Sort By</Text>
                <View className="flex-row gap-2">
                  {(['distance', 'rating', 'popularity'] as const).map((option) => (
                    <TouchableOpacity
                      key={option}
                      onPress={() => setSortBy(option)}
                      className={`flex-1 py-3 rounded-lg items-center ${sortBy === option ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
                    >
                      <Text className={`text-sm font-medium ${sortBy === option ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Apply Button */}
              <TouchableOpacity
                onPress={() => setShowFilters(false)}
                className="bg-blue-500 py-4 rounded-xl items-center mt-4"
              >
                <Text className="text-white font-semibold">Apply Filters</Text>
              </TouchableOpacity>

              {/* Reset Button */}
              <TouchableOpacity
                onPress={() => { setOpenNow(false); setSortBy('distance'); setShowFilters(false); }}
                className="py-4 items-center"
              >
                <Text className={`font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Reset Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

