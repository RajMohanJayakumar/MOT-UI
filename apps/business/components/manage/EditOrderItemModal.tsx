'use client';

import { useState, useEffect } from 'react';
import { X, ChevronDown, ChevronUp, Clock, Package, Bell, ShoppingCart, MapPin } from 'lucide-react';
import { MediaUpload } from '@mot/ui';
import { mediaService, entityMediaService } from '@mot/api-client';
import { toast } from 'sonner';
import { StationPicker, type StationPickerValue } from './StationPicker';

interface TaxComponent {
  name: string;
  rate: number;
  type?: string;
}

interface TaxGroup {
  id: number;
  name: string;
  total_rate: number;
  tax_type: string;
  components?: TaxComponent[];
}

interface OrderItem {
  id: number;
  name: string;
  description?: string;
  base_price?: number;
  discount_price?: number;
  category_id?: number;
  tax_group_id?: number;
  tag_ids?: number[];
  current_stock?: number;
  low_stock_threshold?: number;
  max_stock_level?: number;
  is_active?: boolean;
  item_type?: 'menu' | 'product' | 'custom';
  sku?: string;
  start_time?: string;
  end_time?: string;
  available_from?: string;
  available_until?: string;
  total_capacity?: number;
  track_inventory?: boolean;
  enable_waitlist?: boolean;
  waitlist_limit?: number;
  allow_preorder?: boolean;
  preorder_limit?: number;
  max_per_order?: number;
}

interface Category {
  id?: number;
  name: string;
}

interface Tag {
  id: number;
  name: string;
}

interface EditOrderItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (_itemId: number, _data: unknown) => Promise<void>;
  item: OrderItem | null;
  categories?: Category[];
  tags?: Tag[];
  taxGroups?: TaxGroup[];
  branchId?: number; // If provided, we're in branch context and can add tags
}

