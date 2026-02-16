import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  useColorScheme,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';

// Types
interface AdminBusiness {
  id: number;
  name: string;
  email: string;
  phone?: string;
  status: 'pending' | 'approved' | 'rejected';
  category_name?: string;
  created_at: string;
  owner_name?: string;
}

// Native API service
const nativeBusinessService = {
  async getBusinesses(status?: string, search?: string): Promise<{ data: AdminBusiness[]; total: number }> {
    const params = new URLSearchParams();
    if (status && status !== 'all') params.append('status', status);
    if (search) params.append('search', search);
    const query = params.toString();
    return nativeApiClient.get<{ data: AdminBusiness[]; total: number }>(`/admin/businesses${query ? `?${query}` : ''}`);
  },
  async approveBusiness(businessId: number): Promise<void> {
    await nativeApiClient.post(`/admin/businesses/${businessId}/approve`);
  },
  async rejectBusiness(businessId: number, reason: string): Promise<void> {
    await nativeApiClient.post(`/admin/businesses/${businessId}/reject`, { reason });
  },
};

const STATUS_TABS = ['pending', 'approved', 'rejected', 'all'] as const;
type StatusFilter = typeof STATUS_TABS[number];

export default function BusinessesScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<StatusFilter>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-businesses', activeTab, searchQuery],
    queryFn: () => nativeBusinessService.getBusinesses(activeTab, searchQuery),
    staleTime: 1000 * 60, // 1 minute
  });

  const businesses = data?.data || [];

  const approveMutation = useMutation({
    mutationFn: (businessId: number) => nativeBusinessService.approveBusiness(businessId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-businesses'] });
      Alert.alert('Success', 'Business approved successfully');
    },
    onError: () => Alert.alert('Error', 'Failed to approve business'),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ businessId, reason }: { businessId: number; reason: string }) =>
      nativeBusinessService.rejectBusiness(businessId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-businesses'] });
      Alert.alert('Success', 'Business rejected');
    },
    onError: () => Alert.alert('Error', 'Failed to reject business'),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleApprove = (business: AdminBusiness) => {
    Alert.alert('Approve Business', `Approve "${business.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Approve', onPress: () => approveMutation.mutate(business.id) },
    ]);
  };

  const handleReject = (business: AdminBusiness) => {
    Alert.prompt(
      'Reject Business',
      `Enter reason for rejecting "${business.name}":`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: (reason) => {
            if (reason) rejectMutation.mutate({ businessId: business.id, reason });
          },
        },
      ],
      'plain-text'
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return { bg: 'bg-amber-100', text: 'text-amber-700' };
      case 'approved': return { bg: 'bg-green-100', text: 'text-green-700' };
      case 'rejected': return { bg: 'bg-red-100', text: 'text-red-700' };
      default: return { bg: 'bg-slate-100', text: 'text-slate-700' };
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString();

  const renderBusiness = ({ item }: { item: AdminBusiness }) => {
    const statusColors = getStatusColor(item.status);
    const isProcessing = approveMutation.isPending || rejectMutation.isPending;

    return (
      <TouchableOpacity
        onPress={() => router.push(`/business/${item.id}`)}
        className={`mx-4 mb-3 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}
      >
        <View className="flex-row items-start justify-between mb-2">
          <View className="flex-1">
            <Text className={`font-semibold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
            {item.owner_name && (
              <Text className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>by {item.owner_name}</Text>
            )}
          </View>
          <View className={`px-2 py-1 rounded-full ${statusColors.bg}`}>
            <Text className={`text-xs font-medium capitalize ${statusColors.text}`}>{item.status}</Text>
          </View>
        </View>

        <View className="flex-row items-center mb-2">
          <Ionicons name="mail-outline" size={14} color={isDark ? '#94A3B8' : '#64748B'} />
          <Text className={`ml-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.email}</Text>
        </View>

        {item.category_name && (
          <View className={`self-start px-2 py-1 rounded-full mb-3 ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
            <Text className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{item.category_name}</Text>
          </View>
        )}

        <View className="flex-row items-center justify-between">
          <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Created {formatDate(item.created_at)}</Text>
          {item.status === 'pending' && (
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={() => handleApprove(item)}
                disabled={isProcessing}
                className="px-3 py-1.5 bg-green-500 rounded-lg"
              >
                <Text className="text-white text-xs font-medium">Approve</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleReject(item)}
                disabled={isProcessing}
                className="px-3 py-1.5 bg-red-500 rounded-lg"
              >
                <Text className="text-white text-xs font-medium">Reject</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`} edges={['top']}>
      {/* Header */}
      <View className="px-4 pt-4 pb-2">
        <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Businesses</Text>
        <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {data?.total || 0} businesses
        </Text>
      </View>

      {/* Search */}
      <View className="px-4 pb-3">
        <View className={`flex-row items-center px-4 py-2 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
          <Ionicons name="search-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
          <TextInput
            className={`flex-1 ml-2 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
            placeholder="Search businesses..."
            placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Status Tabs */}
      <View className="px-4 pb-3">
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={STATUS_TABS}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => setActiveTab(item)}
              className={`mr-2 px-4 py-2 rounded-full ${
                activeTab === item ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-white'
              }`}
            >
              <Text className={`text-sm font-medium capitalize ${
                activeTab === item ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'
              }`}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Businesses List */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text className={`mt-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading businesses...</Text>
        </View>
      ) : (
        <FlatList
          data={businesses}
          renderItem={renderBusiness}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={isDark ? '#94A3B8' : '#64748B'} />
          }
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-12">
              <Ionicons name="business-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text className={`mt-3 text-base ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No businesses found
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

