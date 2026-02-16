'use client';

import { useState, useEffect, useRef, memo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@mot/auth';
import {
  useOrderItems,
  useOrderCategories,
  useDeleteOrderItem,
  useUpdateOrderItem,
  useCreateOrderItem,
  useLowStockItems,
  useOutOfStockItems,
  useCreateOrderCategory,
  useUpdateOrderCategory,
  useDeleteOrderCategory,
  useOrderTags,
} from '../../hooks/useOrderItems';
import { useBusinessBranches } from '../../hooks/useBusiness';
import { useTaxGroups } from '../../hooks/useTax';
import {
  Plus,
  Search,
  MoreVertical,
  Edit,
  Edit2,
  Trash2,
  AlertTriangle,
  AlertCircle,
  FolderOpen,
  Grid3x3,
  List,
  Eye,
  EyeOff,
  Package,
  Download,
  Copy,
} from 'lucide-react';
import { cn, ImageCarousel, ImageLightbox } from '@mot/ui';
import { CreateCategoryModal } from './CreateCategoryModal';
import { CreateOrderItemModal } from './CreateOrderItemModal';
import { EditOrderItemModal } from './EditOrderItemModal';
import { EditCategoryModal } from './EditCategoryModal';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';

/**
 * OrdersTab Component
 *
 * Manages order items with sub-tabs:
 * - All: List of all order items
 * - Categories: Manage order categories
 *
 * Features:
 * - Search and filter
 * - Grid/List view toggle
 * - Stock management
 * - Low stock alerts
 * - Create, edit, delete order items
 * - Responsive design
 */
interface OrdersTabProps {
  branchId?: number;
}

export function OrdersTab({ branchId }: OrdersTabProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { businessId } = useAuth();

  const isBranchContext = !!branchId;
  const currentSubTab = searchParams?.get('subtab') || 'all';
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showEditCategoryModal, setShowEditCategoryModal] = useState(false);
  const [showDeleteCategoryModal, setShowDeleteCategoryModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);

  // Category warning state
  const [showNoCategoryWarning, setShowNoCategoryWarning] = useState(false);

  // Import modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importType, setImportType] = useState<'item' | 'category'>('item');
  const [importingId, setImportingId] = useState<number | null>(null);

  // Import/Duplicate item state - shows create modal with pre-filled data
  const [importDuplicateData, setImportDuplicateData] = useState<{
    name: string;
    description?: string;
    base_price: number;
    preparation_time?: number;
    category_id: number;
    parent_item_id?: number;
    is_active: boolean;
    track_inventory?: boolean;
    current_stock?: number;
    low_stock_threshold?: number;
  } | null>(null);
  const [importDuplicateTitle, setImportDuplicateTitle] = useState<string>('');

  // Lightbox state
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Fetch data - use branchId for filtering if in branch context
  // In branch context, fetch only branch-specific items
  const { data: orderItems, isLoading: itemsLoading } = useOrderItems(businessId!, {
    enabled: !!businessId && currentSubTab === 'all',
    branchId: isBranchContext ? branchId : undefined,
  });

  const { data: lowStockItems } = useLowStockItems(businessId!, {
    enabled: !!businessId && currentSubTab === 'all',
  });

  const { data: outOfStockItems } = useOutOfStockItems(businessId!, {
    enabled: !!businessId && currentSubTab === 'all',
  });

  const { data: categories, isLoading: categoriesLoading } = useOrderCategories(businessId!, {
    enabled: !!businessId,
    branchId: isBranchContext ? branchId : undefined,
  });

  // Fetch business-level items for import (when in branch context)
  const { data: businessItems } = useOrderItems(businessId!, {
    enabled: !!businessId && isBranchContext,
    branchId: undefined, // Fetch business-level only
  });

  // Fetch business-level categories for import (when in branch context)
  const { data: businessCategories } = useOrderCategories(businessId!, {
    enabled: !!businessId && isBranchContext,
    branchId: undefined, // Fetch business-level only
  });

  const { data: branchesData } = useBusinessBranches(businessId!, {
    enabled: !!businessId,
  });

  // Fetch tags for order items
  const { data: tagsData } = useOrderTags(businessId!, {
    enabled: !!businessId,
    branchId: isBranchContext ? branchId : undefined,
    appliesTo: 'order',
  });

  // Fetch tax groups for order items
  const { data: taxGroupsData } = useTaxGroups(businessId!, {
    enabled: !!businessId,
  });

  // Extract branches array from API response (handles { data: Branch[] } structure)
  void (Array.isArray(branchesData) ? branchesData : (branchesData as any)?.data || []); // branches fetched for future use
  // Extract tags array from API response
  const orderTags = Array.isArray(tagsData) ? tagsData : (tagsData as any)?.tags || [];
  // Extract tax groups array from API response
  const taxGroups = Array.isArray(taxGroupsData) ? taxGroupsData : (taxGroupsData as any)?.tax_groups || [];

  // Mutations
  const deleteItemMutation = useDeleteOrderItem();
  const updateItemMutation = useUpdateOrderItem();
  const createItemMutation = useCreateOrderItem();
  const createCategoryMutation = useCreateOrderCategory();
  const updateCategoryMutation = useUpdateOrderCategory();
  const deleteCategoryMutation = useDeleteOrderCategory();

  // Check if categories exist (for validation)
  const hasCategories = categories && categories.length > 0;

  // Handle attempt to create item
  const handleTryCreateItem = () => {
    if (!hasCategories) {
      setShowNoCategoryWarning(true);
    } else {
      setShowCreateModal(true);
    }
  };

  // Sub-tab configuration - same for both contexts now
  // Branches have their own items (created or imported), no activation toggle
  const subTabs = [
    { id: 'all', label: isBranchContext ? 'All Items' : 'All Templates', icon: Grid3x3 },
    { id: 'categories', label: 'Categories', icon: FolderOpen },
  ];

  // Handle sub-tab change
  const handleSubTabChange = (subTabId: string) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    params.set('tab', 'orders');
    params.set('subtab', subTabId);
    router.push(`/manage?${params.toString()}`);
  };

  // Filter items based on search and stock filter
  let filteredItems = orderItems?.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.description?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  if (stockFilter === 'low') {
    const lowStockIds = new Set(lowStockItems?.map(item => item.id) || []);
    filteredItems = filteredItems.filter(item => lowStockIds.has(item.id));
  } else if (stockFilter === 'out') {
    const outOfStockIds = new Set(outOfStockItems?.map(item => item.id) || []);
    filteredItems = filteredItems.filter(item => outOfStockIds.has(item.id));
  }

  // Handle delete item
  const handleDeleteItem = async (itemId: number) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    if (!businessId) return;

    try {
      await deleteItemMutation.mutateAsync({ itemId, businessId });
    } catch (error) {
      console.error('Failed to delete item:', error);
    }
  };

  // Handle toggle item status
  const handleToggleStatus = async (itemId: number, currentStatus: boolean) => {
    try {
      await updateItemMutation.mutateAsync({
        itemId,
        data: { is_active: !currentStatus },
      });
    } catch (error) {
      console.error('Failed to toggle item status:', error);
    }
  };

  // Handle update item
  const handleUpdateItem = async (itemId: number, data: any) => {
    try {
      await updateItemMutation.mutateAsync({
        itemId,
        data,
      });
    } catch (error) {
      console.error('Failed to update item:', error);
      throw error;
    }
  };

  // Handle image click for lightbox
  const handleImageClick = (images: string[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setIsLightboxOpen(true);
  };

  // Handle import item from business - show modal with pre-filled data
  const handleImportItem = (item: any) => {
    if (!businessId || !branchId) return;

    // Show create modal pre-filled with item data
    setImportDuplicateData({
      name: item.name,
      description: item.description,
      base_price: item.base_price,
      preparation_time: item.preparation_time,
      category_id: item.category_id,
      parent_item_id: item.id,
      is_active: true,
      track_inventory: item.track_inventory,
      current_stock: item.current_stock,
      low_stock_threshold: item.low_stock_threshold,
    });
    setImportDuplicateTitle('Import Item from Business');
    setShowImportModal(false);
    setShowCreateModal(true);
  };

  // Handle import category from business
  const handleImportCategory = async (category: any) => {
    if (!businessId || !branchId) return;
    setImportingId(category.id);
    try {
      await createCategoryMutation.mutateAsync({
        business_id: businessId,
        branch_id: branchId,
        parent_category_id: category.id,
        name: category.name,
        description: category.description,
      });
      setShowImportModal(false);
    } catch (error) {
      console.error('Failed to import category:', error);
    } finally {
      setImportingId(null);
    }
  };

  // Handle duplicate order item - show modal with pre-filled data
  const handleDuplicateItem = (item: any) => {
    if (!businessId) return;

    setImportDuplicateData({
      name: `${item.name} (Copy)`,
      description: item.description,
      base_price: item.base_price,
      preparation_time: item.preparation_time,
      category_id: item.category_id,
      is_active: false,
      track_inventory: item.track_inventory,
      current_stock: item.current_stock,
      low_stock_threshold: item.low_stock_threshold,
    });
    setImportDuplicateTitle('Duplicate Item');
    setShowCreateModal(true);
  };

  // Handle create category
  const handleCreateCategory = async (data: { name: string; description?: string }) => {
    if (!businessId) throw new Error('Business ID is required');

    await createCategoryMutation.mutateAsync({
      business_id: businessId,
      branch_id: isBranchContext ? branchId : undefined, // Include branch_id if in branch context
      name: data.name,
      description: data.description,
      sort_order: 0,
      is_active: true,
    });
  };

  // Handle create order item
  const handleCreateOrderItem = async (data: any) => {
    if (!businessId) throw new Error('Business ID is required');

    await createItemMutation.mutateAsync({
      business_id: businessId,
      branch_id: branchId || undefined,
      ...data,
    });
  };

  // Handle update category
  const handleUpdateCategory = async (data: { name: string; description?: string }) => {
    if (!selectedCategory || !businessId) return;

    await updateCategoryMutation.mutateAsync({
      categoryId: selectedCategory.id,
      data: {
        ...data,
        business_id: businessId,
      },
    });
  };

  // Handle delete category
  const handleDeleteCategory = async () => {
    if (!selectedCategory || !businessId) return;

    await deleteCategoryMutation.mutateAsync({
      categoryId: selectedCategory.id,
      businessId,
    });
  };

  // Get stock status
  const getStockStatus = (item: any): 'in' | 'low' | 'out' => {
    if (item.current_stock === 0) return 'out';
    if (item.low_stock_threshold && item.current_stock <= item.low_stock_threshold) return 'low';
    return 'in';
  };

  return (
    <div className="space-y-6">
      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleSubTabChange(tab.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap',
              'min-h-touch',
              currentSubTab === tab.id
                ? 'bg-primary-100 text-primary-700 font-medium'
                : 'text-gray-600 hover:bg-gray-100'
            )}
          >
            <tab.icon className="w-4 h-4" />
            <span className="text-sm">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* All Items Sub-tab */}
      {currentSubTab === 'all' && (
        <div className="space-y-4">
          {/* Stock Alerts */}
          {(lowStockItems && lowStockItems.length > 0) || (outOfStockItems && outOfStockItems.length > 0) ? (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-medium text-amber-900">Stock Alerts</h4>
                  <p className="text-sm text-amber-700 mt-1">
                    {outOfStockItems && outOfStockItems.length > 0 && (
                      <span>{outOfStockItems.length} items out of stock. </span>
                    )}
                    {lowStockItems && lowStockItems.length > 0 && (
                      <span>{lowStockItems.length} items low on stock.</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {/* Header with Search and Actions */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            {/* Search */}
            <div className="relative flex-1 w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search order items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Stock Filter */}
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="all">All Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>

              {/* View Toggle */}
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    'p-2 rounded transition-colors',
                    viewMode === 'grid' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
                  )}
                >
                  <Grid3x3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={cn(
                    'p-2 rounded transition-colors',
                    viewMode === 'list' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
                  )}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              {/* Import from Business Button (branch context only) */}
              {isBranchContext && businessItems && businessItems.length > 0 && (
                <button
                  onClick={() => { setImportType('item'); setShowImportModal(true); }}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors min-h-touch"
                >
                  <Download className="w-5 h-5" />
                  <span className="hidden sm:inline">Import</span>
                </button>
              )}

              {/* Create Button */}
              <button
                onClick={handleTryCreateItem}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors min-h-touch"
              >
                <Plus className="w-5 h-5" />
                <span className="hidden sm:inline">Add Item</span>
              </button>
            </div>
          </div>

          {/* Loading State */}
          {itemsLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          )}

          {/* Empty State */}
          {!itemsLoading && filteredItems.length === 0 && (
            <div className="text-center py-12">
              <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No items found</h3>
              <p className="text-gray-600 mb-6">
                {searchQuery || stockFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Get started by creating your first order item'}
              </p>
              {!searchQuery && stockFilter === 'all' && (
                <button
                  onClick={handleTryCreateItem}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Add Item
                </button>
              )}
            </div>
          )}

          {/* Items Grid/List */}
          {!itemsLoading && filteredItems.length > 0 && (
            <>
              {/* List Header - only show in list view */}
              {viewMode === 'list' && (
                <div className="flex items-center gap-3 px-3 py-2 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500 uppercase tracking-wider rounded-t-lg">
                  <div className="w-10 shrink-0"></div>
                  <div className="flex-1 min-w-0">Name</div>
                  <div className="hidden sm:block w-16 text-right shrink-0">Stock</div>
                  <div className="hidden md:block w-24 text-center shrink-0">Category</div>
                  <div className="hidden lg:block w-20 shrink-0">Availability</div>
                  <div className="w-20 text-right shrink-0">Price</div>
                  <div className="w-16 shrink-0">Status</div>
                  <div className="w-8 shrink-0"></div>
                </div>
              )}
              <div
                className={cn(
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
                    : 'bg-white border border-gray-200 rounded-lg divide-y divide-gray-100'
                )}
              >
                {filteredItems.map((item) => (
                  <div key={item.id} className={viewMode === 'grid' ? 'relative' : ''}>
                    <OrderItemCard
                      item={item}
                      viewMode={viewMode}
                      stockStatus={getStockStatus(item)}
                      onEdit={() => {
                        setSelectedItem(item);
                        setShowEditModal(true);
                      }}
                      onDelete={() => handleDeleteItem(item.id)}
                      onToggleStatus={() => handleToggleStatus(item.id, item.is_active)}
                      onDuplicate={() => handleDuplicateItem(item)}
                      onImageClick={handleImageClick}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Categories Sub-tab */}
      {currentSubTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Order Categories</h3>
            <div className="flex items-center gap-2">
              {/* Import from Business Button (branch context only) */}
              {isBranchContext && businessCategories && businessCategories.length > 0 && (
                <button
                  onClick={() => { setImportType('category'); setShowImportModal(true); }}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors min-h-touch"
                >
                  <Download className="w-5 h-5" />
                  Import
                </button>
              )}
              <button
                onClick={() => setShowCategoryModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors min-h-touch"
              >
                <Plus className="w-5 h-5" />
                Add Category
              </button>
            </div>
          </div>

          {categoriesLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          )}

          {!categoriesLoading && categories && categories.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((category: any) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  onEdit={() => {
                    setSelectedCategory(category);
                    setShowEditCategoryModal(true);
                  }}
                  onDelete={() => {
                    setSelectedCategory(category);
                    setShowDeleteCategoryModal(true);
                  }}
                />
              ))}
            </div>
          )}

          {!categoriesLoading && (!categories || categories.length === 0) && (
            <div className="text-center py-12">
              <FolderOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-6">No categories yet. Create your first category to organize your order items.</p>
              <button
                onClick={() => setShowCategoryModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Category
              </button>
            </div>
          )}
        </div>
      )}      {/* No Category Warning Modal */}
      {showNoCategoryWarning && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Category Required</h3>
            </div>
            <p className="text-gray-600 mb-6">
              You need to create at least one category before adding order items. Categories help organize your items and make them easier for customers to find.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowNoCategoryWarning(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowNoCategoryWarning(false);
                  handleSubTabChange('categories');
                }}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                Create Category
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import from Business Modal */}
      {showImportModal && isBranchContext && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                Import {importType === 'item' ? 'Order Items' : 'Categories'} from Business
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Select {importType === 'item' ? 'items' : 'categories'} to import into this branch
              </p>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {importType === 'item' ? (
                <div className="space-y-2">
                  {businessItems?.filter(item => !orderItems?.some(oi => oi.parent_item_id === item.id)).map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <h4 className="font-medium text-gray-900">{item.name}</h4>
                        <p className="text-sm text-gray-500">${item.base_price?.toFixed(2) || '0.00'}</p>
                      </div>
                      <button
                        onClick={() => handleImportItem(item)}
                        disabled={importingId === item.id}
                        className="px-3 py-1.5 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                      >
                        {importingId === item.id ? 'Importing...' : 'Import'}
                      </button>
                    </div>
                  ))}
                  {(!businessItems || businessItems.filter(item => !orderItems?.some(oi => oi.parent_item_id === item.id)).length === 0) && (
                    <p className="text-center text-gray-500 py-8">No items available to import</p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {businessCategories?.filter(cat => !categories?.some(c => c.parent_category_id === cat.id)).map((category) => (
                    <div key={category.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <h4 className="font-medium text-gray-900">{category.name}</h4>
                        {category.description && <p className="text-sm text-gray-500">{category.description}</p>}
                      </div>
                      <button
                        onClick={() => handleImportCategory(category)}
                        disabled={importingId === category.id}
                        className="px-3 py-1.5 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                      >
                        {importingId === category.id ? 'Importing...' : 'Import'}
                      </button>
                    </div>
                  ))}
                  {(!businessCategories || businessCategories.filter(cat => !categories?.some(c => c.parent_category_id === cat.id)).length === 0) && (
                    <p className="text-center text-gray-500 py-8">No categories available to import</p>
                  )}
                </div>
              )}
            </div>
            <div className="p-6 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateOrderItemModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setImportDuplicateData(null);
          setImportDuplicateTitle('');
        }}
        onSubmit={handleCreateOrderItem}
        categories={categories || []}
        tags={orderTags}
        taxGroups={taxGroups}
        branchId={branchId}
        initialData={importDuplicateData || undefined}
        title={importDuplicateTitle || undefined}
      />

      {/* Edit Order Item Modal */}
      {selectedItem && (
        <EditOrderItemModal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setSelectedItem(null);
          }}
          onSubmit={handleUpdateItem}
          item={selectedItem}
          categories={categories}
          tags={orderTags}
          taxGroups={taxGroups}
          branchId={branchId}
        />
      )}

      <CreateCategoryModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        onSubmit={handleCreateCategory}
        title="Create Order Category"
        type="order"
      />

      {/* Edit Category Modal */}
      {selectedCategory && (
        <EditCategoryModal
          isOpen={showEditCategoryModal}
          onClose={() => {
            setShowEditCategoryModal(false);
            setSelectedCategory(null);
          }}
          onSubmit={handleUpdateCategory}
          category={selectedCategory}
          type="order"
        />
      )}

      {/* Delete Category Modal */}
      {selectedCategory && (
        <DeleteConfirmationModal
          isOpen={showDeleteCategoryModal}
          onClose={() => {
            setShowDeleteCategoryModal(false);
            setSelectedCategory(null);
          }}
          onConfirm={handleDeleteCategory}
          title="Delete Category"
          message="Are you sure you want to delete this category? This action cannot be undone."
          itemName={selectedCategory.name}
        />
      )}

      {/* Image Lightbox */}
      <ImageLightbox
        images={lightboxImages}
        initialIndex={lightboxIndex}
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
      />
    </div>
  );
}

// ============================================
// Order Item Card Component
// ============================================

interface OrderItemCardProps {
  item: any;
  viewMode: 'grid' | 'list';
  stockStatus: 'in' | 'low' | 'out';
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  onDuplicate: () => void;
  onImageClick?: (_images: string[], _index: number) => void;
}

const OrderItemCard = memo(function OrderItemCard({ item, viewMode, stockStatus, onEdit, onDelete, onToggleStatus, onDuplicate, onImageClick }: OrderItemCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [itemImages, setItemImages] = useState<string[]>([]);

  // Load all item images from entity_media
  useEffect(() => {
    const loadImages = async () => {
      try {
        const { entityMediaService } = await import('@mot/api-client');
        const response = await entityMediaService.getEntityMedia('product', item.id);
        if (response && response.length > 0) {
          const images = response
            .sort((a: any, b: any) => a.sort_order - b.sort_order)
            .map((em: any) => {
              const fileUrl = em.media?.file_url;
              if (!fileUrl) return null;
              return fileUrl.startsWith('http')
                ? fileUrl
                : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;
            })
            .filter(Boolean) as string[];
          setItemImages(images);
        }
      } catch (error) {
        // Silently fail - no images available
      }
    };
    loadImages();
  }, [item.id]);

  if (viewMode === 'list') {
    return (
      <div className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 transition-colors group">
        {/* Avatar/Image - Compact */}
        <div className="shrink-0">
          {itemImages.length > 0 ? (
            <img
              src={itemImages[0]}
              alt={item.name}
              className="w-10 h-10 rounded-lg object-cover cursor-pointer"
              onClick={() => onImageClick?.(itemImages, 0)}
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
              <span className="text-white font-semibold text-sm">{item.name.charAt(0)}</span>
            </div>
          )}
        </div>

        {/* Name & Description */}
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-gray-900 truncate text-sm">{item.name}</h3>
          {item.description && (
            <p className="text-xs text-gray-500 truncate">{item.description}</p>
          )}
        </div>

        {/* Stock */}
        <div className="hidden sm:block text-xs text-gray-500 w-16 text-right shrink-0">
          {item.current_stock || 0} qty
        </div>

        {/* Category */}
        <div className="hidden md:block w-24 shrink-0">
          {item.category && (
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 truncate block text-center">
              {item.category.name}
            </span>
          )}
        </div>

        {/* Stock Status */}
        <div className="hidden lg:block w-20 shrink-0">
          <span
            className={cn(
              'px-2 py-0.5 rounded-full text-xs font-medium',
              stockStatus === 'out' ? 'bg-red-100 text-red-700' :
              stockStatus === 'low' ? 'bg-amber-100 text-amber-700' :
              'bg-green-100 text-green-700'
            )}
          >
            {stockStatus === 'out' ? 'Out' : stockStatus === 'low' ? 'Low' : 'In Stock'}
          </span>
        </div>

        {/* Price */}
        <div className="font-semibold text-gray-900 text-sm w-20 text-right shrink-0">
          ${item.base_price?.toFixed(2) || '0.00'}
        </div>

        {/* Status */}
        <div className="w-16 shrink-0">
          <span
            className={cn(
              'px-2 py-0.5 rounded-full text-xs font-medium',
              item.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
            )}
          >
            {item.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>

        {/* Actions */}
        <div className="relative shrink-0">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {showMenu && (
            <OrderItemMenu
              item={item}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggleStatus={onToggleStatus}
              onDuplicate={onDuplicate}
              onClose={() => setShowMenu(false)}
            />
          )}
        </div>
      </div>
    );
  }

  // Grid view
  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
      {/* Image Carousel */}
      <div className="relative">
        {itemImages.length > 0 ? (
          <ImageCarousel
            images={itemImages}
            alt={item.name}
            aspectRatio="4/3"
            onImageClick={(index) => onImageClick?.(itemImages, index)}
          />
        ) : (
          <div className="relative h-40 bg-gradient-to-br from-primary-500 to-primary-600">
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-white font-bold text-4xl">{item.name.charAt(0)}</span>
            </div>
          </div>
        )}
        <div className="absolute top-2 right-2 z-10">
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 bg-white/90 backdrop-blur-sm text-gray-700 rounded-lg hover:bg-white shadow-sm"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
            {showMenu && (
              <OrderItemMenu
                item={item}
                onEdit={onEdit}
                onDelete={onDelete}
                onToggleStatus={onToggleStatus}
                onDuplicate={onDuplicate}
                onClose={() => setShowMenu(false)}
              />
            )}
          </div>
        </div>
        {/* Stock Status Badge */}
        <div className="absolute bottom-2 left-2 z-10">
          <span
            className={cn(
              'px-2 py-1 rounded-full text-xs font-medium',
              stockStatus === 'out' ? 'bg-red-100 text-red-700' :
              stockStatus === 'low' ? 'bg-amber-100 text-amber-700' :
              'bg-green-100 text-green-700'
            )}
          >
            {stockStatus === 'out' ? 'Out of Stock' :
             stockStatus === 'low' ? 'Low Stock' :
             'In Stock'}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-1 truncate">{item.name}</h3>
        {item.description && (
          <p className="text-sm text-gray-600 line-clamp-2 mb-3">{item.description}</p>
        )}
        <div className="flex items-center justify-between">
          <div>
            <span className="text-lg font-bold text-gray-900">
              ${item.base_price?.toFixed(2) || '0.00'}
            </span>
            <p className="text-xs text-gray-500 mt-1">Stock: {item.current_stock || 0}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {item.category && (
              <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                {item.category.name}
              </span>
            )}
            <span
              className={cn(
                'px-2 py-1 rounded-full text-xs font-medium',
                item.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
              )}
            >
              {item.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
        {item.tags && item.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {item.tags.map((tag: string, index: number) => (
              <span
                key={index}
                className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-600 text-white"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

// ============================================
// Order Item Menu Component
// ============================================

interface OrderItemMenuProps {
  item: any;
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  onDuplicate: () => void;
  onClose: () => void;
}

const OrderItemMenu = memo(function OrderItemMenu({ item, onEdit, onDelete, onToggleStatus, onDuplicate, onClose }: OrderItemMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    // Delay adding listener to prevent immediate close from the same click
    const timer = setTimeout(() => {
      document.addEventListener('click', handleClickOutside);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('click', handleClickOutside);
    };
  }, [onClose]);

  return (
    <div ref={menuRef} className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
      <button
        onClick={(e) => {
          e.stopPropagation();
          onEdit();
          onClose();
        }}
        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
      >
        <Edit2 className="w-4 h-4" />
        Edit Item
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDuplicate();
          onClose();
        }}
        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
      >
        <Copy className="w-4 h-4" />
        Duplicate
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleStatus();
          onClose();
        }}
        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
      >
        {item.is_active ? (
          <>
            <EyeOff className="w-4 h-4" />
            Deactivate
          </>
        ) : (
          <>
            <Eye className="w-4 h-4" />
            Activate
          </>
        )}
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
          onClose();
        }}
        className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
      >
        <Trash2 className="w-4 h-4" />
        Delete
      </button>
    </div>
  );
});

// CategoryCard Component
const CategoryCard = memo(function CategoryCard({ category, onEdit, onDelete }: { category: any; onEdit: () => void; onDelete: () => void }) {
  const [categoryImage, setCategoryImage] = useState<string>('');

  // Load category image from entity_media
  useEffect(() => {
    const loadImage = async () => {
      try {
        const { entityMediaService } = await import('@mot/api-client');
        const response = await entityMediaService.getEntityMedia('order_category', category.id);

        if (response && response.length > 0) {
          const primaryImage = response.find((m: { is_primary?: boolean }) => m.is_primary) || response[0];

          if (primaryImage?.media?.file_url) {
            // Convert relative URL to absolute URL
            const fileUrl = primaryImage.media.file_url;
            const absoluteUrl = fileUrl.startsWith('http')
              ? fileUrl
              : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;
            setCategoryImage(absoluteUrl);
          }
        }
      } catch {
        // Failed to load category image
      }
    };
    loadImage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category.id]);

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow group">
      {/* Category Image */}
      {categoryImage && (
        <div className="relative h-32 bg-gray-100">
          <img src={categoryImage} alt={category.name} className="w-full h-full object-cover" />
        </div>
      )}

      {/* Category Content */}
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h4 className="font-medium text-gray-900">{category.name}</h4>
            {category.description && (
              <p className="text-sm text-gray-600 mt-1">{category.description}</p>
            )}
          </div>
          <div className="flex gap-1">
            <button
              onClick={onEdit}
              className="p-2 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-gray-100 transition-colors"
              title="Edit category"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={onDelete}
              className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-100 transition-colors"
              title="Delete category"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
