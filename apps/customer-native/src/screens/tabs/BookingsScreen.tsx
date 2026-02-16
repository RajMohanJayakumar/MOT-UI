import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  useColorScheme,
  ActivityIndicator,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';

type BookingType = 'all' | 'appointment' | 'queue' | 'table';

interface Booking {
  id: number;
  type: 'appointment' | 'queue' | 'table' | 'slot';
  business_id: number;
  business_name: string;
  status: string;
  date: string;
  time?: string;
  details: {
    position?: number;
    party_size?: number;
    service_type?: string;
    estimated_wait_minutes?: number;
  };
}

interface QueueEntry {
  id: number;
  business_id: number;
  business_name?: string;
  position?: number;
  party_size?: number;
  status: string;
  estimated_wait_minutes?: number;
  created_at: string;
}

const nativeBookingService = {
  async getAllBookings(): Promise<Booking[]> {
    return nativeApiClient.get<Booking[]>('/customer/bookings');
  },
  async getActiveQueueEntries(): Promise<QueueEntry[]> {
    return nativeApiClient.get<QueueEntry[]>('/customer/queue/active');
  },
  async leaveQueue(queueId: number): Promise<void> {
    await nativeApiClient.delete(`/queue/${queueId}`);
  },
};

export default function BookingsScreen() {
  const queryClient = useQueryClient();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [filter, setFilter] = useState<BookingType>('all');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { data: bookings = [], isLoading, refetch: refetchBookings } = useQuery({
    queryKey: ['all-bookings'],
    queryFn: () => nativeBookingService.getAllBookings(),
    staleTime: 1000 * 60,
  });

  const { data: activeQueueEntries = [], refetch: refetchQueue } = useQuery({
    queryKey: ['active-queue-entries'],
    queryFn: () => nativeBookingService.getActiveQueueEntries(),
    staleTime: 1000 * 30,
  });

  const leaveQueueMutation = useMutation({
    mutationFn: (queueId: number) => nativeBookingService.leaveQueue(queueId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-queue-entries'] });
      queryClient.invalidateQueries({ queryKey: ['all-bookings'] });
      Alert.alert('Success', 'You have left the queue');
    },
    onError: () => {
      Alert.alert('Error', 'Failed to leave queue');
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchBookings(), refetchQueue()]);
    setRefreshing(false);
  }, [refetchBookings, refetchQueue]);

  const handleLeaveQueue = (queueId: number) => {
    Alert.alert('Leave Queue', 'Are you sure you want to leave the queue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => leaveQueueMutation.mutate(queueId) },
    ]);
  };

  const filteredBookings = filter === 'all' ? bookings : bookings.filter((b) => b.type === filter);

  const stats = {
    total: bookings.length,
    appointments: bookings.filter((b) => b.type === 'appointment').length,
    queue: bookings.filter((b) => b.type === 'queue').length,
    tables: bookings.filter((b) => b.type === 'table').length,
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'appointment': return 'calendar';
      case 'queue': return 'people';
      case 'table': return 'restaurant';
      default: return 'receipt';
    }
  };

  const getStatusColor = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('waiting') || s.includes('pending')) return { bg: 'bg-amber-500/10', text: 'text-amber-500' };
    if (s.includes('confirmed') || s.includes('ready')) return { bg: 'bg-blue-500/10', text: 'text-blue-500' };
    if (s.includes('completed') || s.includes('served')) return { bg: 'bg-emerald-500/10', text: 'text-emerald-500' };
    if (s.includes('cancelled')) return { bg: 'bg-red-500/10', text: 'text-red-500' };
    return { bg: 'bg-slate-500/10', text: 'text-slate-500' };
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  const renderActiveQueueWidget = (entry: QueueEntry) => {
    const isAlmostReady = entry.position && entry.position <= 3;
    return (
      <View
        key={entry.id}
        className={`rounded-2xl p-4 mb-3 border-2 ${isAlmostReady ? 'bg-amber-50 border-amber-400' : 'bg-purple-50 border-purple-300'} ${isDark ? 'bg-opacity-10' : ''}`}
      >
        {isAlmostReady && (
          <View className="absolute top-2 right-2 flex-row items-center px-2 py-1 bg-amber-500 rounded-full">
            <Icon name="notifications" size={12} color="white" />
            <Text className="text-white text-xs font-bold ml-1">Almost your turn!</Text>
          </View>
        )}

        <View className="flex-row items-center gap-4">
          {/* Position Circle */}
          <View className={`w-16 h-16 rounded-full items-center justify-center ${isAlmostReady ? 'bg-amber-500' : 'bg-purple-600'}`}>
            <Text className="text-white text-xs opacity-80">#</Text>
            <Text className="text-white text-2xl font-bold -mt-1">{entry.position || '?'}</Text>
          </View>

          {/* Details */}
          <View className="flex-1">
            <Text numberOfLines={1} className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {entry.business_name || 'Queue'}
            </Text>
            <View className="flex-row items-center gap-3 mt-1">
              <View className="flex-row items-center gap-1">
                <Icon name="people-outline" size={14} color={isDark ? '#94A3B8' : '#64748B'} />
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Party of {entry.party_size || 1}</Text>
              </View>
              {entry.estimated_wait_minutes && (
                <View className="flex-row items-center gap-1">
                  <Icon name="time-outline" size={14} color={isDark ? '#94A3B8' : '#64748B'} />
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>~{entry.estimated_wait_minutes} min</Text>
                </View>
              )}
            </View>
            {isAlmostReady && (
              <View className="flex-row items-center mt-2">
                <Icon name="alert-circle" size={14} color="#D97706" />
                <Text className="text-amber-700 text-sm font-medium ml-1">Please be ready!</Text>
              </View>
            )}
          </View>

          {/* Leave Button */}
          <TouchableOpacity
            onPress={() => handleLeaveQueue(entry.id)}
            disabled={leaveQueueMutation.isPending}
            className="px-3 py-2 border border-red-300 rounded-lg"
          >
            <Text className="text-red-500 text-sm font-medium">Leave</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderBookingCard = (booking: Booking) => {
    const statusStyle = getStatusColor(booking.status);
    return (
      <TouchableOpacity
        key={`${booking.type}-${booking.id}`}
        className={`rounded-xl p-4 mb-3 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
      >
        {/* Header */}
        <View className="flex-row items-start gap-3 mb-3">
          <View className={`p-2 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
            <Icon name={getTypeIcon(booking.type)} size={20} color={isDark ? '#94A3B8' : '#64748B'} />
          </View>
          <View className="flex-1">
            <Text numberOfLines={1} className={`text-base font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{booking.business_name}</Text>
            <View className="flex-row items-center gap-2 mt-1">
              <View className="px-2 py-0.5 rounded-full bg-blue-500/10">
                <Text className="text-blue-500 text-xs font-medium">{booking.type}</Text>
              </View>
              <View className={`px-2 py-0.5 rounded-full ${statusStyle.bg}`}>
                <Text className={`text-xs font-medium ${statusStyle.text}`}>{booking.status}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Date/Time */}
        <View className="gap-2 mb-3">
          <View className="flex-row items-center gap-2">
            <Icon name="calendar-outline" size={14} color={isDark ? '#94A3B8' : '#64748B'} />
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{formatDate(booking.date)}</Text>
          </View>
          {booking.time && (
            <View className="flex-row items-center gap-2">
              <Icon name="time-outline" size={14} color={isDark ? '#94A3B8' : '#64748B'} />
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{booking.time}</Text>
            </View>
          )}
        </View>

        {/* Type-specific details */}
        {booking.type === 'queue' && booking.details.position && (
          <View className={`rounded-lg p-3 ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
            <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Queue Position</Text>
            <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{booking.details.position}</Text>
          </View>
        )}
        {booking.type === 'appointment' && booking.details.service_type && (
          <View className={`rounded-lg p-3 ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
            <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Service</Text>
            <Text className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{booking.details.service_type}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView testID="bookings-screen" className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <View className="px-4 pt-2 pb-2 flex-row items-center justify-between">
        <View>
          <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>My Bookings</Text>
          <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Appointments, queues & reservations</Text>
        </View>
        {/* Sound Toggle */}
        <TouchableOpacity
          onPress={() => setSoundEnabled(!soundEnabled)}
          className={`p-2 rounded-full ${soundEnabled ? 'bg-blue-500/10' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
        >
          <Icon name={soundEnabled ? 'volume-high' : 'volume-mute'} size={22} color={soundEnabled ? '#3B82F6' : isDark ? '#94A3B8' : '#64748B'} />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Active Queue Entries */}
        {activeQueueEntries.length > 0 && (
          <View className="px-4 py-2">
            <Text className={`text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Active Queue</Text>
            {activeQueueEntries.map(renderActiveQueueWidget)}
          </View>
        )}

        {/* Stats Cards */}
        <View className="flex-row px-4 gap-2 mb-4">
          <View className={`flex-1 p-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total</Text>
            <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.total}</Text>
          </View>
          <View className={`flex-1 p-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Appointments</Text>
            <Text className="text-2xl font-bold text-blue-500">{stats.appointments}</Text>
          </View>
          <View className={`flex-1 p-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Queue</Text>
            <Text className="text-2xl font-bold text-purple-500">{stats.queue}</Text>
          </View>
          <View className={`flex-1 p-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Tables</Text>
            <Text className="text-2xl font-bold text-emerald-500">{stats.tables}</Text>
          </View>
        </View>

        {/* Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 mb-4" contentContainerStyle={{ gap: 8 }}>
          {(['all', 'appointment', 'queue', 'table'] as BookingType[]).map((type) => (
            <TouchableOpacity
              key={type}
              onPress={() => setFilter(type)}
              className={`px-4 py-2 rounded-lg ${filter === type ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
            >
              <Text className={`text-sm font-medium ${filter === type ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Loading */}
        {isLoading && (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#3B82F6" />
          </View>
        )}

        {/* Empty State */}
        {!isLoading && filteredBookings.length === 0 && (
          <View className="py-12 items-center px-4">
            <Icon name="calendar-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
            <Text className={`text-lg font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>No bookings found</Text>
            <Text className={`text-center mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {filter === 'all' ? "You haven't made any bookings yet" : `No ${filter} bookings found`}
            </Text>
            <TouchableOpacity className="mt-6 px-6 py-3 bg-blue-500 rounded-lg">
              <Text className="text-white font-medium">Explore Businesses</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Bookings List */}
        {!isLoading && filteredBookings.length > 0 && (
          <View className="px-4">
            {filteredBookings.map(renderBookingCard)}
          </View>
        )}

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
}

