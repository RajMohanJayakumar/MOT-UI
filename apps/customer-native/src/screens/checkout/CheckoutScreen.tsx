import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import { useNativeAuth } from '@mot/auth/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type CheckoutRouteProp = RouteProp<RootStackParamList, 'Checkout'>;

interface CartItem {
  id: string;
  itemId: number;
  businessId: number;
  name: string;
  description?: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  notes?: string;
}

interface CartState {
  items: CartItem[];
  businessId: number | null;
  businessName: string | null;
  addItem: (item: Omit<CartItem, 'id'>) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  setBusinessInfo: (businessId: number, businessName: string) => void;
  getTotal: () => number;
  getItemCount: () => number;
  loadCart: () => Promise<void>;
  saveCart: () => Promise<void>;
}

// Cart store for native app
export const useNativeCartStore = create<CartState>((set, get) => ({
  items: [],
  businessId: null,
  businessName: null,

  addItem: (item) => {
    const state = get();
    if (state.businessId && state.businessId !== item.businessId) {
      Alert.alert(
        'Different Business',
        'Adding items from a different business will clear your current cart. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Continue',
            onPress: () => {
              set({
                items: [{ ...item, id: `${item.itemId}-${Date.now()}` }],
                businessId: item.businessId,
              });
              get().saveCart();
            },
          },
        ]
      );
      return;
    }
    const existingItem = state.items.find((i) => i.itemId === item.itemId);
    if (existingItem) {
      set({
        items: state.items.map((i) =>
          i.id === existingItem.id ? { ...i, quantity: i.quantity + item.quantity } : i
        ),
      });
    } else {
      set({
        items: [...state.items, { ...item, id: `${item.itemId}-${Date.now()}` }],
        businessId: item.businessId,
      });
    }
    get().saveCart();
  },

  removeItem: (id) => {
    set((state) => ({ items: state.items.filter((item) => item.id !== id) }));
    get().saveCart();
  },

  updateQuantity: (id, quantity) => {
    if (quantity <= 0) {
      get().removeItem(id);
      return;
    }
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, quantity } : item)),
    }));
    get().saveCart();
  },

  clearCart: () => {
    set({ items: [], businessId: null, businessName: null });
    AsyncStorage.removeItem('mot-cart');
  },

  setBusinessInfo: (businessId, businessName) => {
    set({ businessId, businessName });
    get().saveCart();
  },

  getTotal: () => get().items.reduce((total, item) => total + item.price * item.quantity, 0),
  getItemCount: () => get().items.reduce((count, item) => count + item.quantity, 0),

  loadCart: async () => {
    try {
      const cartData = await AsyncStorage.getItem('mot-cart');
      if (cartData) {
        const parsed = JSON.parse(cartData);
        set({ items: parsed.items || [], businessId: parsed.businessId, businessName: parsed.businessName });
      }
    } catch (error) {
      console.error('Failed to load cart:', error);
    }
  },

  saveCart: async () => {
    try {
      const state = get();
      await AsyncStorage.setItem(
        'mot-cart',
        JSON.stringify({ items: state.items, businessId: state.businessId, businessName: state.businessName })
      );
    } catch (error) {
      console.error('Failed to save cart:', error);
    }
  },
}));

// Native checkout service
const nativeCheckoutService = {
  async createOrder(data: {
    business_id: number;
    order_type: string;
    items: Array<{ item_id: number; item_name: string; quantity: number; unit_price: number; total_price: number }>;
    total_amount: number;
    final_amount: number;
    special_instructions?: string;
    delivery_address?: string;
    delivery_phone?: string;
  }): Promise<{ id: number; token: string }> {
    return nativeApiClient.post<{ id: number; token: string }>('/orders', data);
  },

  async createPayment(data: {
    order_id: number;
    payment_method: string;
    customer_email?: string;
    customer_phone?: string;
  }): Promise<{ payment: { id: number }; razorpay_order: { id: string } }> {
    return nativeApiClient.post('/payments/order', data);
  },
};

