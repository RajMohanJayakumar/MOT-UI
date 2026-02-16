/**
 * Order Items (Inventory) Service
 * Handles order items/inventory management for businesses
 */

import { apiClient } from '../core/http-client';

// ============================================
// TYPES
// ============================================

export interface OrderInventoryItem {
  id: number;
  business_id: number;
  branch_id?: number; // For branch-specific items
  parent_item_id?: number; // Reference to parent item when copied from business
  category_id?: number;
  name: string;
  description?: string;
  sku?: string;
  type: 'menu' | 'product' | 'package' | 'combo';

  // Pricing
  base_price: number;
  tax_percentage?: number;
  tax_group_id?: number;
  service_charge?: number;
  discount_price?: number;
  currency_code?: string;

  // Stock Management
  current_stock: number;
  stock_buffer: number;
  low_stock_threshold?: number;
  enable_low_stock_alert?: boolean;

  // Availability
  start_time?: string;
  end_time?: string;
  is_available: boolean;
  is_active: boolean;

  // Queue
  enable_queue?: boolean;

  // Visual
  image_url?: string;
  color?: string;
  images?: string[];

  // Campaign
  is_featured?: boolean;
  discount_percentage?: number;
  campaign_label?: string;

  // Auto-confirm
  auto_confirm?: boolean;

  // Metadata
  created_at: string;
  updated_at: string;

  // Populated fields
  category?: OrderCategory;
  tags?: string[];
}

