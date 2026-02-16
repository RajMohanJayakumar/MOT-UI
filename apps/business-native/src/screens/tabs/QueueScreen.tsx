import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  FlatList,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import { useNativeAuth } from '@mot/auth/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface QueueEntry {
  id: number;
  token: string;
  status: string;
  position: number;
  party_size: number;
  customer_name?: string;
  customer_phone?: string;
  notes?: string;
  created_at: string;
  estimated_wait_time?: number;
}

interface QueueStats {
  total_waiting: number;
  avg_wait_time: number;
  currently_serving: number;
}

// Native queue service
const nativeQueueService = {
  async getQueueEntries(businessId: number, status?: string): Promise<{ data: QueueEntry[]; total: number; stats: QueueStats }> {
    const params = status && status !== 'all' ? { status } : {};
    return nativeApiClient.get<{ data: QueueEntry[]; total: number; stats: QueueStats }>(`/business/${businessId}/queue`, { params });
  },
  async callNext(businessId: number): Promise<QueueEntry> {
    return nativeApiClient.post<QueueEntry>(`/business/${businessId}/queue/call-next`, {});
  },
  async updateEntryStatus(entryId: number, status: string): Promise<QueueEntry> {
    return nativeApiClient.patch<QueueEntry>(`/queue/${entryId}/status`, { status });
  },
  async completeService(entryId: number): Promise<QueueEntry> {
    return nativeApiClient.post<QueueEntry>(`/queue/${entryId}/complete`, {});
  },
  async cancelEntry(entryId: number): Promise<void> {
    await nativeApiClient.delete(`/queue/${entryId}`);
  },
};

const statusColors: Record<string, { bg: string; text: string }> = {
  waiting: { bg: 'bg-yellow-100', text: 'text-yellow-700' },
  called: { bg: 'bg-blue-100', text: 'text-blue-700' },
  serving: { bg: 'bg-green-100', text: 'text-green-700' },
  completed: { bg: 'bg-slate-100', text: 'text-slate-700' },
  cancelled: { bg: 'bg-red-100', text: 'text-red-700' },
};

export default function QueueScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();
  const { businessId: authBusinessId } = useNativeAuth();

  const businessId = authBusinessId || 0;
  const [refreshing, setRefreshing] = useState(false);

  // Fetch queue entries
  const { data: queueData, isLoading, refetch } = useQuery({
    queryKey: ['business-queue', businessId],
    queryFn: () => nativeQueueService.getQueueEntries(businessId),
    enabled: !!businessId,
    refetchInterval: 15000, // Poll every 15 seconds
  });

  // Call next mutation
  const callNextMutation = useMutation({
    mutationFn: () => nativeQueueService.callNext(businessId),
    onSuccess: (entry) => {
      queryClient.invalidateQueries({ queryKey: ['business-queue'] });
      Alert.alert('Customer Called', `Token #${entry.token} - ${entry.customer_name || 'Customer'}`);
    },
    onError: () => Alert.alert('Error', 'No customers waiting in queue'),
  });

  // Complete service mutation
  const completeMutation = useMutation({
    mutationFn: (entryId: number) => nativeQueueService.completeService(entryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-queue'] });
      Alert.alert('Success', 'Service completed');
    },
    onError: () => Alert.alert('Error', 'Failed to complete service'),
  });

  // Cancel entry mutation
  const cancelMutation = useMutation({
    mutationFn: (entryId: number) => nativeQueueService.cancelEntry(entryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-queue'] });
      Alert.alert('Success', 'Queue entry cancelled');
    },
    onError: () => Alert.alert('Error', 'Failed to cancel entry'),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleCancel = (entry: QueueEntry) => {
    Alert.alert('Cancel Entry', `Remove ${entry.customer_name || `Token #${entry.token}`} from queue?`, [
      { text: 'No', style: 'cancel' },
      { text: 'Yes', style: 'destructive', onPress: () => cancelMutation.mutate(entry.id) },
    ]);
  };

  const entries = queueData?.data || [];
  const stats = queueData?.stats || { total_waiting: 0, avg_wait_time: 0, currently_serving: 0 };

  // Filter to show only active entries (waiting, called, serving)
  const activeEntries = entries.filter(e => ['waiting', 'called', 'serving'].includes(e.status));

  const formatWaitTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  };

  const renderEntry = ({ item }: { item: QueueEntry }) => {
    const color = statusColors[item.status] || { bg: 'bg-slate-100', text: 'text-slate-700' };
    const waitTime = Math.floor((Date.now() - new Date(item.created_at).getTime()) / 60000);

    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('QueueDetail', { id: String(item.id) })}
        className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
      >
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center">
            <View className="w-10 h-10 rounded-full bg-blue-500 items-center justify-center mr-3">
              <Text className="text-white font-bold">#{item.position}</Text>
            </View>
            <View>
              <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {item.customer_name || `Token #${item.token}`}
              </Text>
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Party of {item.party_size} • Waiting {formatWaitTime(waitTime)}
              </Text>
            </View>
          </View>
          <View className={`px-2 py-1 rounded ${color.bg}`}>
            <Text className={`text-xs font-medium ${color.text} capitalize`}>{item.status}</Text>
          </View>
        </View>

        {item.notes && (
          <View className={`mt-2 p-2 rounded ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
            <Text className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{item.notes}</Text>
          </View>
        )}

        <View className="flex-row items-center justify-end mt-3 gap-2">
          {item.status === 'serving' && (
            <TouchableOpacity
              onPress={() => completeMutation.mutate(item.id)}
              disabled={completeMutation.isPending}
              className="flex-row items-center bg-green-500 px-3 py-2 rounded-lg"
            >
              <Icon name="checkmark" size={16} color="white" />
              <Text className="text-white font-medium ml-1">Complete</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => handleCancel(item)}
            disabled={cancelMutation.isPending}
            className="flex-row items-center bg-red-100 px-3 py-2 rounded-lg"
          >
            <Icon name="close" size={16} color="#EF4444" />
            <Text className="text-red-500 font-medium ml-1">Cancel</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <View className="px-4 pt-4 pb-2 flex-row items-center justify-between">
        <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Queue</Text>
        <TouchableOpacity
          onPress={() => callNextMutation.mutate()}
          disabled={callNextMutation.isPending || stats.total_waiting === 0}
          className={`px-4 py-2 rounded-lg flex-row items-center ${
            stats.total_waiting > 0 ? 'bg-blue-500' : 'bg-slate-300'
          }`}
        >
          {callNextMutation.isPending ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <>
              <Icon name="megaphone" size={18} color="white" />
              <Text className="text-white font-medium ml-2">Call Next</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View className="flex-row px-4 py-3 gap-3">
        <View className={`flex-1 p-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {stats.total_waiting}
          </Text>
          <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Waiting</Text>
        </View>
        <View className={`flex-1 p-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {formatWaitTime(stats.avg_wait_time)}
          </Text>
          <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Avg. Wait</Text>
        </View>
        <View className={`flex-1 p-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {stats.currently_serving}
          </Text>
          <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Serving</Text>
        </View>
      </View>

      {/* Queue List */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : activeEntries.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Icon name="people-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Queue Empty</Text>
          <Text className={`text-center mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No customers in queue at the moment
          </Text>
        </View>
      ) : (
        <FlatList
          data={activeEntries}
          renderItem={renderEntry}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </SafeAreaView>
  );
}

