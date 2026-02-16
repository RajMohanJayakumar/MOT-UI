import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Switch,
  Vibration,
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
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';

type TrackOrderRouteProp = RouteProp<RootStackParamList, 'TrackOrder'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface TrackingStage {
  id: number;
  name: string;
  customer_label?: string;
  description?: string;
  is_final?: boolean;
  sort_order: number;
}

interface Activity {
  id: number;
  entity_id: number;
  entity_reference?: string;
  activity_type: string;
  current_stage_id?: number;
  created_at: string;
  updated_at: string;
}

interface TrackingData {
  activity: Activity;
  business_name: string;
  branch_name?: string;
  current_stage?: TrackingStage;
  visible_stages?: TrackingStage[];
  queue_position?: number;
  parties_ahead?: number;
  estimated_wait_minutes?: number;
}

interface OrderDetails {
  id: number;
  token: string;
  status: string;
  total_amount: number;
  final_amount: number;
  order_type: string;
  delivery_address?: string;
  special_instructions?: string;
  items: Array<{
    id: number;
    item_name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
  }>;
  business_name?: string;
  business_id?: number;
  created_at: string;
  completion_pin?: string; // PIN for staff-created orders
  is_staff_created?: boolean;
}

interface Review {
  id: number;
  rating: number;
  title?: string;
  comment?: string;
}

// Native tracking service with review
const nativeTrackingService = {
  async getOrderById(orderId: number): Promise<OrderDetails> {
    return nativeApiClient.get<OrderDetails>(`/orders/${orderId}`);
  },
  async trackActivity(token: string): Promise<TrackingData> {
    return nativeApiClient.get<TrackingData>(`/track/${token}`);
  },
  async createReview(data: {
    business_id: number;
    order_id: number;
    rating: number;
    title?: string;
    comment?: string;
  }): Promise<Review> {
    return nativeApiClient.post<Review>('/reviews', data);
  },
  async getOrderReview(orderId: number): Promise<Review | null> {
    try {
      return await nativeApiClient.get<Review>(`/reviews/order/${orderId}`);
    } catch {
      return null;
    }
  },
};

// WebSocket connection helper
class NativeWebSocketService {
  private ws: WebSocket | null = null;
  private listeners: Map<string, Set<(data: any) => void>> = new Map();
  private reconnectTimer: NodeJS.Timeout | null = null;
  private isConnected = false;

  connect(token: string) {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    const wsUrl = process.env.EXPO_PUBLIC_WS_URL || 'ws://localhost:8080/ws';
    this.ws = new WebSocket(`${wsUrl}?token=${token}`);

    this.ws.onopen = () => {
      this.isConnected = true;
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
    };

    this.ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        const eventType = message.type || message.event;
        const handlers = this.listeners.get(eventType);
        if (handlers) {
          handlers.forEach(handler => handler(message.data || message.payload));
        }
      } catch (e) {
        console.error('WebSocket message parse error:', e);
      }
    };

    this.ws.onclose = () => {
      this.isConnected = false;
      // Auto-reconnect after 5 seconds
      this.reconnectTimer = setTimeout(() => {
        if (!this.isConnected) {
          this.connect(token);
        }
      }, 5000);
    };

    this.ws.onerror = () => {
      this.isConnected = false;
    };
  }

  subscribe(event: string, handler: (data: any) => void) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    return () => this.listeners.get(event)?.delete(handler);
  }

  subscribeToOrder(orderId: number) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'subscribe',
        channel: `order:${orderId}`,
      }));
    }
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
    this.listeners.clear();
  }
}

const wsService = new NativeWebSocketService();

