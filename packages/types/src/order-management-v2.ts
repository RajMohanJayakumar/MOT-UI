/**
 * Order Management Flow - TypeScript Models
 * Refactored system supporting menu items and products
 * with inventory management, pricing, and recurrence patterns
 */

import { RecurrenceRule, Tag, TagType, VisibilityStatus, RecurrenceEntityType } from './service-management-v2';

// ============================================
// ENUMS
// ============================================

export type OrderCategoryType = 'menu' | 'product';
export type OrderInventoryType = 'menu' | 'product';
export type RestockType = 'automatic' | 'manual' | 'bulk_update';
export type InventoryQueueSessionStatus = 'active' | 'paused' | 'closed';
export type InventoryWaitlistStatus = 'waiting' | 'notified' | 'confirmed' | 'expired' | 'cancelled';

// ============================================
// ORDER CATEGORY
// ============================================

export interface OrderCategory {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  parent_id?: number; // For nested subcategories
  category_type: OrderCategoryType;
  image_url?: string;
  icon?: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  
  // Computed/populated fields
  children?: OrderCategory[]; // Nested subcategories
  parent?: OrderCategory; // Parent category
  inventory_count?: number; // Number of inventory items in this category
}

export interface CreateOrderCategoryRequest {
  business_id: number;
  branch_id?: number; // For creating branch-specific categories
  parent_category_id?: number; // When importing from business template
  name: string;
  description?: string;
  parent_id?: number;
  category_type: OrderCategoryType;
  image_url?: string;
  icon?: string;
  sort_order?: number;
}

export interface UpdateOrderCategoryRequest {
  name?: string;
  description?: string;
  parent_id?: number;
  category_type?: OrderCategoryType;
  image_url?: string;
  icon?: string;
  sort_order?: number;
  is_active?: boolean;
}

// ============================================
// ORDER INVENTORY
// ============================================

export interface OrderInventory {
  id: number;
  business_id: number;
  category_id: number;
  name: string;
  description?: string;
  type: OrderInventoryType;
  sku?: string;
  start_time?: string; // ISO 8601 datetime
  end_time?: string; // ISO 8601 datetime
  total_capacity?: number; // Total stock
  current_stock: number; // Available stock
  stock_buffer: number; // Safety stock
  recurring_rule_id?: number;
  enable_queue: boolean;
  enable_waitlist: boolean;
  waitlist_limit?: number;
  available_from?: string; // ISO 8601 datetime (preorder window start)
  available_until?: string; // ISO 8601 datetime (preorder window end)
  base_price: number;
  discount_price?: number;
  min_order_quantity: number;
  max_order_quantity?: number;
  visibility_status: VisibilityStatus;
  is_active: boolean;
  image_url?: string;
  preparation_time_minutes?: number;
  created_at: string;
  updated_at: string;
  version_token?: string;
  
  // Populated fields
  category?: OrderCategory;
  recurring_rule?: RecurrenceRule;
  tags?: Tag[];
  current_queue_length?: number;
  current_waitlist_length?: number;
  stock_status?: 'in_stock' | 'low_stock' | 'out_of_stock';
  effective_price?: number; // Calculated from base_price and discount_price
}

export interface CreateOrderInventoryRequest {
  business_id: number;
  branch_id?: number; // For creating branch-specific items
  parent_item_id?: number; // When importing from business template
  category_id: number;
  name: string;
  description?: string;
  type: OrderInventoryType;
  sku?: string;
  start_time?: string;
  end_time?: string;
  total_capacity?: number;
  current_stock?: number;
  stock_buffer?: number;
  enable_queue?: boolean;
  enable_waitlist?: boolean;
  waitlist_limit?: number;
  available_from?: string;
  available_until?: string;
  base_price: number;
  discount_price?: number;
  min_order_quantity?: number;
  max_order_quantity?: number;
  image_url?: string;
  preparation_time_minutes?: number;
  recurring_pattern?: {
    pattern: string;
    until_date?: string;
  };
  tag_ids?: number[];
}

export interface UpdateOrderInventoryRequest {
  name?: string;
  description?: string;
  category_id?: number;
  type?: OrderInventoryType;
  sku?: string;
  start_time?: string;
  end_time?: string;
  total_capacity?: number;
  current_stock?: number;
  stock_buffer?: number;
  enable_queue?: boolean;
  enable_waitlist?: boolean;
  waitlist_limit?: number;
  available_from?: string;
  available_until?: string;
  base_price?: number;
  discount_price?: number;
  min_order_quantity?: number;
  max_order_quantity?: number;
  visibility_status?: VisibilityStatus;
  is_active?: boolean;
  image_url?: string;
  preparation_time_minutes?: number;
  version_token?: string; // For optimistic locking
}