export interface OrderCategory {
  id: number;
  business_id: number;
  branch_id?: number; // For branch-specific categories
  parent_category_id?: number; // Reference to parent category when copied from business
  name: string;
  description?: string;
  parent_id?: number;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderTag {
  id: number;
  business_id: number;
  branch_id?: number; // For branch-specific tags
  parent_tag_id?: number; // Reference to parent tag when copied from business
  name: string;
  color?: string;
  type: 'order' | 'service' | 'both';
  applies_to?: string; // 'service', 'order', or 'service,order'
  created_at: string;
  updated_at: string;
}

export interface StockSummaryItem {
  id: number;
  name: string;
  sku?: string;
  category_id: number;
  category_name?: string;
  current_stock: number;
  low_stock_threshold: number;
  total_sold: number;
  today_sold: number;
  week_sold: number;
  month_sold: number;
  revenue: number;
  base_price: number;
  stock_status: 'in_stock' | 'low_stock' | 'out_of_stock';
  is_active: boolean;
  track_inventory: boolean;
  image_url?: string;
}

export interface StockSummaryResponse {
  items: StockSummaryItem[];
  total_items: number;
  in_stock_count: number;
  low_stock_count: number;
  out_of_stock_count: number;
  total_value: number;
  total_sold_today: number;
  total_sold_week: number;
  total_sold_month: number;
  total_revenue: number;
}

// ============================================
// ORDER ITEMS API
// ============================================

export const orderItemsApi = {
  /**
   * Get all order items for a business (optionally filtered by branch)
   */
  getOrderItems: async (businessId: number, branchId?: number): Promise<OrderInventoryItem[]> => {
    const params: Record<string, number> = { business_id: businessId };
    if (branchId) params.branch_id = branchId;
    const response: any = await apiClient.get(`/order-items`, { params });

    // HTTP client extracts inner data, so response is directly the array
    if (Array.isArray(response)) {
      return response;
    }

    // Fallback: if response has items property
    if (response?.items && Array.isArray(response.items)) {
      return response.items;
    }

    return [];
  },

  /**
   * Get single order item
   */
  getOrderItem: (itemId: number): Promise<OrderInventoryItem> =>
    apiClient.get<OrderInventoryItem>(`/order-items/${itemId}`),

  /**
   * Create order item (supports branch-specific items with branch_id and parent_item_id)
   */
  createOrderItem: async (data: Partial<OrderInventoryItem> & { tag_ids?: number[]; branch_id?: number; parent_item_id?: number }): Promise<OrderInventoryItem> => {
    const { business_id, ...bodyData } = data;
    const response = await apiClient.post<OrderInventoryItem>(`/order-items`, bodyData, {
      params: { business_id },
    });
    return response;
  },

  /**
   * Update order item
   */
  updateOrderItem: (itemId: number, data: Partial<OrderInventoryItem> & { tag_ids?: number[] }): Promise<OrderInventoryItem> =>
    apiClient.put<OrderInventoryItem>(`/order-items/${itemId}`, data),

  /**
   * Delete order item
   */
  deleteOrderItem: (itemId: number): Promise<void> =>
    apiClient.delete(`/order-items/${itemId}`),

  /**
   * Get low stock items
   */
  getLowStockItems: (_businessId: number): Promise<OrderInventoryItem[]> =>
    apiClient.get<OrderInventoryItem[]>(`/order-inventory/low-stock`).then(res => res || []),

  /**
   * Get out of stock items
   */
  getOutOfStockItems: (_businessId: number): Promise<OrderInventoryItem[]> =>
    apiClient.get<OrderInventoryItem[]>(`/order-inventory/out-of-stock`).then(res => res || []),

  /**
   * Update stock using the dedicated stock endpoint
   * @param itemId - The inventory item ID
   * @param quantity - The quantity to set/add/subtract
   * @param action - The action: 'set', 'add', or 'subtract' (default: 'set')
   */
  updateStock: (itemId: number, quantity: number, action: 'set' | 'add' | 'subtract' = 'set'): Promise<OrderInventoryItem> =>
    apiClient.post<OrderInventoryItem>(`/order-inventory/${itemId}/stock`, { quantity, action }),

  /**
   * Get stock summary with sales data for all items
   */
  getStockSummary: async (branchId?: number): Promise<StockSummaryResponse> => {
    const params: Record<string, number> = {};
    if (branchId) params.branch_id = branchId;
    const response = await apiClient.get<StockSummaryResponse>(`/order-inventory/summary`, { params });
    return response;
  },
};

// ============================================
// ORDER CATEGORIES API
// ============================================

export const orderCategoryApi = {
  /**
   * Get all order categories for a business (optionally filtered by branch)
   */
  getCategories: async (businessId: number, branchId?: number): Promise<OrderCategory[]> => {
    const params: Record<string, number> = { business_id: businessId };
    if (branchId) params.branch_id = branchId;
    const response: any = await apiClient.get(`/order-categories`, { params });

    // HTTP client extracts inner data, so response is directly the array
    if (Array.isArray(response)) {
      return response;
    }

    // Fallback: if response has a categories property
    if (response?.categories && Array.isArray(response.categories)) {
      return response.categories;
    }

    return [];
  },

  /**
   * Create order category (supports branch-specific categories with branch_id and parent_category_id)
   */
  createCategory: (data: Partial<OrderCategory> & { branch_id?: number; parent_category_id?: number }): Promise<OrderCategory> => {
    const { business_id, ...bodyData } = data;
    return apiClient.post<OrderCategory>(`/order-categories`, bodyData, {
      params: { business_id },
    });
  },

  /**
   * Update order category
   */
  updateCategory: (categoryId: number, data: Partial<OrderCategory>): Promise<OrderCategory> =>
    apiClient.put<OrderCategory>(`/order-categories/${categoryId}`, data),

  /**
   * Delete order category
   */
  deleteCategory: (categoryId: number): Promise<void> =>
    apiClient.delete(`/order-categories/${categoryId}`),
};

// ============================================
// ORDER TAGS API
// ============================================

export const orderTagApi = {
  /**
   * Get all order tags for a business (optionally filtered by branch and applies_to)
   */
  getTags: async (businessId: number, branchId?: number, appliesTo?: 'service' | 'order'): Promise<OrderTag[]> => {
    const params: Record<string, string | number> = { business_id: businessId };
    if (branchId) params.branch_id = branchId;
    if (appliesTo) params.applies_to = appliesTo;
    const response: any = await apiClient.get(`/tags`, { params });

    // HTTP client extracts inner data, so response is directly the array
    if (Array.isArray(response)) {
      return response;
    }

    // Fallback: if response has tags property
    if (response?.tags && Array.isArray(response.tags)) {
      return response.tags;
    }

    return [];
  },

  /**
   * Create order tag (supports branch-specific tags with branch_id and parent_tag_id)
   */
  createTag: (data: Partial<OrderTag> & { branch_id?: number; parent_tag_id?: number; applies_to?: string }): Promise<OrderTag> =>
    apiClient.post<OrderTag>(`/tags`, data),

  /**
   * Update order tag
   */
  updateTag: (tagId: number, data: Partial<OrderTag>): Promise<OrderTag> =>
    apiClient.put<OrderTag>(`/tags/${tagId}`, data),

  /**
   * Delete order tag
   */
  deleteTag: (tagId: number): Promise<void> =>
    apiClient.delete(`/tags/${tagId}`),
};

