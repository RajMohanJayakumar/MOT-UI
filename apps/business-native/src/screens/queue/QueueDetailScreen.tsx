import React, { useState } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';

type QueueDetailRouteProp = RouteProp<RootStackParamList, 'QueueDetail'>;

interface QueueEntry {
  id: number;
  token: string;
  status: string;
  position: number;
  party_size: number;
  customer_id?: number;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  notes?: string;
  service_type?: string;
  created_at: string;
  called_at?: string;
  serving_started_at?: string;
  completed_at?: string;
  estimated_wait_time?: number;
}

// Native queue detail service
const nativeQueueDetailService = {
  async getEntry(entryId: number): Promise<QueueEntry> {
    return nativeApiClient.get<QueueEntry>(`/queue/${entryId}`);
  },
  async updateStatus(entryId: number, status: string): Promise<QueueEntry> {
    return nativeApiClient.patch<QueueEntry>(`/queue/${entryId}/status`, { status });
  },
  async callCustomer(entryId: number): Promise<QueueEntry> {
    return nativeApiClient.post<QueueEntry>(`/queue/${entryId}/call`, {});
  },
  async startServing(entryId: number): Promise<QueueEntry> {
    return nativeApiClient.post<QueueEntry>(`/queue/${entryId}/serve`, {});
  },
  async completeService(entryId: number): Promise<QueueEntry> {
    return nativeApiClient.post<QueueEntry>(`/queue/${entryId}/complete`, {});
  },
  async cancelEntry(entryId: number, reason?: string): Promise<void> {
    await nativeApiClient.delete(`/queue/${entryId}`, { data: { reason } });
  },
};

const statusColors: Record<string, { bg: string; text: string; icon: string }> = {
  waiting: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: 'time' },
  called: { bg: 'bg-blue-100', text: 'text-blue-700', icon: 'megaphone' },
  serving: { bg: 'bg-green-100', text: 'text-green-700', icon: 'person' },
  completed: { bg: 'bg-slate-100', text: 'text-slate-700', icon: 'checkmark-circle' },
  cancelled: { bg: 'bg-red-100', text: 'text-red-700', icon: 'close-circle' },
  no_show: { bg: 'bg-orange-100', text: 'text-orange-700', icon: 'alert-circle' },
};