export default function TrackOrderScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const route = useRoute<TrackOrderRouteProp>();
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();
  const { orderId } = route.params;

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const previousStageRef = useRef<number | null>(null);

  // Review modal state
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [hasReviewed, setHasReviewed] = useState(false);
  const wsConnectedRef = useRef(false);

  // Fetch order details
  const {
    data: order,
    isLoading: orderLoading,
    error: orderError,
    refetch: refetchOrder,
  } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => nativeTrackingService.getOrderById(orderId),
    enabled: !!orderId,
  });

  // Fetch tracking data if we have a token
  const {
    data: trackingData,
    isLoading: trackingLoading,
    refetch: refetchTracking,
  } = useQuery({
    queryKey: ['tracking', order?.token],
    queryFn: () => nativeTrackingService.trackActivity(order!.token),
    enabled: !!order?.token,
    refetchInterval: 30000, // Poll every 30 seconds
  });

  // Track stage changes and vibrate
  useEffect(() => {
    const currentStageId = trackingData?.activity?.current_stage_id;
    if (currentStageId && previousStageRef.current && currentStageId !== previousStageRef.current) {
      if (soundEnabled) {
        // Triple vibration pattern for stage change notification
        Vibration.vibrate([0, 500, 200, 500, 200, 500]);
      }
    }
    previousStageRef.current = currentStageId || null;
  }, [trackingData?.activity?.current_stage_id, soundEnabled]);

  // WebSocket connection for real-time updates
  useEffect(() => {
    if (!order?.token || wsConnectedRef.current) return;

    wsService.connect(order.token);
    wsConnectedRef.current = true;
    wsService.subscribeToOrder(orderId);

    const unsubscribe = wsService.subscribe('order:stage_changed', () => {
      queryClient.invalidateQueries({ queryKey: ['tracking', order.token] });
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      if (soundEnabled) {
        Vibration.vibrate([0, 500, 200, 500, 200, 500]); // Triple vibration for stage change
      }
    });

    return () => {
      unsubscribe();
      wsService.disconnect();
      wsConnectedRef.current = false;
    };
  }, [order?.token, orderId, soundEnabled, queryClient]);

  // Check if order has already been reviewed
  useEffect(() => {
    if (order?.id && trackingData?.current_stage?.is_final) {
      nativeTrackingService.getOrderReview(order.id).then(review => {
        if (review) setHasReviewed(true);
      }).catch(() => {});
    }
  }, [order?.id, trackingData?.current_stage?.is_final]);

  // Create review mutation
  const createReviewMutation = useMutation({
    mutationFn: (data: { business_id: number; order_id: number; rating: number; comment?: string }) =>
      nativeTrackingService.createReview(data),
    onSuccess: () => {
      setShowReviewModal(false);
      setHasReviewed(true);
      setReviewRating(5);
      setReviewComment('');
      Alert.alert('Thank you!', 'Your review has been submitted successfully.');
    },
    onError: () => {
      Alert.alert('Error', 'Failed to submit review. Please try again.');
    },
  });

  const handleSubmitReview = () => {
    if (!order?.business_id) {
      Alert.alert('Error', 'Unable to submit review. Business information is missing.');
      return;
    }
    createReviewMutation.mutate({
      business_id: order.business_id,
      order_id: order.id,
      rating: reviewRating,
      comment: reviewComment.trim() || undefined,
    });
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchOrder(), refetchTracking()]);
    setRefreshing(false);
  }, [refetchOrder, refetchTracking]);

  const isLoading = orderLoading || trackingLoading;
  const currentStageIndex = trackingData?.visible_stages?.findIndex(
    (s) => s.id === trackingData?.current_stage?.id
  ) ?? -1;

  // Loading state
  if (isLoading && !order) {
    return (
      <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text className={`mt-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Loading order details...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (orderError || !order) {
    return (
      <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
          <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
            <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1E293B'} />
          </TouchableOpacity>
          <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Track Order</Text>
        </View>
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-20 h-20 rounded-full bg-red-100 items-center justify-center mb-4">
            <Icon name="alert-circle" size={40} color="#EF4444" />
          </View>
          <Text className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Order Not Found
          </Text>
          <Text className={`text-center mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            This order may have been cancelled or doesn't exist.
          </Text>
          <TouchableOpacity onPress={() => refetchOrder()} className="mt-6 flex-row items-center">
            <Icon name="refresh" size={20} color="#3B82F6" />
            <Text className="text-blue-500 font-medium ml-2">Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView testID="track-order-screen" className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`} edges={['top']}>
      {/* Header */}
      <View className={`flex-row items-center justify-between px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <View className="flex-row items-center">
          <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
            <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1E293B'} />
          </TouchableOpacity>
          <View>
            <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {trackingData?.business_name || order.business_name || 'Track Order'}
            </Text>
            {trackingData?.branch_name && (
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {trackingData.branch_name}
              </Text>
            )}
          </View>
        </View>
        <TouchableOpacity
          onPress={() => setSoundEnabled(!soundEnabled)}
          className={`p-2 rounded-full ${soundEnabled ? 'bg-blue-100' : isDark ? 'bg-slate-700' : 'bg-slate-100'}`}
        >
          <Icon
            name={soundEnabled ? 'volume-high' : 'volume-mute'}
            size={20}
            color={soundEnabled ? '#3B82F6' : isDark ? '#94A3B8' : '#64748B'}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Queue Position Card */}
        {trackingData?.queue_position && (
          <View className="mx-4 mt-4 p-6 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 items-center">
            <Text className="text-white/80 text-sm mb-1">Your Position</Text>
            <Text className="text-white text-5xl font-bold">#{trackingData.queue_position}</Text>
            {trackingData.parties_ahead !== undefined && (
              <View className="flex-row items-center mt-2">
                <Icon name="people" size={16} color="rgba(255,255,255,0.8)" />
                <Text className="text-white/80 text-sm ml-1">
                  {trackingData.parties_ahead === 0 ? "You're next!" : `${trackingData.parties_ahead} ahead`}
                </Text>
              </View>
            )}
            {trackingData.estimated_wait_minutes !== undefined && trackingData.estimated_wait_minutes > 0 && (
              <View className="flex-row items-center mt-1">
                <Icon name="time" size={16} color="rgba(255,255,255,0.8)" />
                <Text className="text-white/80 text-sm ml-1">
                  ~{trackingData.estimated_wait_minutes} min wait
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Current Status */}
        <View className={`mx-4 mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <View className="flex-row items-center">
            <View
              className={`w-12 h-12 rounded-full items-center justify-center ${
                trackingData?.current_stage?.is_final ? 'bg-green-100' : 'bg-blue-100'
              }`}
            >
              <Icon
                name={trackingData?.current_stage?.is_final ? 'checkmark-circle' : 'cube'}
                size={24}
                color={trackingData?.current_stage?.is_final ? '#22C55E' : '#3B82F6'}
              />
            </View>
            <View className="flex-1 ml-3">
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Current Status</Text>
              <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {trackingData?.current_stage?.customer_label ||
                  trackingData?.current_stage?.name ||
                  order.status ||
                  'Processing'}
              </Text>
              {trackingData?.current_stage?.description && (
                <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {trackingData.current_stage.description}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* Progress Timeline */}
        {trackingData?.visible_stages && trackingData.visible_stages.length > 0 && (
          <View className={`mx-4 mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <Text className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Progress
            </Text>

            {/* Progress Bar */}
            <View className={`h-2 rounded-full mb-4 ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
              <View
                className="h-full bg-blue-500 rounded-full"
                style={{
                  width: `${((currentStageIndex + 1) / trackingData.visible_stages.length) * 100}%`,
                }}
              />
            </View>

            {/* Stage Steps */}
            {trackingData.visible_stages.map((stage, index) => {
              const isCompleted = index <= currentStageIndex;
              const isCurrent = index === currentStageIndex;

              return (
                <View key={stage.id} className="flex-row items-center py-2">
                  <View
                    className={`w-8 h-8 rounded-full items-center justify-center ${
                      isCompleted ? 'bg-blue-500' : isDark ? 'bg-slate-600' : 'bg-slate-200'
                    }`}
                  >
                    {isCompleted ? (
                      <Icon name="checkmark" size={16} color="white" />
                    ) : (
                      <Text className={isDark ? 'text-slate-400' : 'text-slate-500'}>{index + 1}</Text>
                    )}
                  </View>
                  <View className="flex-1 ml-3">
                    <Text
                      className={`font-medium ${
                        isCurrent
                          ? 'text-blue-500'
                          : isCompleted
                          ? isDark
                            ? 'text-white'
                            : 'text-slate-900'
                          : isDark
                          ? 'text-slate-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {stage.customer_label || stage.name}
                    </Text>
                    {isCurrent && stage.description && (
                      <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {stage.description}
                      </Text>
                    )}
                  </View>
                  {isCurrent && (
                    <View className="bg-blue-100 px-2 py-1 rounded-full">
                      <Text className="text-blue-600 text-xs font-medium">Current</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Completion PIN for staff-created orders */}
        {order.is_staff_created && order.completion_pin && trackingData?.current_stage?.is_final && (
          <View testID="completion-pin-display" className="mx-4 mt-4 p-6 rounded-2xl bg-green-500 items-center">
            <Icon name="checkmark-circle" size={32} color="white" />
            <Text className="text-white/80 text-sm mt-2">Your order is ready!</Text>
            <Text className="text-white text-sm mt-1">Show this PIN to collect:</Text>
            <Text testID="completion-pin-value" className="text-white text-5xl font-bold tracking-widest mt-2">{order.completion_pin}</Text>
            <View className="flex-row items-center mt-3 bg-white/20 px-4 py-2 rounded-full">
              <Icon name="information-circle" size={16} color="white" />
              <Text className="text-white text-xs ml-1">Present this PIN to staff</Text>
            </View>
          </View>
        )}

        {/* Order Details */}
        <View className={`mx-4 mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Order Details
          </Text>
          {order.items?.map((item) => (
            <View key={item.id} className="flex-row justify-between py-2 border-b border-slate-200">
              <Text className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                {item.quantity}x {item.item_name}
              </Text>
              <Text className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                ₹{item.total_price.toFixed(2)}
              </Text>
            </View>
          ))}
          <View className="flex-row justify-between pt-3">
            <Text className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Total</Text>
            <Text className="font-bold text-blue-500">₹{order.final_amount.toFixed(2)}</Text>
          </View>
        </View>

        {/* Delivery Address */}
        {order.delivery_address && (
          <View className={`mx-4 mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <View className="flex-row items-center mb-2">
              <Icon name="location" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
              <Text className={`ml-2 font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Delivery Address
              </Text>
            </View>
            <Text className={isDark ? 'text-slate-300' : 'text-slate-600'}>{order.delivery_address}</Text>
          </View>
        )}

        {/* Order Reference */}
        <View className={`mx-4 mt-4 mb-8 p-4 rounded-xl items-center ${isDark ? 'bg-slate-800/50' : 'bg-slate-100'}`}>
          <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Reference</Text>
          <Text className={`font-mono text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {order.token || `#${order.id}`}
          </Text>
          <Text className={`text-xs mt-1 capitalize ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            {order.order_type}
          </Text>
        </View>

        {/* Sound Notification Info */}
        <View className="items-center mb-4">
          <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {soundEnabled ? '🔔 Notifications enabled' : '🔇 Notifications disabled'}
          </Text>
          <Text className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            You'll be notified when your order is ready
          </Text>
        </View>

        {/* Rate Experience Button - only show when order is complete and not yet reviewed */}
        {trackingData?.current_stage?.is_final && !hasReviewed && order.business_id && (
          <TouchableOpacity
            testID="review-order-button"
            onPress={() => setShowReviewModal(true)}
            className="mx-4 mb-8 py-4 bg-blue-500 rounded-xl items-center flex-row justify-center"
          >
            <Icon name="star" size={20} color="white" />
            <Text className="text-white font-semibold ml-2">Rate Your Experience</Text>
          </TouchableOpacity>
        )}

        {/* Already reviewed indicator */}
        {trackingData?.current_stage?.is_final && hasReviewed && (
          <View testID="order-reviewed-indicator" className="mx-4 mb-8 py-4 bg-green-100 rounded-xl items-center flex-row justify-center">
            <Icon name="checkmark-circle" size={20} color="#22C55E" />
            <Text className="text-green-700 font-semibold ml-2">Thanks for your review!</Text>
          </View>
        )}
      </ScrollView>

      {/* Review Modal */}
      <Modal
        testID="review-modal"
        visible={showReviewModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowReviewModal(false)}
      >
        <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
          <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <TouchableOpacity testID="cancel-review-button" onPress={() => setShowReviewModal(false)} className="mr-3 p-2">
              <Icon name="close" size={24} color={isDark ? '#fff' : '#1e293b'} />
            </TouchableOpacity>
            <Text className={`text-xl font-bold flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Rate Your Experience
            </Text>
          </View>

          <ScrollView className="flex-1 px-4 py-6" keyboardShouldPersistTaps="handled">
            <View className="items-center mb-8">
              <Text className={`text-lg mb-4 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                How was your order from {order.business_name || 'this business'}?
              </Text>

              {/* Star Rating */}
              <View testID="review-rating" className="flex-row gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    testID={`review-star-${star}`}
                    onPress={() => setReviewRating(star)}
                    className="p-1"
                  >
                    <Icon
                      name={star <= reviewRating ? 'star' : 'star-outline'}
                      size={40}
                      color={star <= reviewRating ? '#F59E0B' : (isDark ? '#64748B' : '#CBD5E1')}
                    />
                  </TouchableOpacity>
                ))}
              </View>
              <Text className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {reviewRating === 5 ? 'Excellent!' : reviewRating === 4 ? 'Great!' : reviewRating === 3 ? 'Good' : reviewRating === 2 ? 'Fair' : 'Poor'}
              </Text>
            </View>

            {/* Comment */}
            <View className="mb-6">
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Tell us more (optional)
              </Text>
              <TextInput
                testID="review-comment-input"
                value={reviewComment}
                onChangeText={setReviewComment}
                placeholder="What did you like or dislike?"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                className={`px-4 py-3 rounded-xl h-32 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              />
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              testID="submit-review-button"
              onPress={handleSubmitReview}
              disabled={createReviewMutation.isPending}
              className={`py-4 rounded-xl items-center ${createReviewMutation.isPending ? 'bg-slate-400' : 'bg-blue-500'}`}
            >
              {createReviewMutation.isPending ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text className="text-white font-semibold">Submit Review</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