export function EditOrderItemModal({
  isOpen,
  onClose,
  onSubmit,
  item,
  categories = [],
  tags = [],
  taxGroups = [],
  branchId,
}: EditOrderItemModalProps) {
  const isBranchContext = !!branchId;
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    discount_price: '',
    category_id: '',
    tax_group_id: '',
    tag_ids: [] as number[],
    current_stock: '',
    min_stock_level: '',
    max_stock_level: '',
    is_active: true,
    // Item Type
    item_type: 'menu' as 'menu' | 'product' | 'custom',
    sku: '',
    // Availability Windows
    start_time: '',
    end_time: '',
    available_from: '',
    available_until: '',
    // Capacity & Inventory
    total_capacity: '',
    track_inventory: true,
    // Waitlist (Core MOT feature)
    enable_waitlist: false,
    waitlist_limit: '',
    // Preorder
    allow_preorder: false,
    preorder_limit: '',
    max_per_order: '',
  });
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [itemImage, setItemImage] = useState<string>('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageUploadProgress, setImageUploadProgress] = useState(0);
  const [stationValue, setStationValue] = useState<StationPickerValue>({
    stationId: undefined,
    assignmentMode: 'unassigned',
  });

  // Populate form with item data when modal opens
  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name || '',
        description: item.description || '',
        price: item.base_price?.toString() || '',
        discount_price: item.discount_price?.toString() || '',
        category_id: item.category_id?.toString() || '',
        tax_group_id: item.tax_group_id?.toString() || '',
        tag_ids: item.tag_ids || [],
        current_stock: item.current_stock?.toString() || '',
        min_stock_level: item.low_stock_threshold?.toString() || '',
        max_stock_level: '',
        is_active: item.is_active ?? true,
        // Item Type
        item_type: item.item_type || 'menu',
        sku: item.sku || '',
        // Availability Windows
        start_time: item.start_time || '',
        end_time: item.end_time || '',
        available_from: item.available_from || '',
        available_until: item.available_until || '',
        // Capacity & Inventory
        total_capacity: item.total_capacity?.toString() || '',
        track_inventory: item.track_inventory ?? true,
        // Waitlist (Core MOT feature)
        enable_waitlist: item.enable_waitlist ?? false,
        waitlist_limit: item.waitlist_limit?.toString() || '',
        // Preorder
        allow_preorder: item.allow_preorder ?? false,
        preorder_limit: item.preorder_limit?.toString() || '',
        max_per_order: item.max_per_order?.toString() || '',
      });

      // Load station assignment
      setStationValue({
        stationId: (item as any).default_station_id || undefined,
        assignmentMode: (item as any).station_assignment_mode || 'unassigned',
      });

      // Load item image from entity_media
      loadItemImage(item.id);
    }
  }, [item]);

  const loadItemImage = async (itemId: number) => {
    try {
      const response = await entityMediaService.getEntityMedia('product', itemId);
      if (response && response.length > 0) {
        // Get the primary image or the first one
        const primaryImage = response.find((m: any) => m.is_primary) || response[0];
        if (primaryImage?.media?.file_url) {
          // Convert relative URL to absolute URL
          const fileUrl = primaryImage.media.file_url;
          const absoluteUrl = fileUrl.startsWith('http')
            ? fileUrl
            : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;
          setItemImage(absoluteUrl);
        }
      }
    } catch (error) {
      console.error('Failed to load item image:', error);
      // Don't show error toast, just continue without image
    }
  };

  const handleImageUpload = async (file: File) => {
    try {
      setIsUploadingImage(true);
      setImageUploadProgress(0);

      const response = await mediaService.uploadFile({
        file,
        is_public: true,
        metadata: { entity_type: 'product', media_type: 'product_image' },
        onProgress: (progress) => setImageUploadProgress(progress),
      });

      // Create entity_media association
      if (item) {
        await entityMediaService.createEntityMedia({
          entity_type: 'product',
          entity_id: item.id,
          media_id: response.id,
          is_primary: true,
          sort_order: 0,
        });
      }

      setItemImage(response.file_url);
      toast.success('Item image uploaded successfully');
    } catch (error) {
      console.error('Failed to upload item image:', error);
      toast.error('Failed to upload item image');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleImageRemove = async () => {
    if (!item) return;
    try {
      // Find and delete the entity_media association
      const response = await entityMediaService.getEntityMedia('product', item.id);
      if (response && response.length > 0) {
        const primaryImage = response.find((m: any) => m.is_primary) || response[0];
        if (primaryImage?.id) {
          await entityMediaService.deleteEntityMedia(primaryImage.id);
        }
      }

      setItemImage('');
      toast.success('Item image removed successfully');
    } catch (error) {
      console.error('Failed to remove item image:', error);
      toast.error('Failed to remove item image');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!item) {
      setError('No item to update');
      return;
    }

    if (!formData.name.trim()) {
      setError('Item name is required');
      return;
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      setError('Valid price is required');
      return;
    }

    setIsSubmitting(true);

    try {
      await onSubmit(item.id, {
        name: formData.name,
        description: formData.description || undefined,
        base_price: parseFloat(formData.price),
        discount_price: formData.discount_price ? parseFloat(formData.discount_price) : undefined,
        type: formData.item_type,
        item_type: formData.item_type,
        sku: formData.sku || undefined,
        category_id: formData.category_id ? parseInt(formData.category_id) : undefined,
        tax_group_id: formData.tax_group_id ? parseInt(formData.tax_group_id) : undefined,
        tag_ids: formData.tag_ids.length > 0 ? formData.tag_ids : undefined,
        current_stock: formData.current_stock ? parseInt(formData.current_stock) : 0,
        stock_buffer: 0,
        low_stock_threshold: formData.min_stock_level ? parseInt(formData.min_stock_level) : undefined,
        is_available: formData.is_active,
        is_active: formData.is_active,
        // Availability Windows
        start_time: formData.start_time || undefined,
        end_time: formData.end_time || undefined,
        available_from: formData.available_from || undefined,
        available_until: formData.available_until || undefined,
        // Capacity & Inventory
        total_capacity: formData.total_capacity ? parseInt(formData.total_capacity) : undefined,
        track_inventory: formData.track_inventory,
        // Waitlist (Core MOT feature)
        enable_waitlist: formData.enable_waitlist,
        waitlist_limit: formData.waitlist_limit ? parseInt(formData.waitlist_limit) : undefined,
        // Preorder
        allow_preorder: formData.allow_preorder,
        preorder_limit: formData.preorder_limit ? parseInt(formData.preorder_limit) : undefined,
        max_per_order: formData.max_per_order ? parseInt(formData.max_per_order) : undefined,
        // Station assignment
        station_id: stationValue.stationId,
        station_assignment_mode: stationValue.assignmentMode,
      });

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to update order item');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTagToggle = (tagId: number) => {
    setFormData(prev => ({
      ...prev,
      tag_ids: prev.tag_ids.includes(tagId)
        ? prev.tag_ids.filter(id => id !== tagId)
        : [...prev.tag_ids, tagId],
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Edit Order Item</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
              Item Name *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="e.g., Burger, Pizza, Coffee"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Describe your item..."
            />
          </div>

          {/* Item Image */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Item Image
            </label>
            <MediaUpload
              value={itemImage}
              onChange={handleImageUpload}
              onRemove={handleImageRemove}
              isUploading={isUploadingImage}
              progress={imageUploadProgress}
              fallbackText={formData.name || 'Item'}
              shape="square"
              compact
            />
          </div>

          {/* Item Type and SKU */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="item_type" className="block text-sm font-medium text-gray-700 mb-1">
                Item Type
              </label>
              <select
                id="item_type"
                name="item_type"
                value={formData.item_type}
                onChange={(e) => setFormData({ ...formData, item_type: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="menu">Menu Item</option>
                <option value="product">Product</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div>
              <label htmlFor="sku" className="block text-sm font-medium text-gray-700 mb-1">
                SKU
              </label>
              <input
                type="text"
                id="sku"
                name="sku"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="SKU-001"
              />
            </div>
          </div>

          {/* Price */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                Price *
              </label>
              <input
                type="number"
                id="price"
                name="price"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <label htmlFor="discount_price" className="block text-sm font-medium text-gray-700 mb-1">
                Discount Price
              </label>
              <input
                type="number"
                id="discount_price"
                name="discount_price"
                value={formData.discount_price}
                onChange={(e) => setFormData({ ...formData, discount_price: e.target.value })}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="Sale price"
              />
            </div>
          </div>

          {/* Stock Management */}
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-4">
            <div className="flex items-center gap-2 text-gray-700">
              <Package className="w-5 h-5" />
              <span className="font-medium">Stock Management</span>
            </div>
            <label className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg cursor-pointer hover:border-primary-300">
              <input
                type="checkbox"
                id="track_inventory"
                checked={formData.track_inventory}
                onChange={(e) => setFormData({ ...formData, track_inventory: e.target.checked })}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-900">Track Inventory</span>
                <p className="text-xs text-gray-500">Enable stock tracking for this item</p>
              </div>
            </label>
            {formData.track_inventory && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="current_stock" className="block text-sm font-medium text-gray-700 mb-1">
                    Current Stock
                  </label>
                  <input
                    type="number"
                    id="current_stock"
                    name="current_stock"
                    value={formData.current_stock}
                    onChange={(e) => setFormData({ ...formData, current_stock: e.target.value })}
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label htmlFor="min_stock_level" className="block text-sm font-medium text-gray-700 mb-1">
                    Low Stock Alert
                  </label>
                  <input
                    type="number"
                    id="min_stock_level"
                    name="min_stock_level"
                    value={formData.min_stock_level}
                    onChange={(e) => setFormData({ ...formData, min_stock_level: e.target.value })}
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="10"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Waitlist - Core MOT Feature */}
          <div className="p-4 bg-primary-50 border border-primary-200 rounded-lg space-y-4">
            <div className="flex items-center gap-2 text-primary-700">
              <Bell className="w-5 h-5" />
              <span className="font-medium">Waitlist Management</span>
            </div>
            <label className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg cursor-pointer hover:border-primary-300">
              <input
                type="checkbox"
                id="enable_waitlist"
                checked={formData.enable_waitlist}
                onChange={(e) => setFormData({ ...formData, enable_waitlist: e.target.checked })}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-900">Enable Waitlist</span>
                <p className="text-xs text-gray-500">Allow waitlist when out of stock</p>
              </div>
            </label>
            {formData.enable_waitlist && (
              <div>
                <label htmlFor="waitlist_limit" className="block text-sm font-medium text-gray-700 mb-1">
                  Waitlist Limit
                </label>
                <input
                  type="number"
                  id="waitlist_limit"
                  value={formData.waitlist_limit}
                  onChange={(e) => setFormData({ ...formData, waitlist_limit: e.target.value })}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Unlimited"
                />
              </div>
            )}
          </div>

          {/* Category */}
          {categories.length > 0 && (
            <div>
              <label htmlFor="category_id" className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                id="category_id"
                name="category_id"
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">No category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Tax Rate */}
          {taxGroups.length > 0 && (
            <div>
              <label htmlFor="tax_group_id" className="block text-sm font-medium text-gray-700 mb-1">
                Tax Rate
              </label>
              <select
                id="tax_group_id"
                name="tax_group_id"
                value={formData.tax_group_id}
                onChange={(e) => setFormData({ ...formData, tax_group_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">No tax</option>
                {taxGroups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.total_rate}% - {group.tax_type})
                  </option>
                ))}
              </select>
              {/* Tax Details Preview */}
              {formData.tax_group_id && (() => {
                const selectedTax = taxGroups.find(g => g.id.toString() === formData.tax_group_id);
                if (!selectedTax) return null;
                return (
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">{selectedTax.name}</span>
                      <span className="text-sm text-gray-500 capitalize">{selectedTax.tax_type}</span>
                    </div>
                    {selectedTax.components && selectedTax.components.length > 0 ? (
                      <div className="space-y-1">
                        {selectedTax.components.map((comp, idx) => (
                          <div key={idx} className="flex justify-between text-xs text-gray-600">
                            <span>{comp.name}</span>
                            <span>{comp.rate}%</span>
                          </div>
                        ))}
                        <div className="border-t border-gray-200 pt-1 mt-1 flex justify-between text-xs font-medium text-gray-700">
                          <span>Total</span>
                          <span>{selectedTax.total_rate}%</span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-gray-600">Total: {selectedTax.total_rate}%</div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Tags - Only shown in branch context */}
          {isBranchContext && tags.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleTagToggle(tag.id)}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      formData.tag_ids.includes(tag.id)
                        ? 'bg-primary-100 text-primary-700 border-2 border-primary-500'
                        : 'bg-gray-100 text-gray-700 border-2 border-transparent hover:bg-gray-200'
                    }`}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Station Assignment - Only in branch context */}
          {isBranchContext && branchId && (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-3">
              <div className="flex items-center gap-2 text-gray-700">
                <MapPin className="w-5 h-5" />
                <span className="font-medium">Station Assignment</span>
              </div>
              <p className="text-xs text-gray-500">
                Assign a default station for this item or let the system auto-assign when ordered.
              </p>
              <StationPicker
                value={stationValue}
                onChange={setStationValue}
                branchId={branchId}
              />
            </div>
          )}

          {/* Advanced Settings Toggle */}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-2 w-full px-4 py-3 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
          >
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            Advanced Settings
          </button>

          {showAdvanced && (
            <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              {/* Availability Windows */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700">Daily Availability Window</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="start_time" className="block text-xs text-gray-600 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      id="start_time"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="end_time" className="block text-xs text-gray-600 mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      id="end_time"
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                </div>
              </div>

              {/* Date Range Availability */}
              <div>
                <span className="text-sm font-medium text-gray-700 mb-2 block">Date Range Availability</span>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="available_from" className="block text-xs text-gray-600 mb-1">
                      Available From
                    </label>
                    <input
                      type="datetime-local"
                      id="available_from"
                      value={formData.available_from}
                      onChange={(e) => setFormData({ ...formData, available_from: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="available_until" className="block text-xs text-gray-600 mb-1">
                      Available Until
                    </label>
                    <input
                      type="datetime-local"
                      id="available_until"
                      value={formData.available_until}
                      onChange={(e) => setFormData({ ...formData, available_until: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                </div>
              </div>

              {/* Preorder Settings */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <ShoppingCart className="w-4 h-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700">Preorder Settings</span>
                </div>
                <label className="flex items-center gap-2 mb-3">
                  <input
                    type="checkbox"
                    id="allow_preorder"
                    checked={formData.allow_preorder}
                    onChange={(e) => setFormData({ ...formData, allow_preorder: e.target.checked })}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">Allow preorders for this item</span>
                </label>
                {formData.allow_preorder && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="preorder_limit" className="block text-xs text-gray-600 mb-1">
                        Preorder Limit
                      </label>
                      <input
                        type="number"
                        id="preorder_limit"
                        value={formData.preorder_limit}
                        onChange={(e) => setFormData({ ...formData, preorder_limit: e.target.value })}
                        min="1"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        placeholder="Unlimited"
                      />
                    </div>
                    <div>
                      <label htmlFor="max_per_order" className="block text-xs text-gray-600 mb-1">
                        Max Per Order
                      </label>
                      <input
                        type="number"
                        id="max_per_order"
                        value={formData.max_per_order}
                        onChange={(e) => setFormData({ ...formData, max_per_order: e.target.value })}
                        min="1"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        placeholder="No limit"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Active Status */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
            />
            <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
              Active (visible to customers)
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Updating...' : 'Update Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