export default function CheckoutScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useNativeAuth();

  const { items, businessId, businessName, getTotal, clearCart, updateQuantity, removeItem, loadCart } =
    useNativeCartStore();

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState(user?.phone_number || '');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'wallet' | 'netbanking'>('upi');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { loadCart(); }, []);

  const total = getTotal();

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      if (!businessId) throw new Error('Business information is missing');
      if (!deliveryAddress) throw new Error('Please provide a delivery address');
      if (!deliveryPhone) throw new Error('Please provide a phone number');

      const orderItems = items.map((item) => ({
        item_id: item.itemId,
        item_name: item.name,
        quantity: item.quantity,
        unit_price: item.price,
        total_price: item.price * item.quantity,
      }));

      const order = await nativeCheckoutService.createOrder({
        business_id: businessId,
        order_type: 'delivery',
        items: orderItems,
        total_amount: total,
        final_amount: total,
        special_instructions: specialInstructions,
        delivery_address: deliveryAddress,
        delivery_phone: deliveryPhone,
      });

      return order;
    },
    onSuccess: (order) => {
      Alert.alert('Order Placed!', `Your order #${order.id} has been placed successfully.`, [
        {
          text: 'Track Order',
          onPress: () => {
            clearCart();
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            navigation.navigate('TrackOrder', { orderId: order.id });
          },
        },
      ]);
    },
    onError: (error: any) => {
      Alert.alert('Error', error.message || 'Failed to place order');
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadCart();
    setRefreshing(false);
  }, [loadCart]);

  const paymentMethods = [
    { id: 'upi', label: 'UPI', icon: 'phone-portrait' },
    { id: 'card', label: 'Card', icon: 'card' },
    { id: 'wallet', label: 'Wallet', icon: 'wallet' },
    { id: 'netbanking', label: 'Net Banking', icon: 'globe' },
  ] as const;

  if (items.length === 0) {
    return (
      <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <View className="flex-row items-center px-4 py-3 border-b border-slate-200">
          <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
            <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1E293B'} />
          </TouchableOpacity>
          <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Checkout</Text>
        </View>
        <View className="flex-1 items-center justify-center px-6">
          <Icon name="cart-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-xl font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Your Cart is Empty
          </Text>
          <Text className={`text-center mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Add items to your cart to checkout
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('MainTabs' as any)}
            className="mt-8 px-8 py-4 bg-blue-500 rounded-xl"
          >
            <Text className="text-white font-semibold">Browse Businesses</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`} edges={['top']}>
      {/* Header */}
      <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
          <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1E293B'} />
        </TouchableOpacity>
        <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Checkout</Text>
      </View>

      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Business Info */}
        <View className={`mx-4 mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Order from</Text>
          <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{businessName}</Text>
        </View>

        {/* Cart Items */}
        <View className={`mx-4 mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Order Items</Text>
          {items.map((item) => (
            <View key={item.id} className="flex-row items-center justify-between py-2 border-b border-slate-200">
              <View className="flex-1">
                <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>₹{item.price} each</Text>
              </View>
              <View className="flex-row items-center">
                <TouchableOpacity
                  onPress={() => updateQuantity(item.id, item.quantity - 1)}
                  className={`w-8 h-8 rounded-lg items-center justify-center ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}
                >
                  <Icon name="remove" size={16} color={isDark ? '#fff' : '#1E293B'} />
                </TouchableOpacity>
                <Text className={`mx-3 font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.quantity}</Text>
                <TouchableOpacity
                  onPress={() => updateQuantity(item.id, item.quantity + 1)}
                  className={`w-8 h-8 rounded-lg items-center justify-center ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}
                >
                  <Icon name="add" size={16} color={isDark ? '#fff' : '#1E293B'} />
                </TouchableOpacity>
                <Text className={`ml-4 font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  ₹{(item.price * item.quantity).toFixed(2)}
                </Text>
              </View>
            </View>
          ))}
          <View className="flex-row justify-between pt-3">
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Total</Text>
            <Text className="text-lg font-bold text-blue-500">₹{total.toFixed(2)}</Text>
          </View>
        </View>

        {/* Delivery Details */}
        <View className={`mx-4 mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Delivery Details</Text>
          <Text className={`text-sm mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Phone Number</Text>
          <TextInput
            value={deliveryPhone}
            onChangeText={setDeliveryPhone}
            placeholder="Enter phone number"
            placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
            keyboardType="phone-pad"
            className={`p-3 rounded-lg mb-3 ${isDark ? 'bg-slate-700 text-white' : 'bg-white text-slate-900'}`}
          />
          <Text className={`text-sm mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Delivery Address</Text>
          <TextInput
            value={deliveryAddress}
            onChangeText={setDeliveryAddress}
            placeholder="Enter delivery address"
            placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
            multiline
            numberOfLines={3}
            className={`p-3 rounded-lg mb-3 ${isDark ? 'bg-slate-700 text-white' : 'bg-white text-slate-900'}`}
            style={{ textAlignVertical: 'top', minHeight: 80 }}
          />
          <Text className={`text-sm mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Special Instructions (Optional)</Text>
          <TextInput
            value={specialInstructions}
            onChangeText={setSpecialInstructions}
            placeholder="Any special requests?"
            placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
            multiline
            className={`p-3 rounded-lg ${isDark ? 'bg-slate-700 text-white' : 'bg-white text-slate-900'}`}
            style={{ textAlignVertical: 'top', minHeight: 60 }}
          />
        </View>

        {/* Payment Method */}
        <View className={`mx-4 mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
          <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Payment Method</Text>
          <View className="flex-row flex-wrap gap-2">
            {paymentMethods.map((method) => (
              <TouchableOpacity
                key={method.id}
                onPress={() => setPaymentMethod(method.id)}
                className={`flex-row items-center px-4 py-3 rounded-lg ${
                  paymentMethod === method.id
                    ? 'bg-blue-500'
                    : isDark
                    ? 'bg-slate-700'
                    : 'bg-white border border-slate-200'
                }`}
              >
                <Icon
                  name={method.icon}
                  size={18}
                  color={paymentMethod === method.id ? '#fff' : isDark ? '#94A3B8' : '#64748B'}
                />
                <Text
                  className={`ml-2 font-medium ${
                    paymentMethod === method.id ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {method.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Place Order Button */}
        <View className="mx-4 mt-6 mb-8">
          <TouchableOpacity
            onPress={() => createOrderMutation.mutate()}
            disabled={createOrderMutation.isPending || !deliveryAddress || !deliveryPhone}
            className={`py-4 rounded-xl items-center ${
              createOrderMutation.isPending || !deliveryAddress || !deliveryPhone ? 'bg-blue-300' : 'bg-blue-500'
            }`}
          >
            {createOrderMutation.isPending ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-semibold text-lg">Place Order - ₹{total.toFixed(2)}</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