export default function QueueDetailScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const route = useRoute<QueueDetailRouteProp>();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { id } = route.params;
  const entryId = parseInt(id, 10);

  const [refreshing, setRefreshing] = useState(false);

  // Fetch queue entry details
  const { data: entry, isLoading, refetch } = useQuery({
    queryKey: ['queue-detail', entryId],
    queryFn: () => nativeQueueDetailService.getEntry(entryId),
    enabled: !!entryId,
  });

  // Call customer mutation
  const callMutation = useMutation({
    mutationFn: () => nativeQueueDetailService.callCustomer(entryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queue-detail', entryId] });
      queryClient.invalidateQueries({ queryKey: ['business-queue'] });
      Alert.alert('Customer Called', 'The customer has been notified');
    },
    onError: () => Alert.alert('Error', 'Failed to call customer'),
  });

  // Start serving mutation
  const serveMutation = useMutation({
    mutationFn: () => nativeQueueDetailService.startServing(entryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queue-detail', entryId] });
      queryClient.invalidateQueries({ queryKey: ['business-queue'] });
      Alert.alert('Service Started', 'Now serving this customer');
    },
    onError: () => Alert.alert('Error', 'Failed to start serving'),
  });

  // Complete service mutation
  const completeMutation = useMutation({
    mutationFn: () => nativeQueueDetailService.completeService(entryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queue-detail', entryId] });
      queryClient.invalidateQueries({ queryKey: ['business-queue'] });
      Alert.alert('Service Completed', 'Customer has been served');
      navigation.goBack();
    },
    onError: () => Alert.alert('Error', 'Failed to complete service'),
  });

  // Cancel entry mutation
  const cancelMutation = useMutation({
    mutationFn: (reason: string) => nativeQueueDetailService.cancelEntry(entryId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queue-detail', entryId] });
      queryClient.invalidateQueries({ queryKey: ['business-queue'] });
      Alert.alert('Entry Cancelled', 'Queue entry has been removed');
      navigation.goBack();
    },
    onError: () => Alert.alert('Error', 'Failed to cancel entry'),
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleCall = () => {
    if (entry?.customer_phone) {
      Linking.openURL(`tel:${entry.customer_phone}`);
    }
  };

  const handleCancel = () => {
    Alert.alert('Cancel Entry', 'Are you sure you want to remove this customer from the queue?', [
      { text: 'No', style: 'cancel' },
      { text: 'Yes', style: 'destructive', onPress: () => cancelMutation.mutate('Cancelled by business') },
    ]);
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatWaitTime = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  };

  if (isLoading) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  if (!entry) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <Icon name="alert-circle" size={64} color="#EF4444" />
        <Text className={`text-lg font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Entry Not Found
        </Text>
      </View>
    );
  }

  const statusConfig = statusColors[entry.status] || { bg: 'bg-slate-100', text: 'text-slate-700', icon: 'help-circle' };
  const waitTime = Math.floor((Date.now() - new Date(entry.created_at).getTime()) / 60000);
  const isActive = ['waiting', 'called', 'serving'].includes(entry.status);

  return (
    <ScrollView
      className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View className="p-4">
        {/* Entry Header */}
        <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <View className="w-14 h-14 rounded-full bg-blue-500 items-center justify-center mr-4">
                <Text className="text-white font-bold text-xl">#{entry.position}</Text>
              </View>
              <View>
                <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Token #{entry.token}
                </Text>
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Joined at {formatTime(entry.created_at)}
                </Text>
              </View>
            </View>
            <View className={`px-3 py-1 rounded-full ${statusConfig.bg}`}>
              <Text className={`text-sm font-medium ${statusConfig.text} capitalize`}>{entry.status}</Text>
            </View>
          </View>

          {/* Wait Time */}
          <View className="flex-row items-center">
            <Icon name="time-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
            <Text className={`ml-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Waiting for {formatWaitTime(waitTime)}
            </Text>
            {entry.estimated_wait_time && (
              <Text className={`ml-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                (Est. {formatWaitTime(entry.estimated_wait_time)})
              </Text>
            )}
          </View>
        </View>

        {/* Customer Info */}
        <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Customer Information
          </Text>

          <View className="flex-row items-center mb-3">
            <Icon name="person-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
            <Text className={`ml-3 flex-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {entry.customer_name || 'Anonymous'}
            </Text>
          </View>

          <View className="flex-row items-center mb-3">
            <Icon name="people-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
            <Text className={`ml-3 flex-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Party of {entry.party_size}
            </Text>
          </View>

          {entry.customer_phone && (
            <TouchableOpacity onPress={handleCall} className="flex-row items-center mb-3">
              <Icon name="call-outline" size={20} color="#3B82F6" />
              <Text className="ml-3 flex-1 text-blue-500">{entry.customer_phone}</Text>
            </TouchableOpacity>
          )}

          {entry.service_type && (
            <View className="flex-row items-center">
              <Icon name="construct-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
              <Text className={`ml-3 flex-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {entry.service_type}
              </Text>
            </View>
          )}
        </View>

        {/* Notes */}
        {entry.notes && (
          <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <Text className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Notes
            </Text>
            <Text className={`${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{entry.notes}</Text>
          </View>
        )}

        {/* Timeline */}
        <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Timeline
          </Text>

          <View className="flex-row items-center mb-3">
            <View className="w-8 h-8 rounded-full bg-blue-500 items-center justify-center">
              <Icon name="add" size={16} color="white" />
            </View>
            <View className="ml-3">
              <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Joined Queue</Text>
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {formatTime(entry.created_at)}
              </Text>
            </View>
          </View>

          {entry.called_at && (
            <View className="flex-row items-center mb-3">
              <View className="w-8 h-8 rounded-full bg-yellow-500 items-center justify-center">
                <Icon name="megaphone" size={16} color="white" />
              </View>
              <View className="ml-3">
                <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Called</Text>
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {formatTime(entry.called_at)}
                </Text>
              </View>
            </View>
          )}

          {entry.serving_started_at && (
            <View className="flex-row items-center mb-3">
              <View className="w-8 h-8 rounded-full bg-green-500 items-center justify-center">
                <Icon name="person" size={16} color="white" />
              </View>
              <View className="ml-3">
                <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Started Serving</Text>
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {formatTime(entry.serving_started_at)}
                </Text>
              </View>
            </View>
          )}

          {entry.completed_at && (
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-full bg-slate-500 items-center justify-center">
                <Icon name="checkmark" size={16} color="white" />
              </View>
              <View className="ml-3">
                <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Completed</Text>
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {formatTime(entry.completed_at)}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Actions */}
        {isActive && (
          <View className="gap-3 mb-6">
            {entry.status === 'waiting' && (
              <TouchableOpacity
                onPress={() => callMutation.mutate()}
                disabled={callMutation.isPending}
                className={`py-4 rounded-xl items-center flex-row justify-center ${
                  callMutation.isPending ? 'bg-yellow-300' : 'bg-yellow-500'
                }`}
              >
                {callMutation.isPending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Icon name="megaphone" size={20} color="white" />
                    <Text className="text-white font-semibold text-lg ml-2">Call Customer</Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {entry.status === 'called' && (
              <TouchableOpacity
                onPress={() => serveMutation.mutate()}
                disabled={serveMutation.isPending}
                className={`py-4 rounded-xl items-center flex-row justify-center ${
                  serveMutation.isPending ? 'bg-blue-300' : 'bg-blue-500'
                }`}
              >
                {serveMutation.isPending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Icon name="person" size={20} color="white" />
                    <Text className="text-white font-semibold text-lg ml-2">Start Serving</Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {entry.status === 'serving' && (
              <TouchableOpacity
                onPress={() => completeMutation.mutate()}
                disabled={completeMutation.isPending}
                className={`py-4 rounded-xl items-center flex-row justify-center ${
                  completeMutation.isPending ? 'bg-green-300' : 'bg-green-500'
                }`}
              >
                {completeMutation.isPending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Icon name="checkmark-done" size={20} color="white" />
                    <Text className="text-white font-semibold text-lg ml-2">Complete Service</Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={handleCancel}
              disabled={cancelMutation.isPending}
              className="py-4 rounded-xl items-center flex-row justify-center bg-red-100"
            >
              {cancelMutation.isPending ? (
                <ActivityIndicator color="#EF4444" />
              ) : (
                <>
                  <Icon name="close-circle" size={20} color="#EF4444" />
                  <Text className="text-red-500 font-semibold text-lg ml-2">Remove from Queue</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

