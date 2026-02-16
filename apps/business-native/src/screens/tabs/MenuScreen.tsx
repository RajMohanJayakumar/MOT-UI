import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Image,
  FlatList,
  Modal,
  TextInput,
  Alert,
  Switch,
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

interface MenuCategory {
  id: number;
  name: string;
  description?: string;
  sort_order: number;
  items_count?: number;
}

interface MenuItem {
  id: number;
  name: string;
  description?: string;
  price: number;
  category_id?: number;
  category_name?: string;
  image_url?: string;
  is_available: boolean;
  sort_order: number;
}

// Native menu service
const nativeMenuService = {
  async getCategories(businessId: number): Promise<MenuCategory[]> {
    return nativeApiClient.get<MenuCategory[]>(`/business/${businessId}/menu/categories`);
  },
  async getItems(businessId: number, categoryId?: number): Promise<MenuItem[]> {
    const params = categoryId ? { category_id: categoryId } : {};
    return nativeApiClient.get<MenuItem[]>(`/business/${businessId}/menu/items`, { params });
  },
  async toggleAvailability(itemId: number, isAvailable: boolean): Promise<MenuItem> {
    return nativeApiClient.patch<MenuItem>(`/menu/items/${itemId}`, { is_available: isAvailable });
  },
  async createItem(businessId: number, data: Partial<MenuItem>): Promise<MenuItem> {
    return nativeApiClient.post<MenuItem>(`/business/${businessId}/menu/items`, data);
  },
  async updateItem(itemId: number, data: Partial<MenuItem>): Promise<MenuItem> {
    return nativeApiClient.put<MenuItem>(`/menu/items/${itemId}`, data);
  },
  async deleteItem(itemId: number): Promise<void> {
    await nativeApiClient.delete(`/menu/items/${itemId}`);
  },
};