export interface BulkUpdateOrderInventoryRequest {
  inventory_ids: number[];
  updates: Partial<UpdateOrderInventoryRequest>;
  validate_only?: boolean;
}

export interface BulkRestockRequest {
  inventory_ids: number[];
  restock_quantity: number; // Can be negative for adjustments
  notes?: string;
}

// ============================================
// INVENTORY RESTOCK LOG
// ============================================

export interface InventoryRestockLog {
  id: number;
  inventory_id: number;
  previous_stock: number;
  added_stock: number; // Can be negative
  new_stock: number;
  restock_type: RestockType;
  recurring_rule_id?: number;
  restocked_by?: number;
  notes?: string;
  created_at: string;
  
  // Populated fields
  inventory?: OrderInventory;
  restocked_by_user?: {
    id: number;
    name: string;
    email: string;
  };
}

// ============================================
// INVENTORY QUEUE SESSION
// ============================================

export interface InventoryQueueSession {
  id: number;
  business_id: number;
  inventory_id?: number;
  session_name: string;
  session_date: string; // ISO 8601 date
  start_time: string; // HH:mm:ss
  end_time: string; // HH:mm:ss
  max_queue_length?: number;
  current_queue_length: number;
  estimated_wait_time_minutes: number;
  status: InventoryQueueSessionStatus;
  created_at: string;
  updated_at: string;
  
  // Populated fields
  inventory?: OrderInventory;
}

export interface CreateInventoryQueueSessionRequest {
  business_id: number;
  inventory_id?: number;
  session_name: string;
  session_date: string;
  start_time: string;
  end_time: string;
  max_queue_length?: number;
}

export interface UpdateInventoryQueueSessionRequest {
  session_name?: string;
  session_date?: string;
  start_time?: string;
  end_time?: string;
  max_queue_length?: number;
  status?: InventoryQueueSessionStatus;
}

// ============================================
// INVENTORY WAITLIST SESSION
// ============================================

export interface InventoryWaitlistSession {
  id: number;
  business_id: number;
  inventory_id: number;
  customer_id?: number;
  temp_user_ref?: string;
  session_date: string; // ISO 8601 date
  position: number;
  quantity_requested: number;
  status: InventoryWaitlistStatus;
  notified_at?: string;
  expires_at?: string;
  customer_phone?: string;
  customer_email?: string;
  customer_name?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  
  // Populated fields
  inventory?: OrderInventory;
}

export interface CreateInventoryWaitlistSessionRequest {
  business_id: number;
  inventory_id: number;
  customer_id?: number;
  temp_user_ref?: string;
  session_date: string;
  quantity_requested?: number;
  customer_phone?: string;
  customer_email?: string;
  customer_name?: string;
  notes?: string;
}

export interface UpdateInventoryWaitlistSessionRequest {
  status?: InventoryWaitlistStatus;
  position?: number;
  quantity_requested?: number;
  notified_at?: string;
  expires_at?: string;
  notes?: string;
}

// ============================================
// PRICING & DISCOUNT HELPERS
// ============================================

export interface PricingInfo {
  base_price: number;
  discount_price?: number;
  effective_price: number;
  discount_percentage?: number;
  has_discount: boolean;
}

export function calculatePricing(item: OrderInventory): PricingInfo {
  const has_discount = !!item.discount_price && item.discount_price < item.base_price;
  const effective_price = has_discount ? item.discount_price! : item.base_price;
  const discount_percentage = has_discount 
    ? Math.round(((item.base_price - item.discount_price!) / item.base_price) * 100)
    : undefined;
  
  return {
    base_price: item.base_price,
    discount_price: item.discount_price,
    effective_price,
    discount_percentage,
    has_discount,
  };
}

// ============================================
// STOCK STATUS HELPERS
// ============================================

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export function getStockStatus(item: OrderInventory): StockStatus {
  if (item.current_stock === 0) {
    return 'out_of_stock';
  }
  if (item.current_stock <= item.stock_buffer) {
    return 'low_stock';
  }
  return 'in_stock';
}

export function canOrder(item: OrderInventory, quantity: number): boolean {
  if (!item.is_active || item.visibility_status !== 'published') {
    return false;
  }
  if (item.current_stock < quantity) {
    return false;
  }
  if (item.min_order_quantity && quantity < item.min_order_quantity) {
    return false;
  }
  if (item.max_order_quantity && quantity > item.max_order_quantity) {
    return false;
  }
  return true;
}

