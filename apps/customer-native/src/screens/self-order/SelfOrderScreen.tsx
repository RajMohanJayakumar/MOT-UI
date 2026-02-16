import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useQuery, useMutation } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';

type SelfOrderRouteProp = RouteProp<RootStackParamList, 'SelfOrder'>;

interface TableInfo {
  id: string;
  number: string;
  business_id: number;
  business_name: string;
  capacity: number;
  status: string;
}

interface MenuCategory {
  id: number;
  name: string;
  sort_order: number;
}

interface MenuItem {
  id: number;
  name: string;
  description?: string;
  price: number;
  image_url?: string;
  category_id: number;
  is_available: boolean;
  is_vegetarian?: boolean;
}

interface CartItem extends MenuItem {
  quantity: number;
  notes?: string;
}

const nativeSelfOrderService = {
  async getTableInfo(tableId: string): Promise<TableInfo> {
    return nativeApiClient.get<TableInfo>(`/tables/${tableId}`);
  },
  async getMenu(businessId: number): Promise<{ categories: MenuCategory[]; items: MenuItem[] }> {
    const [categories, items] = await Promise.all([
      nativeApiClient.get<MenuCategory[]>(`/business/${businessId}/menu/categories`),
      nativeApiClient.get<MenuItem[]>(`/business/${businessId}/menu/items`),
    ]);
    return { categories, items };
  },
  async placeOrder(data: {
    business_id: number;
    table_id: string;
    items: { menu_item_id: number; quantity: number; notes?: string }[];
    customer_name?: string;
    special_instructions?: string;
  }): Promise<{ order_id: number; token: string }> {
    return nativeApiClient.post<{ order_id: number; token: string }>('/orders/table', data);
  },
};

