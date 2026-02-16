import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import { useNativeAuth } from '@mot/auth/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';

type ItemEditRouteProp = RouteProp<RootStackParamList, 'ItemEdit'>;

interface MenuItem {
  id: number;
  name: string;
  description?: string;
  price: number;
  image_url?: string;
  category_id?: number;
  is_available: boolean;
  is_vegetarian: boolean;
  preparation_time?: number;
  sort_order?: number;
}

interface MenuCategory {
  id: number;
  name: string;
}

const nativeItemService = {
  async getItem(itemId: number): Promise<MenuItem> {
    return nativeApiClient.get<MenuItem>(`/menu/items/${itemId}`);
  },
  async updateItem(itemId: number, data: Partial<MenuItem>): Promise<MenuItem> {
    return nativeApiClient.put<MenuItem>(`/menu/items/${itemId}`, data);
  },
  async deleteItem(itemId: number): Promise<void> {
    await nativeApiClient.delete(`/menu/items/${itemId}`);
  },
  async getCategories(businessId: number): Promise<MenuCategory[]> {
    return nativeApiClient.get<MenuCategory[]>(`/business/${businessId}/menu/categories`);
  },
};

export default function ItemEditScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const route = useRoute<ItemEditRouteProp>();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { businessId: authBusinessId } = useNativeAuth();
  const businessId = authBusinessId || 0;
  const { id } = route.params;
  const itemId = parseInt(id, 10);

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    image_url: '',
    category_id: 0,
    is_available: true,
    is_vegetarian: false,
    preparation_time: '',
  });

  // Fetch item data
  const { data: item, isLoading } = useQuery({
    queryKey: ['menu-item', itemId],
    queryFn: () => nativeItemService.getItem(itemId),
    enabled: !!itemId,
  });

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ['menu-categories', businessId],
    queryFn: () => nativeItemService.getCategories(businessId),
    enabled: !!businessId,
  });

  // Populate form when item loads
  useEffect(() => {
    if (item) {
      setForm({
        name: item.name || '',
        description: item.description || '',
        price: item.price?.toString() || '',
        image_url: item.image_url || '',
        category_id: item.category_id || 0,
        is_available: item.is_available ?? true,
        is_vegetarian: item.is_vegetarian ?? false,
        preparation_time: item.preparation_time?.toString() || '',
      });
    }
  }, [item]);

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: Partial<MenuItem>) => nativeItemService.updateItem(itemId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-item', itemId] });
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      Alert.alert('Success', 'Item updated successfully', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    },
    onError: () => Alert.alert('Error', 'Failed to update item'),
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: () => nativeItemService.deleteItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      Alert.alert('Deleted', 'Item has been removed', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    },
    onError: () => Alert.alert('Error', 'Failed to delete item'),
  });

  const handleSave = () => {
    if (!form.name.trim()) {
      Alert.alert('Error', 'Please enter item name');
      return;
    }
    if (!form.price || isNaN(parseFloat(form.price))) {
      Alert.alert('Error', 'Please enter a valid price');
      return;
    }

    updateMutation.mutate({
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      price: parseFloat(form.price),
      image_url: form.image_url.trim() || undefined,
      category_id: form.category_id || undefined,
      is_available: form.is_available,
      is_vegetarian: form.is_vegetarian,
      preparation_time: form.preparation_time ? parseInt(form.preparation_time, 10) : undefined,
    });
  };

  const handleDelete = () => {
    Alert.alert('Delete Item', 'Are you sure you want to delete this item? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
    ]);
  };

  if (isLoading) {
    return (
      <SafeAreaView className={`flex-1 items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <View className={`flex-row items-center justify-between px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#0F172A'} />
        </TouchableOpacity>
        <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Edit Item</Text>
        <TouchableOpacity onPress={handleSave} disabled={updateMutation.isPending}>
          {updateMutation.isPending ? (
            <ActivityIndicator size="small" color="#3B82F6" />
          ) : (
            <Text className="text-blue-500 font-semibold">Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView className="flex-1 p-4">
          {/* Image Preview */}
          <View className="items-center mb-6">
            {form.image_url ? (
              <Image source={{ uri: form.image_url }} className="w-32 h-32 rounded-xl" resizeMode="cover" />
            ) : (
              <View className={`w-32 h-32 rounded-xl items-center justify-center ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                <Icon name="image-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
              </View>
            )}
            <TouchableOpacity className="mt-2">
              <Text className="text-blue-500 font-medium">Change Image</Text>
            </TouchableOpacity>
          </View>

          {/* Form Fields */}
          <View className="gap-4">
            {/* Name */}
            <View>
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Item Name *</Text>
              <TextInput
                value={form.name}
                onChangeText={(text) => setForm({ ...form, name: text })}
                placeholder="Enter item name"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                className={`p-4 rounded-xl ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
              />
            </View>

            {/* Description */}
            <View>
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Description</Text>
              <TextInput
                value={form.description}
                onChangeText={(text) => setForm({ ...form, description: text })}
                placeholder="Enter description"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                multiline
                numberOfLines={3}
                className={`p-4 rounded-xl ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
                style={{ minHeight: 80, textAlignVertical: 'top' }}
              />
            </View>

            {/* Price */}
            <View>
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Price (₹) *</Text>
              <TextInput
                value={form.price}
                onChangeText={(text) => setForm({ ...form, price: text })}
                placeholder="0.00"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                keyboardType="decimal-pad"
                className={`p-4 rounded-xl ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
              />
            </View>

            {/* Category */}
            <View>
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <TouchableOpacity
                  onPress={() => setForm({ ...form, category_id: 0 })}
                  className={`px-4 py-2 rounded-lg ${form.category_id === 0 ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
                >
                  <Text className={`font-medium ${form.category_id === 0 ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    None
                  </Text>
                </TouchableOpacity>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => setForm({ ...form, category_id: cat.id })}
                    className={`px-4 py-2 rounded-lg ${form.category_id === cat.id ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
                  >
                    <Text className={`font-medium ${form.category_id === cat.id ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Preparation Time */}
            <View>
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Prep Time (minutes)</Text>
              <TextInput
                value={form.preparation_time}
                onChangeText={(text) => setForm({ ...form, preparation_time: text })}
                placeholder="15"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                keyboardType="number-pad"
                className={`p-4 rounded-xl ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
              />
            </View>

            {/* Image URL */}
            <View>
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Image URL</Text>
              <TextInput
                value={form.image_url}
                onChangeText={(text) => setForm({ ...form, image_url: text })}
                placeholder="https://example.com/image.jpg"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                autoCapitalize="none"
                className={`p-4 rounded-xl ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-900'}`}
              />
            </View>

            {/* Toggles */}
            <View className={`rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className={`flex-row items-center justify-between p-4 ${isDark ? 'border-b border-slate-700' : 'border-b border-slate-200'}`}>
                <View>
                  <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Available</Text>
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Show item in menu</Text>
                </View>
                <Switch
                  value={form.is_available}
                  onValueChange={(value) => setForm({ ...form, is_available: value })}
                  trackColor={{ false: '#767577', true: '#3B82F6' }}
                />
              </View>
              <View className="flex-row items-center justify-between p-4">
                <View>
                  <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Vegetarian</Text>
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Mark as veg item</Text>
                </View>
                <Switch
                  value={form.is_vegetarian}
                  onValueChange={(value) => setForm({ ...form, is_vegetarian: value })}
                  trackColor={{ false: '#767577', true: '#10B981' }}
                />
              </View>
            </View>

            {/* Delete Button */}
            <TouchableOpacity
              onPress={handleDelete}
              disabled={deleteMutation.isPending}
              className="py-4 rounded-xl items-center border border-red-500 mt-4"
            >
              {deleteMutation.isPending ? (
                <ActivityIndicator color="#EF4444" />
              ) : (
                <View className="flex-row items-center">
                  <Icon name="trash-outline" size={20} color="#EF4444" />
                  <Text className="text-red-500 font-semibold ml-2">Delete Item</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <View className="h-8" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

