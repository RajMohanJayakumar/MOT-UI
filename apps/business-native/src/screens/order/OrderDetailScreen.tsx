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
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';

type OrderDetailRouteProp = RouteProp<RootStackParamList, 'OrderDetail'>;

interface OrderItem {
  id: number;
  item_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  notes?: string;
}

interface Order {
  id: number;
  token: string;
  status: string;
  order_type: string;
  total_amount: number;
  discount_amount: number;
  tax_amount: number;
  final_amount: number;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  delivery_address?: string;
  special_instructions?: string;
  created_at: string;
  updated_at?: string;
  items: OrderItem[];
}

// Native order service
const nativeOrderDetailService = {
  async getOrder(orderId: number): Promise<Order> {
    return nativeApiClient.get<Order>(`/orders/${orderId}`);
  },
  async updateStatus(orderId: number, status: string): Promise<Order> {
    return nativeApiClient.patch<Order>(`/orders/${orderId}/status`, { status });
  },
  async cancelOrder(orderId: number, reason: string): Promise<Order> {
    return nativeApiClient.post<Order>(`/orders/${orderId}/cancel`, { reason });
  },
};

const statusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: 'bg-yellow-100', text: 'text-yellow-700' },
  accepted: { bg: 'bg-blue-100', text: 'text-blue-700' },
  preparing: { bg: 'bg-orange-100', text: 'text-orange-700' },
  ready: { bg: 'bg-green-100', text: 'text-green-700' },
  out_for_delivery: { bg: 'bg-purple-100', text: 'text-purple-700' },
  delivered: { bg: 'bg-green-100', text: 'text-green-700' },
  completed: { bg: 'bg-slate-100', text: 'text-slate-700' },
  cancelled: { bg: 'bg-red-100', text: 'text-red-700' },
};

const statusFlow: Record<string, { next: string; label: string; icon: string }> = {
  pending: { next: 'accepted', label: 'Accept Order', icon: 'checkmark' },
  accepted: { next: 'preparing', label: 'Start Preparing', icon: 'flame' },
  preparing: { next: 'ready', label: 'Mark Ready', icon: 'checkmark-circle' },
  ready: { next: 'completed', label: 'Complete', icon: 'checkmark-done' },
};