export default function SelfOrderScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const route = useRoute<SelfOrderRouteProp>();
  const navigation = useNavigation();
  const { tableId } = route.params;

  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);

  // Fetch table info
  const { data: tableInfo, isLoading: tableLoading } = useQuery({
    queryKey: ['table-info', tableId],
    queryFn: () => nativeSelfOrderService.getTableInfo(tableId),
  });

  // Fetch menu
  const { data: menuData, isLoading: menuLoading } = useQuery({
    queryKey: ['table-menu', tableInfo?.business_id],
    queryFn: () => nativeSelfOrderService.getMenu(tableInfo!.business_id),
    enabled: !!tableInfo?.business_id,
  });

  // Place order mutation
  const orderMutation = useMutation({
    mutationFn: () =>
      nativeSelfOrderService.placeOrder({
        business_id: tableInfo!.business_id,
        table_id: tableId,
        items: cart.map((item) => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          notes: item.notes,
        })),
        customer_name: customerName || undefined,
        special_instructions: specialInstructions || undefined,
      }),
    onSuccess: (result) => {
      Alert.alert('Order Placed!', `Your order #${result.order_id} has been placed.`, [
        { text: 'OK', onPress: () => { setCart([]); setShowCheckout(false); navigation.goBack(); } },
      ]);
    },
    onError: () => Alert.alert('Error', 'Failed to place order. Please try again.'),
  });

  const categories = menuData?.categories || [];
  const items = menuData?.items?.filter((i) => i.is_available) || [];

  const filteredItems = useMemo(() => {
    let filtered = items;
    if (selectedCategory) {
      filtered = filtered.filter((i) => i.category_id === selectedCategory);
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (i) => i.name.toLowerCase().includes(query) || i.description?.toLowerCase().includes(query)
      );
    }
    return filtered;
  }, [items, selectedCategory, searchQuery]);

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const updateQuantity = (itemId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === itemId ? { ...c, quantity: Math.max(0, c.quantity + delta) } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const getItemQuantity = (itemId: number) => cart.find((c) => c.id === itemId)?.quantity || 0;

  const isLoading = tableLoading || menuLoading;

  if (isLoading) {
    return (
      <SafeAreaView className={`flex-1 items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className={`mt-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading menu...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <View className={`px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
              <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#0F172A'} />
            </TouchableOpacity>
            <View>
              <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Table {tableInfo?.number || tableId}
              </Text>
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {tableInfo?.business_name || 'Self-Order'}
              </Text>
            </View>
          </View>
          <View className={`px-3 py-1 rounded-full ${isDark ? 'bg-green-500/20' : 'bg-green-100'}`}>
            <Text className="text-green-600 text-sm font-medium">Dine-in</Text>
          </View>
        </View>

        {/* Search */}
        <View className={`flex-row items-center mt-3 px-3 py-2 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
          <Icon name="search" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search menu..."
            placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
            className={`flex-1 ml-2 ${isDark ? 'text-white' : 'text-slate-900'}`}
          />
        </View>
      </View>

      {/* Categories */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="py-3 px-4" contentContainerStyle={{ gap: 8 }}>
        <TouchableOpacity
          onPress={() => setSelectedCategory(null)}
          className={`px-4 py-2 rounded-full ${!selectedCategory ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
        >
          <Text className={`font-medium ${!selectedCategory ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>All</Text>
        </TouchableOpacity>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            onPress={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-full ${selectedCategory === cat.id ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
          >
            <Text className={`font-medium ${selectedCategory === cat.id ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Menu Items */}
      <ScrollView className="flex-1 px-4">
        {filteredItems.length === 0 ? (
          <View className="py-12 items-center">
            <Icon name="restaurant-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
            <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No items found</Text>
          </View>
        ) : (
          filteredItems.map((item) => {
            const qty = getItemQuantity(item.id);
            return (
              <View key={item.id} className={`flex-row p-3 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                {item.image_url && (
                  <Image source={{ uri: item.image_url }} className="w-20 h-20 rounded-lg mr-3" resizeMode="cover" />
                )}
                <View className="flex-1">
                  <View className="flex-row items-center">
                    {item.is_vegetarian && (
                      <View className="w-4 h-4 border-2 border-green-500 rounded-sm items-center justify-center mr-2">
                        <View className="w-2 h-2 rounded-full bg-green-500" />
                      </View>
                    )}
                    <Text className={`font-semibold flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
                  </View>
                  {item.description && (
                    <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={2}>
                      {item.description}
                    </Text>
                  )}
                  <View className="flex-row items-center justify-between mt-2">
                    <Text className="text-blue-500 font-bold">₹{item.price}</Text>
                    {qty > 0 ? (
                      <View className="flex-row items-center bg-blue-500 rounded-lg">
                        <TouchableOpacity onPress={() => updateQuantity(item.id, -1)} className="px-3 py-2">
                          <Icon name="remove" size={18} color="white" />
                        </TouchableOpacity>
                        <Text className="text-white font-bold px-2">{qty}</Text>
                        <TouchableOpacity onPress={() => updateQuantity(item.id, 1)} className="px-3 py-2">
                          <Icon name="add" size={18} color="white" />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity onPress={() => addToCart(item)} className="px-4 py-2 bg-blue-500 rounded-lg">
                        <Text className="text-white font-medium">Add</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            );
          })
        )}
        <View className="h-24" />
      </ScrollView>

      {/* Cart Button */}
      {cartCount > 0 && (
        <TouchableOpacity
          onPress={() => setShowCart(true)}
          className="absolute bottom-6 left-4 right-4 bg-blue-500 py-4 rounded-xl flex-row items-center justify-between px-6"
        >
          <View className="flex-row items-center">
            <View className="w-8 h-8 bg-white/20 rounded-full items-center justify-center">
              <Text className="text-white font-bold">{cartCount}</Text>
            </View>
            <Text className="text-white font-semibold ml-3">View Cart</Text>
          </View>
          <Text className="text-white font-bold text-lg">₹{cartTotal}</Text>
        </TouchableOpacity>
      )}

      {/* Cart Modal */}
      <Modal visible={showCart} animationType="slide">
        <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
          <View className={`flex-row items-center justify-between px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <TouchableOpacity onPress={() => setShowCart(false)}>
              <Icon name="close" size={24} color={isDark ? '#fff' : '#0F172A'} />
            </TouchableOpacity>
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Your Order</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView className="flex-1 p-4">
            {cart.map((item) => (
              <View key={item.id} className={`flex-row items-center p-3 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                <View className="flex-1">
                  <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
                  <Text className="text-blue-500 font-semibold">₹{item.price} × {item.quantity}</Text>
                </View>
                <View className="flex-row items-center">
                  <TouchableOpacity onPress={() => updateQuantity(item.id, -1)} className={`p-2 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                    <Icon name="remove" size={18} color={isDark ? '#fff' : '#0F172A'} />
                  </TouchableOpacity>
                  <Text className={`mx-3 font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.quantity}</Text>
                  <TouchableOpacity onPress={() => updateQuantity(item.id, 1)} className={`p-2 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                    <Icon name="add" size={18} color={isDark ? '#fff' : '#0F172A'} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            <View className={`p-4 rounded-xl mt-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className="flex-row justify-between mb-2">
                <Text className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Subtotal</Text>
                <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>₹{cartTotal}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Total</Text>
                <Text className="text-blue-500 font-bold text-lg">₹{cartTotal}</Text>
              </View>
            </View>
          </ScrollView>

          <View className="p-4">
            <TouchableOpacity onPress={() => { setShowCart(false); setShowCheckout(true); }} className="bg-blue-500 py-4 rounded-xl items-center">
              <Text className="text-white font-semibold text-lg">Proceed to Order</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Checkout Modal */}
      <Modal visible={showCheckout} transparent animationType="slide">
        <View className="flex-1 bg-black/50 justify-end">
          <View className={`rounded-t-3xl p-6 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <View className="flex-row items-center justify-between mb-6">
              <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Confirm Order</Text>
              <TouchableOpacity onPress={() => setShowCheckout(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>

            <TextInput
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="Your name (optional)"
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
            />

            <TextInput
              value={specialInstructions}
              onChangeText={setSpecialInstructions}
              placeholder="Special instructions (optional)"
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              multiline
              className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              style={{ minHeight: 80, textAlignVertical: 'top' }}
            />

            <View className={`p-4 rounded-xl mb-6 ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
              <View className="flex-row justify-between">
                <Text className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Total ({cartCount} items)</Text>
                <Text className="text-blue-500 font-bold text-lg">₹{cartTotal}</Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => orderMutation.mutate()}
              disabled={orderMutation.isPending}
              className={`py-4 rounded-xl items-center ${orderMutation.isPending ? 'bg-blue-300' : 'bg-blue-500'}`}
            >
              {orderMutation.isPending ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-semibold text-lg">Place Order</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

