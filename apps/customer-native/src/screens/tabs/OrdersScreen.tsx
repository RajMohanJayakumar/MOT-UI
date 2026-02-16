import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  useColorScheme,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type TabType = 'active' | 'history';

interface Order {
  id: number;
  order_number?: string;
  business_id: number;
  business_name?: string;
  branch_name?: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  total_amount: number;
  delivery_address?: string;
  created_at: string;
  updated_at: string;
  items_count?: number;
}

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
}

const statusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: 'bg-amber-500/10', text: 'text-amber-500' },
  confirmed: { bg: 'bg-blue-500/10', text: 'text-blue-500' },
  preparing: { bg: 'bg-purple-500/10', text: 'text-purple-500' },
  ready: { bg: 'bg-emerald-500/10', text: 'text-emerald-500' },
  completed: { bg: 'bg-slate-500/10', text: 'text-slate-500' },
  cancelled: { bg: 'bg-red-500/10', text: 'text-red-500' },
};

const nativeOrderService = {
  async getMyOrders(status: 'active' | 'completed'): Promise<PaginatedResponse<Order>> {
    return nativeApiClient.get<PaginatedResponse<Order>>(`/customer/orders?status=${status}`);
  },
};

export default function OrdersScreen() {
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [activeTab, setActiveTab] = useState<TabType>('active');
  const [refreshing, setRefreshing] = useState(false);

  const { data: ordersData, isLoading, error, refetch } = useQuery({
    queryKey: ['my-orders', activeTab],
    queryFn: () => nativeOrderService.getMyOrders(activeTab === 'active' ? 'active' : 'completed'),
    staleTime: 1000 * 60,
  });

  const orders = ordersData?.data || [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleOrderPress = (orderId: number) => {
    navigation.navigate('TrackOrder', { orderId: String(orderId) });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderOrderCard = (order: Order) => {
    const statusStyle = statusColors[order.status] || statusColors.pending;
    return (
      <TouchableOpacity
        key={order.id}
        testID={`order-card-${order.id}`}
        onPress={() => handleOrderPress(order.id)}
        className={`rounded-xl p-4 mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
      >
        {/* Header */}
        <View className="flex-row items-start justify-between mb-3">
          <View className="flex-1">
            <Text numberOfLines={1} className={`text-base font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {order.business_name || 'Business'}
            </Text>
            <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Order #{order.order_number || order.id}
            </Text>
          </View>
          <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
        </View>

        {/* Status Badge */}
        <View className={`self-start px-3 py-1 rounded-full mb-3 ${statusStyle.bg}`}>
          <Text className={`text-xs font-medium ${statusStyle.text}`}>
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </Text>
        </View>

        {/* Order Details */}
        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <Icon name="time-outline" size={16} color={isDark ? '#94A3B8' : '#64748B'} />
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {formatDate(order.created_at)} at {formatTime(order.created_at)}
            </Text>
          </View>
          {order.delivery_address && (
            <View className="flex-row items-start gap-2">
              <Icon name="location-outline" size={16} color={isDark ? '#94A3B8' : '#64748B'} />
              <Text numberOfLines={2} className={`flex-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {order.delivery_address}
              </Text>
            </View>
          )}
        </View>

        {/* Total */}
        <View className={`flex-row items-center justify-between mt-4 pt-3 border-t ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
          <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total</Text>
          <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            ₹{order.total_amount?.toFixed(2) || '0.00'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView testID="orders-screen" className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <View className="px-4 pt-2 pb-2">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>My Orders</Text>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Track and manage your orders</Text>
          </View>
          <TouchableOpacity
            testID="orders-refresh-button"
            onPress={onRefresh}
            className={`p-2 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
          >
            <Icon name="refresh" size={22} color={isDark ? '#94A3B8' : '#64748B'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View className="flex-row px-4 py-2 gap-2">
        <TouchableOpacity
          testID="orders-tab-active"
          onPress={() => setActiveTab('active')}
          className={`flex-1 py-3 rounded-lg items-center ${activeTab === 'active' ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
        >
          <Text className={`font-medium ${activeTab === 'active' ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>Active</Text>
        </TouchableOpacity>
        <TouchableOpacity
          testID="orders-tab-history"
          onPress={() => setActiveTab('history')}
          className={`flex-1 py-3 rounded-lg items-center ${activeTab === 'history' ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
        >
          <Text className={`font-medium ${activeTab === 'history' ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>History</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        className="flex-1 px-4"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Loading */}
        {isLoading && (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#3B82F6" />
          </View>
        )}

        {/* Error */}
        {error && !isLoading && (
          <View className="py-12 items-center">
            <Icon name="alert-circle-outline" size={48} color="#EF4444" />
            <Text className={`text-lg font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Failed to load orders</Text>
            <TouchableOpacity
              onPress={onRefresh}
              className="mt-4 px-6 py-3 bg-blue-500 rounded-lg"
            >
              <Text className="text-white font-medium">Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Empty State */}
        {!isLoading && !error && orders.length === 0 && (
          <View testID="orders-empty-state" className="py-12 items-center">
            <Icon name="receipt-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
            <Text className={`text-lg font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {activeTab === 'active' ? 'No active orders' : 'No past orders'}
            </Text>
            <Text className={`text-center mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {activeTab === 'active'
                ? "You don't have any active orders"
                : "You haven't placed any orders yet"}
            </Text>
            <TouchableOpacity className="mt-6 px-6 py-3 bg-blue-500 rounded-lg">
              <Text className="text-white font-medium">Discover Businesses</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Orders List */}
        {!isLoading && !error && orders.length > 0 && (
          <View className="py-2">
            {orders.map(renderOrderCard)}
          </View>
        )}

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
}

