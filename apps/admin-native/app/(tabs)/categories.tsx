import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  useColorScheme,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';

// Types
interface Category {
  id: number;
  name: string;
  description?: string;
  icon?: string;
  business_count: number;
  is_active: boolean;
  created_at: string;
}

// Native API service
const nativeCategoryService = {
  async getCategories(search?: string): Promise<{ data: Category[]; total: number }> {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return nativeApiClient.get<{ data: Category[]; total: number }>(`/admin/categories${query}`);
  },
  async createCategory(data: { name: string; description?: string }): Promise<Category> {
    return nativeApiClient.post<Category>('/admin/categories', data);
  },
  async updateCategory(id: number, data: { name: string; description?: string }): Promise<Category> {
    return nativeApiClient.put<Category>(`/admin/categories/${id}`, data);
  },
  async deleteCategory(id: number): Promise<void> {
    await nativeApiClient.delete(`/admin/categories/${id}`);
  },
  async toggleCategory(id: number, isActive: boolean): Promise<void> {
    await nativeApiClient.patch(`/admin/categories/${id}`, { is_active: isActive });
  },
};

export default function CategoriesScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-categories', searchQuery],
    queryFn: () => nativeCategoryService.getCategories(searchQuery),
    staleTime: 1000 * 60,
  });

  const categories = data?.data || [];

  const deleteMutation = useMutation({
    mutationFn: (id: number) => nativeCategoryService.deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      Alert.alert('Success', 'Category deleted');
    },
    onError: () => Alert.alert('Error', 'Failed to delete category'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      nativeCategoryService.toggleCategory(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
    onError: () => Alert.alert('Error', 'Failed to update category'),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleDelete = (category: Category) => {
    if (category.business_count > 0) {
      Alert.alert('Cannot Delete', `This category has ${category.business_count} businesses associated with it.`);
      return;
    }
    Alert.alert('Delete Category', `Delete "${category.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(category.id) },
    ]);
  };

  const handleToggle = (category: Category) => {
    toggleMutation.mutate({ id: category.id, isActive: !category.is_active });
  };

  const handleAddCategory = () => {
    Alert.prompt(
      'Add Category',
      'Enter category name:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: async (name) => {
            if (name?.trim()) {
              try {
                await nativeCategoryService.createCategory({ name: name.trim() });
                queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
                Alert.alert('Success', 'Category created');
              } catch {
                Alert.alert('Error', 'Failed to create category');
              }
            }
          },
        },
      ],
      'plain-text'
    );
  };

  const renderCategory = ({ item }: { item: Category }) => {
    const isProcessing = deleteMutation.isPending || toggleMutation.isPending;

    return (
      <View className={`mx-4 mb-3 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
        <View className="flex-row items-start justify-between mb-2">
          <View className="flex-row items-center flex-1">
            <View className={`w-10 h-10 rounded-xl items-center justify-center ${item.is_active ? 'bg-blue-500' : 'bg-slate-400'}`}>
              <Ionicons name="pricetag" size={20} color="white" />
            </View>
            <View className="ml-3 flex-1">
              <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
              {item.description && (
                <Text className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={1}>
                  {item.description}
                </Text>
              )}
            </View>
          </View>
          <TouchableOpacity
            onPress={() => handleToggle(item)}
            disabled={isProcessing}
            className={`px-2 py-1 rounded-full ${item.is_active ? 'bg-green-100' : 'bg-slate-100'}`}
          >
            <Text className={`text-xs font-medium ${item.is_active ? 'text-green-700' : 'text-slate-500'}`}>
              {item.is_active ? 'Active' : 'Inactive'}
            </Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center justify-between mt-2">
          <View className={`px-2 py-1 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
            <Text className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {item.business_count} {item.business_count === 1 ? 'business' : 'businesses'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => handleDelete(item)}
            disabled={isProcessing || item.business_count > 0}
            className={`px-3 py-1.5 rounded-lg ${item.business_count > 0 ? 'bg-slate-300' : 'bg-red-500'}`}
          >
            <Text className={`text-xs font-medium ${item.business_count > 0 ? 'text-slate-500' : 'text-white'}`}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`} edges={['top']}>
      {/* Header */}
      <View className="px-4 pt-4 pb-2 flex-row items-center justify-between">
        <View>
          <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Categories</Text>
          <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {data?.total || 0} categories
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleAddCategory}
          className="bg-blue-500 px-4 py-2 rounded-xl flex-row items-center"
        >
          <Ionicons name="add" size={18} color="white" />
          <Text className="text-white font-medium ml-1">Add</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View className="px-4 pb-3">
        <View className={`flex-row items-center px-4 py-2 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
          <Ionicons name="search-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
          <TextInput
            className={`flex-1 ml-2 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
            placeholder="Search categories..."
            placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Categories List */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text className={`mt-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading categories...</Text>
        </View>
      ) : (
        <FlatList
          data={categories}
          renderItem={renderCategory}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={isDark ? '#94A3B8' : '#64748B'} />
          }
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-12">
              <Ionicons name="pricetags-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text className={`mt-3 text-base ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No categories found
              </Text>
              <TouchableOpacity onPress={handleAddCategory} className="mt-4 bg-blue-500 px-6 py-3 rounded-xl">
                <Text className="text-white font-medium">Add First Category</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