export default function OrderDetailScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const route = useRoute<OrderDetailRouteProp>();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { id } = route.params;
  const orderId = parseInt(id, 10);

  const [refreshing, setRefreshing] = useState(false);

  // Fetch order details
  const { data: order, isLoading, refetch } = useQuery({
    queryKey: ['order-detail', orderId],
    queryFn: () => nativeOrderDetailService.getOrder(orderId),
    enabled: !!orderId,
  });

  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => nativeOrderDetailService.updateStatus(orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-detail', orderId] });
      queryClient.invalidateQueries({ queryKey: ['business-orders'] });
      Alert.alert('Success', 'Order status updated');
    },
    onError: () => Alert.alert('Error', 'Failed to update status'),
  });

  // Cancel order mutation
  const cancelMutation = useMutation({
    mutationFn: (reason: string) => nativeOrderDetailService.cancelOrder(orderId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-detail', orderId] });
      queryClient.invalidateQueries({ queryKey: ['business-orders'] });
      Alert.alert('Order Cancelled', 'The order has been cancelled');
      navigation.goBack();
    },
    onError: () => Alert.alert('Error', 'Failed to cancel order'),
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleCancel = () => {
    Alert.prompt(
      'Cancel Order',
      'Please provide a reason for cancellation:',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Cancel Order',
          style: 'destructive',
          onPress: (reason) => cancelMutation.mutate(reason || 'Cancelled by business'),
        },
      ],
      'plain-text'
    );
  };

  if (isLoading) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  if (!order) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <Icon name="alert-circle" size={64} color="#EF4444" />
        <Text className={`text-lg font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Order Not Found
        </Text>
      </View>
    );
  }

  const statusColor = statusColors[order.status] || { bg: 'bg-slate-100', text: 'text-slate-700' };
  const nextAction = statusFlow[order.status];

  return (
    <ScrollView
      className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View className="p-4">
        {/* Order Header */}
        <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <View className="flex-row items-center justify-between mb-3">
            <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Order #{order.token || order.id}
            </Text>
            <View className={`px-3 py-1 rounded-full ${statusColor.bg}`}>
              <Text className={`text-sm font-medium ${statusColor.text} capitalize`}>
                {order.status.replace(/_/g, ' ')}
              </Text>
            </View>
          </View>
          <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {new Date(order.created_at).toLocaleString()}
          </Text>
          <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Type: {order.order_type.replace(/_/g, ' ')}
          </Text>
        </View>

        {/* Customer Info */}
        {(order.customer_name || order.customer_phone) && (
          <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Customer
            </Text>
            {order.customer_name && (
              <View className="flex-row items-center mb-2">
                <Icon name="person-outline" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
                <Text className={`ml-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{order.customer_name}</Text>
              </View>
            )}
            {order.customer_phone && (
              <View className="flex-row items-center mb-2">
                <Icon name="call-outline" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
                <Text className={`ml-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{order.customer_phone}</Text>
              </View>
            )}
            {order.delivery_address && (
              <View className="flex-row items-start">
                <Icon name="location-outline" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
                <Text className={`ml-2 flex-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {order.delivery_address}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Order Items */}
        <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Items ({order.items.length})
          </Text>
          {order.items.map((item, idx) => (
            <View
              key={item.id || idx}
              className={`flex-row items-center justify-between py-3 ${
                idx < order.items.length - 1 ? (isDark ? 'border-b border-slate-700' : 'border-b border-slate-200') : ''
              }`}
            >
              <View className="flex-1">
                <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {item.quantity}x {item.item_name}
                </Text>
                {item.notes && (
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.notes}</Text>
                )}
              </View>
              <Text className={`font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                ₹{item.total_price.toFixed(2)}
              </Text>
            </View>
          ))}
        </View>

        {/* Special Instructions */}
        {order.special_instructions && (
          <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <Text className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Special Instructions
            </Text>
            <Text className={`${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{order.special_instructions}</Text>
          </View>
        )}

        {/* Order Total */}
        <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <View className="flex-row items-center justify-between mb-2">
            <Text className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Subtotal</Text>
            <Text className={`${isDark ? 'text-slate-300' : 'text-slate-700'}`}>₹{order.total_amount.toFixed(2)}</Text>
          </View>
          {order.discount_amount > 0 && (
            <View className="flex-row items-center justify-between mb-2">
              <Text className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Discount</Text>
              <Text className="text-green-500">-₹{order.discount_amount.toFixed(2)}</Text>
            </View>
          )}
          {order.tax_amount > 0 && (
            <View className="flex-row items-center justify-between mb-2">
              <Text className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Tax</Text>
              <Text className={`${isDark ? 'text-slate-300' : 'text-slate-700'}`}>₹{order.tax_amount.toFixed(2)}</Text>
            </View>
          )}
          <View className="flex-row items-center justify-between pt-2 border-t border-slate-200">
            <Text className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Total</Text>
            <Text className="text-blue-500 font-bold text-lg">₹{order.final_amount.toFixed(2)}</Text>
          </View>
        </View>

        {/* Actions */}
        {order.status !== 'completed' && order.status !== 'cancelled' && (
          <View className="gap-3 mb-6">
            {nextAction && (
              <TouchableOpacity
                onPress={() => updateStatusMutation.mutate(nextAction.next)}
                disabled={updateStatusMutation.isPending}
                className={`py-4 rounded-xl items-center flex-row justify-center ${
                  updateStatusMutation.isPending ? 'bg-blue-300' : 'bg-blue-500'
                }`}
              >
                {updateStatusMutation.isPending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Icon name={nextAction.icon} size={20} color="white" />
                    <Text className="text-white font-semibold text-lg ml-2">{nextAction.label}</Text>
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
                  <Text className="text-red-500 font-semibold text-lg ml-2">Cancel Order</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

