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
type OrderStatus = 'all' | 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';

interface Order {
  id: number;
  token: string;
  status: string;
  order_type: string;
  total_amount: number;
  final_amount: number;
  customer_name?: string;
  customer_phone?: string;
  special_instructions?: string;
  created_at: string;
  items: Array<{ id: number; item_name: string; quantity: number; unit_price: number }>;
}

// Native order service
const nativeOrderService = {
  async getOrders(businessId: number, status?: string): Promise<{ data: Order[]; total: number }> {
    const params = status && status !== 'all' ? { status } : {};
    return nativeApiClient.get<{ data: Order[]; total: number }>(`/business/${businessId}/orders`, { params });
  },
  async updateOrderStatus(orderId: number, status: string): Promise<Order> {
    return nativeApiClient.patch<Order>(`/orders/${orderId}/status`, { status });
  },
};

const statusTabs: { id: OrderStatus; label: string; icon: string }[] = [
  { id: 'all', label: 'All', icon: 'list' },
  { id: 'pending', label: 'Pending', icon: 'time' },
  { id: 'preparing', label: 'Preparing', icon: 'flame' },
  { id: 'ready', label: 'Ready', icon: 'checkmark-circle' },
  { id: 'completed', label: 'Done', icon: 'checkmark-done' },
  { id: 'cancelled', label: 'Cancelled', icon: 'close-circle' },
];

const statusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: 'bg-yellow-100', text: 'text-yellow-700' },
  preparing: { bg: 'bg-orange-100', text: 'text-orange-700' },
  ready: { bg: 'bg-green-100', text: 'text-green-700' },
  completed: { bg: 'bg-blue-100', text: 'text-blue-700' },
  cancelled: { bg: 'bg-red-100', text: 'text-red-700' },
};

export default function OrdersScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();
  const { businessId: authBusinessId } = useNativeAuth();

  const businessId = authBusinessId || 0;
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>('all');
  const [refreshing, setRefreshing] = useState(false);

  // Fetch orders
  const { data: ordersData, isLoading, refetch } = useQuery({
    queryKey: ['business-orders', businessId, selectedStatus],
    queryFn: () => nativeOrderService.getOrders(businessId, selectedStatus),
    enabled: !!businessId,
    refetchInterval: 30000, // Poll every 30 seconds
  });

  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: number; status: string }) =>
      nativeOrderService.updateOrderStatus(orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-orders'] });
      Alert.alert('Success', 'Order status updated');
    },
    onError: () => Alert.alert('Error', 'Failed to update order status'),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const getNextStatus = (currentStatus: string): string | null => {
    const flow: Record<string, string> = {
      pending: 'preparing',
      preparing: 'ready',
      ready: 'completed',
    };
    return flow[currentStatus] || null;
  };

  const getStatusAction = (status: string): { label: string; icon: string } | null => {
    const actions: Record<string, { label: string; icon: string }> = {
      pending: { label: 'Start', icon: 'flame' },
      preparing: { label: 'Ready', icon: 'checkmark' },
      ready: { label: 'Complete', icon: 'checkmark-done' },
    };
    return actions[status] || null;
  };

  const orders = ordersData?.data || [];

  const renderOrder = ({ item }: { item: Order }) => {
    const color = statusColors[item.status] || { bg: 'bg-slate-100', text: 'text-slate-700' };
    const nextStatus = getNextStatus(item.status);
    const action = getStatusAction(item.status);

    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('OrderDetail', { id: String(item.id) })}
        className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
      >
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center">
            <Text className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>#{item.id}</Text>
            <View className={`ml-2 px-2 py-1 rounded ${color.bg}`}>
              <Text className={`text-xs font-medium ${color.text} capitalize`}>{item.status}</Text>
            </View>
          </View>
          <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>

        {item.customer_name && (
          <View className="flex-row items-center mb-2">
            <Icon name="person-outline" size={14} color={isDark ? '#94A3B8' : '#64748B'} />
            <Text className={`ml-1 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{item.customer_name}</Text>
          </View>
        )}

        <View className="mb-2">
          {item.items.slice(0, 3).map((orderItem, idx) => (
            <Text key={idx} className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {orderItem.quantity}x {orderItem.item_name}
            </Text>
          ))}
          {item.items.length > 3 && (
            <Text className={`text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              +{item.items.length - 3} more items
            </Text>
          )}
        </View>

        <View className="flex-row items-center justify-between mt-2 pt-2 border-t border-slate-200">
          <Text className="text-blue-500 font-bold">₹{item.final_amount.toFixed(2)}</Text>
          {action && nextStatus && (
            <TouchableOpacity
              onPress={() => updateStatusMutation.mutate({ orderId: item.id, status: nextStatus })}
              disabled={updateStatusMutation.isPending}
              className="flex-row items-center bg-blue-500 px-3 py-2 rounded-lg"
            >
              <Icon name={action.icon} size={16} color="white" />
              <Text className="text-white font-medium ml-1">{action.label}</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <View className="px-4 pt-4 pb-2">
        <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Orders</Text>
      </View>

      {/* Status Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 py-2">
        {statusTabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            onPress={() => setSelectedStatus(tab.id)}
            className={`flex-row items-center px-4 py-2 mr-2 rounded-lg ${
              selectedStatus === tab.id ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'
            }`}
          >
            <Icon
              name={tab.icon}
              size={16}
              color={selectedStatus === tab.id ? '#fff' : isDark ? '#94A3B8' : '#64748B'}
            />
            <Text
              className={`ml-1 font-medium ${
                selectedStatus === tab.id ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Orders List */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : orders.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Icon name="receipt-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>No Orders</Text>
          <Text className={`text-center mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {selectedStatus === 'all'
              ? 'Orders will appear here once customers place them'
              : `No ${selectedStatus} orders at the moment`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrder}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </SafeAreaView>
  );
}