export default function MenuScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();
  const { businessId: authBusinessId } = useNativeAuth();

  const businessId = authBusinessId || 0;

  const [selectedCategoryId, setSelectedCategoryId] = useState<number | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemForm, setItemForm] = useState({ name: '', description: '', price: '' });

  // Fetch categories
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['menu-categories', businessId],
    queryFn: () => nativeMenuService.getCategories(businessId),
    enabled: !!businessId,
  });

  // Fetch menu items
  const { data: items = [], isLoading: itemsLoading, refetch } = useQuery({
    queryKey: ['menu-items', businessId, selectedCategoryId],
    queryFn: () => nativeMenuService.getItems(businessId, selectedCategoryId),
    enabled: !!businessId,
  });

  // Toggle availability mutation
  const toggleMutation = useMutation({
    mutationFn: ({ itemId, isAvailable }: { itemId: number; isAvailable: boolean }) =>
      nativeMenuService.toggleAvailability(itemId, isAvailable),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['menu-items'] }),
    onError: () => Alert.alert('Error', 'Failed to update availability'),
  });

  // Create/Update item mutation
  const saveMutation = useMutation({
    mutationFn: (data: Partial<MenuItem> & { id?: number }) => {
      if (data.id) {
        return nativeMenuService.updateItem(data.id, data);
      }
      return nativeMenuService.createItem(businessId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      setShowAddModal(false);
      setEditingItem(null);
      setItemForm({ name: '', description: '', price: '' });
      Alert.alert('Success', editingItem ? 'Item updated' : 'Item added');
    },
    onError: () => Alert.alert('Error', 'Failed to save item'),
  });

  // Delete item mutation
  const deleteMutation = useMutation({
    mutationFn: (itemId: number) => nativeMenuService.deleteItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      Alert.alert('Success', 'Item deleted');
    },
    onError: () => Alert.alert('Error', 'Failed to delete item'),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setItemForm({ name: item.name, description: item.description || '', price: item.price.toString() });
    setShowAddModal(true);
  };

  const handleSave = () => {
    if (!itemForm.name.trim()) {
      Alert.alert('Error', 'Please enter item name');
      return;
    }
    if (!itemForm.price || isNaN(parseFloat(itemForm.price))) {
      Alert.alert('Error', 'Please enter a valid price');
      return;
    }
    saveMutation.mutate({
      id: editingItem?.id,
      name: itemForm.name,
      description: itemForm.description,
      price: parseFloat(itemForm.price),
      category_id: selectedCategoryId,
    });
  };

  const handleDelete = (item: MenuItem) => {
    Alert.alert('Delete Item', `Are you sure you want to delete "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
    ]);
  };

  const isLoading = categoriesLoading || itemsLoading;

  const renderItem = ({ item }: { item: MenuItem }) => (
    <View className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
      <View className="flex-row">
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} className="w-20 h-20 rounded-lg" />
        ) : (
          <View className="w-20 h-20 rounded-lg bg-slate-300 items-center justify-center">
            <Icon name="restaurant" size={32} color="#64748B" />
          </View>
        )}
        <View className="flex-1 ml-3">
          <View className="flex-row items-center justify-between">
            <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
            <Switch
              value={item.is_available}
              onValueChange={(value) => toggleMutation.mutate({ itemId: item.id, isAvailable: value })}
              trackColor={{ false: '#767577', true: '#3B82F6' }}
            />
          </View>
          {item.description && (
            <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={2}>
              {item.description}
            </Text>
          )}
          <View className="flex-row items-center justify-between mt-2">
            <Text className="text-blue-500 font-bold">₹{item.price}</Text>
            <View className="flex-row gap-2">
              <TouchableOpacity onPress={() => openEditModal(item)} className="p-2 rounded-lg bg-blue-100">
                <Icon name="pencil" size={16} color="#3B82F6" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item)} className="p-2 rounded-lg bg-red-100">
                <Icon name="trash" size={16} color="#EF4444" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <View className="px-4 pt-4 pb-2 flex-row items-center justify-between">
        <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Menu</Text>
        <TouchableOpacity
          onPress={() => {
            setEditingItem(null);
            setItemForm({ name: '', description: '', price: '' });
            setShowAddModal(true);
          }}
          className="bg-blue-500 px-4 py-2 rounded-lg flex-row items-center"
        >
          <Icon name="add" size={20} color="white" />
          <Text className="text-white font-medium ml-1">Add Item</Text>
        </TouchableOpacity>
      </View>

      {/* Categories Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 py-2">
        <TouchableOpacity
          onPress={() => setSelectedCategoryId(undefined)}
          className={`px-4 py-2 mr-2 rounded-lg ${!selectedCategoryId ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
        >
          <Text className={!selectedCategoryId ? 'text-white font-medium' : isDark ? 'text-slate-300' : 'text-slate-700'}>
            All
          </Text>
        </TouchableOpacity>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            onPress={() => setSelectedCategoryId(cat.id)}
            className={`px-4 py-2 mr-2 rounded-lg ${selectedCategoryId === cat.id ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
          >
            <Text className={selectedCategoryId === cat.id ? 'text-white font-medium' : isDark ? 'text-slate-300' : 'text-slate-700'}>
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Menu Items */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Icon name="restaurant-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg font-semibold mt-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>No Menu Items</Text>
          <Text className={`text-center mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Add your first menu item to get started
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}

      {/* Add/Edit Modal */}
      <Modal visible={showAddModal} transparent animationType="slide">
        <View className="flex-1 bg-black/50 justify-end">
          <View className={`rounded-t-3xl p-6 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <View className="flex-row items-center justify-between mb-6">
              <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {editingItem ? 'Edit Item' : 'Add Item'}
              </Text>
              <TouchableOpacity onPress={() => { setShowAddModal(false); setEditingItem(null); }}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>

            <Text className={`mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Name *</Text>
            <TextInput
              value={itemForm.name}
              onChangeText={(text) => setItemForm({ ...itemForm, name: text })}
              placeholder="Item name"
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              className={`p-3 rounded-lg mb-4 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
            />

            <Text className={`mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Description</Text>
            <TextInput
              value={itemForm.description}
              onChangeText={(text) => setItemForm({ ...itemForm, description: text })}
              placeholder="Item description"
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              multiline
              className={`p-3 rounded-lg mb-4 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              style={{ minHeight: 80, textAlignVertical: 'top' }}
            />

            <Text className={`mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Price (₹) *</Text>
            <TextInput
              value={itemForm.price}
              onChangeText={(text) => setItemForm({ ...itemForm, price: text })}
              placeholder="0.00"
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              keyboardType="numeric"
              className={`p-3 rounded-lg mb-6 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
            />

            <TouchableOpacity
              onPress={handleSave}
              disabled={saveMutation.isPending}
              className={`py-4 rounded-xl items-center ${saveMutation.isPending ? 'bg-blue-300' : 'bg-blue-500'}`}
            >
              {saveMutation.isPending ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-semibold text-lg">{editingItem ? 'Update Item' : 'Add Item'}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

