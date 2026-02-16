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
interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: string;
  status: 'active' | 'inactive' | 'suspended';
  created_at: string;
  last_login?: string;
}

// Native API service
const nativeUserService = {
  async getUsers(role?: string, search?: string): Promise<{ data: AdminUser[]; total: number }> {
    const params = new URLSearchParams();
    if (role && role !== 'all') params.append('role', role);
    if (search) params.append('search', search);
    const query = params.toString();
    return nativeApiClient.get<{ data: AdminUser[]; total: number }>(`/admin/users${query ? `?${query}` : ''}`);
  },
  async suspendUser(userId: number): Promise<void> {
    await nativeApiClient.post(`/admin/users/${userId}/suspend`);
  },
  async activateUser(userId: number): Promise<void> {
    await nativeApiClient.post(`/admin/users/${userId}/activate`);
  },
};

const ROLE_TABS = ['all', 'customer', 'business_owner', 'admin'] as const;
type RoleFilter = typeof ROLE_TABS[number];

export default function UsersScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<RoleFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-users', activeTab, searchQuery],
    queryFn: () => nativeUserService.getUsers(activeTab, searchQuery),
    staleTime: 1000 * 60,
  });

  const users = data?.data || [];

  const suspendMutation = useMutation({
    mutationFn: (userId: number) => nativeUserService.suspendUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      Alert.alert('Success', 'User suspended');
    },
    onError: () => Alert.alert('Error', 'Failed to suspend user'),
  });

  const activateMutation = useMutation({
    mutationFn: (userId: number) => nativeUserService.activateUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      Alert.alert('Success', 'User activated');
    },
    onError: () => Alert.alert('Error', 'Failed to activate user'),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleSuspend = (user: AdminUser) => {
    Alert.alert('Suspend User', `Suspend "${user.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Suspend', style: 'destructive', onPress: () => suspendMutation.mutate(user.id) },
    ]);
  };

  const handleActivate = (user: AdminUser) => {
    Alert.alert('Activate User', `Activate "${user.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Activate', onPress: () => activateMutation.mutate(user.id) },
    ]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return { bg: 'bg-green-100', text: 'text-green-700' };
      case 'inactive': return { bg: 'bg-slate-100', text: 'text-slate-700' };
      case 'suspended': return { bg: 'bg-red-100', text: 'text-red-700' };
      default: return { bg: 'bg-slate-100', text: 'text-slate-700' };
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'customer': return 'Customer';
      case 'business_owner': return 'Business Owner';
      case 'admin': return 'Admin';
      case 'super_admin': return 'Super Admin';
      default: return role;
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString();

  const renderUser = ({ item }: { item: AdminUser }) => {
    const statusColors = getStatusColor(item.status);
    const isProcessing = suspendMutation.isPending || activateMutation.isPending;

    return (
      <TouchableOpacity
        onPress={() => router.push(`/user/${item.id}`)}
        className={`mx-4 mb-3 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}
      >
        <View className="flex-row items-start justify-between mb-2">
          <View className="flex-row items-center flex-1">
            <View className="w-10 h-10 rounded-full bg-blue-500 items-center justify-center mr-3">
              <Text className="text-white font-bold">{item.name.charAt(0).toUpperCase()}</Text>
            </View>
            <View className="flex-1">
              <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
              <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.email}</Text>
            </View>
          </View>
          <View className={`px-2 py-1 rounded-full ${statusColors.bg}`}>
            <Text className={`text-xs font-medium capitalize ${statusColors.text}`}>{item.status}</Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between mt-3">
          <View className={`px-2 py-1 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
            <Text className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{getRoleLabel(item.role)}</Text>
          </View>
          {item.status === 'active' ? (
            <TouchableOpacity
              onPress={() => handleSuspend(item)}
              disabled={isProcessing}
              className="px-3 py-1.5 bg-red-500 rounded-lg"
            >
              <Text className="text-white text-xs font-medium">Suspend</Text>
            </TouchableOpacity>
          ) : item.status === 'suspended' ? (
            <TouchableOpacity
              onPress={() => handleActivate(item)}
              disabled={isProcessing}
              className="px-3 py-1.5 bg-green-500 rounded-lg"
            >
              <Text className="text-white text-xs font-medium">Activate</Text>
            </TouchableOpacity>
          ) : (
            <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Joined {formatDate(item.created_at)}</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`} edges={['top']}>
      {/* Header */}
      <View className="px-4 pt-4 pb-2">
        <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Users</Text>
        <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {data?.total || 0} users
        </Text>
      </View>

      {/* Search */}
      <View className="px-4 pb-3">
        <View className={`flex-row items-center px-4 py-2 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
          <Ionicons name="search-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
          <TextInput
            className={`flex-1 ml-2 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
            placeholder="Search users..."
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

      {/* Role Tabs */}
      <View className="px-4 pb-3">
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={ROLE_TABS}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => setActiveTab(item)}
              className={`mr-2 px-4 py-2 rounded-full ${
                activeTab === item ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-white'
              }`}
            >
              <Text className={`text-sm font-medium ${
                activeTab === item ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'
              }`}>
                {item === 'all' ? 'All' : getRoleLabel(item)}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Users List */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text className={`mt-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading users...</Text>
        </View>
      ) : (
        <FlatList
          data={users}
          renderItem={renderUser}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={isDark ? '#94A3B8' : '#64748B'} />
          }
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-12">
              <Ionicons name="people-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text className={`mt-3 text-base ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No users found
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

