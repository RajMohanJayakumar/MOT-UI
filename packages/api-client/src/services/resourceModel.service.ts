/**
 * Resource Model API Service
 * Complete API service for the new Resource Model system
 *
 * Flow: Categories → Subcategories (optional) → Services → Bookings
 */

import { apiClient } from '../core/http-client';

const BASE_PATH = '/resource-model';

// ============================================
// TypeScript Interfaces
// ============================================

export interface ServiceCategory {
  id?: number;
  business_id: number;
  name: string;
  category_type: 'product' | 'appointment' | 'reservation' | 'booking';
  description?: string;
  image_url?: string;
  icon?: string;
  sort_order?: number;
  is_active?: boolean;
  requires_slot?: boolean; // Whether this category requires slot booking
  created_at?: string;
  updated_at?: string;
}

export interface OrderCategory {
  id?: number;
  business_id: number;
  name: string;
  category_type: 'product' | 'appointment' | 'reservation' | 'booking';
  icon?: string;
  description?: string;
  sort_order?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Order {
  id?: number;
  business_id: number;
  branch_id: number;
  category_id?: number | null;
  customer_id?: number | null;
  order_number: string;
  order_type: 'dine_in' | 'takeaway' | 'delivery' | 'pickup';
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  table_number?: string;
  total_amount: number;
  tax_amount?: number;
  discount_amount?: number;
  final_amount: number;
  payment_status?: 'pending' | 'paid' | 'partially_paid' | 'refunded';
  payment_method?: string;
  notes?: string;
  special_instructions?: string;
  estimated_time?: number;
  actual_time?: number;
  ordered_at?: string;
  confirmed_at?: string;
  completed_at?: string;
  cancelled_at?: string;
  created_at?: string;
  updated_at?: string;
  items?: OrderItem[];
  tags?: ServiceTag[]; // Tags associated with this order (using ServiceTag type for now)
}

export interface OrderItem {
  id?: number;
  order_id: number;
  product_id?: number | null;
  service_id?: number | null;
  item_name: string;
  item_type: 'product' | 'service';
  quantity: number;
  unit_price: number;
  total_price: number;
  tax_amount?: number;
  discount_amount?: number;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Service {
  id?: number;
  business_id: number;
  category_id: number; // Link to service category (flat structure)
  name: string;
  description?: string;
  base_price: number;
  discounted_price?: number;
  image_urls?: string[];
  is_available?: boolean;
  availability_hours?: Record<string, string[]>;
  estimated_time_minutes?: number;
  has_queue?: boolean;
  max_queue_length?: number;
  sort_order?: number;
  is_draft?: boolean;
  tags?: ServiceTag[]; // Tags associated with this service
  created_at?: string;
  updated_at?: string;
}

export interface ServiceTag {
  id?: number;
  business_id: number;
  name: string;
  tag_type: 'dietary' | 'allergen' | 'custom';
  color?: string;
  icon?: string;
  auto_assign_for_category?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Inventory {
  id?: number;
  service_id: number;
  branch_id: number;
  current_stock: number;
  min_stock_level?: number;
  max_stock_level?: number;
  stock_unit?: string;
  is_low_stock?: boolean;
  is_out_of_stock?: boolean;
  last_restocked_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PromotionRule {
  id?: number;
  business_id: number;
  name: string;
  description?: string;
  rule_type?: 'happy_hour' | 'bulk_discount' | 'time_based' | 'custom';
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  valid_from?: string;
  valid_until?: string;
  time_start?: string;
  time_end?: string;
  category_id?: number;
  service_id?: number;
  min_order_value?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface RMBookingItem {
  service_id: number;
  quantity: number;
  unit_price?: number;
  total_price?: number;
  notes?: string;
  customizations?: string[];
}

export interface RMBooking {
  id?: number;
  slot_id?: number;
  business_id: number;
  branch_id: number;
  customer_id?: number;
  booking_type: 'appointment' | 'reservation' | 'order' | 'preorder';
  booking_date: string;
  booking_time?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  party_size?: number;
  total_amount?: number;
  discount_amount?: number;
  final_amount?: number;
  status?: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  notes?: string;
  items?: RMBookingItem[];
  created_at?: string;
  updated_at?: string;
}

export interface RMWaitlist {
  id?: number;
  slot_id: number;
  business_id: number;
  branch_id: number;
  customer_id?: number;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  party_size?: number;
  position?: number;
  status?: 'waiting' | 'notified' | 'converted' | 'cancelled';
  requested_date: string;
  requested_time?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

// ============================================
// Service Categories API
// ============================================

export const serviceCategoryApi = {
  create: (data: ServiceCategory): Promise<ServiceCategory> =>
    apiClient.post<ServiceCategory>(`${BASE_PATH}/categories`, data),

  getById: (id: number): Promise<ServiceCategory> =>
    apiClient.get<ServiceCategory>(`${BASE_PATH}/categories/${id}`),

  getAll: (): Promise<ServiceCategory[]> =>
    apiClient.get<ServiceCategory[]>(`${BASE_PATH}/categories`).then(res => res || []),

  getByBusiness: (businessId: number): Promise<ServiceCategory[]> =>
    apiClient.get<ServiceCategory[]>(`${BASE_PATH}/categories/business/${businessId}`).then(res => res || []),

  update: (id: number, data: Partial<ServiceCategory>): Promise<ServiceCategory> =>
    apiClient.put<ServiceCategory>(`${BASE_PATH}/categories/${id}`, data),

  delete: (id: number): Promise<void> =>
    apiClient.delete(`${BASE_PATH}/categories/${id}`),
};

// ============================================
// Order Categories API
// ============================================

export const orderCategoryApi = {
  create: (data: OrderCategory): Promise<OrderCategory> =>
    apiClient.post<OrderCategory>('/order-categories', data),

  getById: (id: number): Promise<OrderCategory> =>
    apiClient.get<OrderCategory>(`/order-categories/${id}`),

  getByBusiness: (businessId: number): Promise<OrderCategory[]> =>
    apiClient.get<OrderCategory[]>(`/order-categories/business/${businessId}`).then(res => res || []),

  update: (id: number, data: Partial<OrderCategory>): Promise<OrderCategory> =>
    apiClient.put<OrderCategory>(`/order-categories/${id}`, data),

  delete: (id: number): Promise<void> =>
    apiClient.delete(`/order-categories/${id}`),
};

// ============================================
// Orders API
// ============================================

export const orderApi = {
  create: (data: Order): Promise<Order> =>
    apiClient.post<Order>('/orders', data),

  getById: (id: number): Promise<Order> =>
    apiClient.get<Order>(`/orders/${id}`),

  getByBusiness: (businessId: number): Promise<Order[]> =>
    apiClient.get<Order[]>(`/orders/business/${businessId}`).then(res => res || []),

  getByBranch: (branchId: number): Promise<Order[]> =>
    apiClient.get<Order[]>(`/orders/branch/${branchId}`).then(res => res || []),

  updateStatus: (id: number, status: string): Promise<Order> =>
    apiClient.put<Order>(`/orders/${id}/status`, { status }),

  delete: (id: number): Promise<void> =>
    apiClient.delete(`/orders/${id}`),
};

// ============================================
// Services API
// ============================================

export const serviceApi = {
  create: (data: Service & { tag_ids?: number[] }): Promise<Service> =>
    apiClient.post<Service>(`${BASE_PATH}/services`, data),

  bulkCreate: (services: Service[]): Promise<Service[]> =>
    apiClient.post<Service[]>(`${BASE_PATH}/services/bulk`, { services }).then(res => res || []),

  getById: (id: number): Promise<Service> =>
    apiClient.get<Service>(`${BASE_PATH}/services/${id}`),

  getByCategory: (categoryId: number): Promise<Service[]> =>
    apiClient.get<Service[]>(`${BASE_PATH}/services/category/${categoryId}`).then(res => res || []),

  getBySubcategory: (subcategoryId: number): Promise<Service[]> =>
    apiClient.get<Service[]>(`${BASE_PATH}/services/subcategory/${subcategoryId}`).then(res => res || []),

  getByBusiness: (businessId: number): Promise<Service[]> =>
    apiClient.get<Service[]>(`${BASE_PATH}/services/business/${businessId}`).then(res => res || []),

  update: (id: number, data: Partial<Service>): Promise<Service> =>
    apiClient.put<Service>(`${BASE_PATH}/services/${id}`, data),

  delete: (id: number): Promise<void> =>
    apiClient.delete(`${BASE_PATH}/services/${id}`),
};

// ============================================
// Service Tags API
// ============================================

export const serviceTagApi = {
  // Tag CRUD
  create: (data: ServiceTag): Promise<ServiceTag> =>
    apiClient.post<ServiceTag>(`${BASE_PATH}/tags`, data),

  getById: (id: number): Promise<ServiceTag> =>
    apiClient.get<ServiceTag>(`${BASE_PATH}/tags/${id}`),

  getByBusiness: (businessId: number): Promise<ServiceTag[]> =>
    apiClient.get<ServiceTag[]>(`${BASE_PATH}/tags/business/${businessId}`).then(res => res || []),

  update: (id: number, data: Partial<ServiceTag>): Promise<ServiceTag> =>
    apiClient.put<ServiceTag>(`${BASE_PATH}/tags/${id}`, data),

  delete: (id: number): Promise<void> =>
    apiClient.delete(`${BASE_PATH}/tags/${id}`),

  // Tag-Service Mapping
  addToService: (serviceId: number, tagId: number): Promise<void> =>
    apiClient.post(`${BASE_PATH}/service-tags/add/${serviceId}/${tagId}`),

  removeFromService: (serviceId: number, tagId: number): Promise<void> =>
    apiClient.delete(`${BASE_PATH}/service-tags/remove/${serviceId}/${tagId}`),

  getByService: (serviceId: number): Promise<ServiceTag[]> =>
    apiClient.get<ServiceTag[]>(`${BASE_PATH}/service-tags/service/${serviceId}`).then(res => res || []),
};

// ============================================
// Inventory API
// ============================================

export const inventoryApi = {
  create: (data: Inventory): Promise<Inventory> =>
    apiClient.post<Inventory>(`${BASE_PATH}/inventory`, data),

  getById: (id: number): Promise<Inventory> =>
    apiClient.get<Inventory>(`${BASE_PATH}/inventory/${id}`),

  getByBranch: (branchId: number): Promise<Inventory[]> =>
    apiClient.get<Inventory[]>(`${BASE_PATH}/inventory/branch/${branchId}`).then(res => res || []),

  update: (id: number, data: Partial<Inventory>): Promise<Inventory> =>
    apiClient.put<Inventory>(`${BASE_PATH}/inventory/${id}`, data),

  restock: (id: number, quantity: number): Promise<Inventory> =>
    apiClient.post<Inventory>(`${BASE_PATH}/inventory/${id}/restock`, { quantity }),

  delete: (id: number): Promise<void> =>
    apiClient.delete(`${BASE_PATH}/inventory/${id}`),
};

// ============================================
// Promotion Rules API
// ============================================

export const promotionApi = {
  create: (data: PromotionRule): Promise<PromotionRule> =>
    apiClient.post<PromotionRule>(`${BASE_PATH}/promotions`, data),

  getById: (id: number): Promise<PromotionRule> =>
    apiClient.get<PromotionRule>(`${BASE_PATH}/promotions/${id}`),

  getByBusiness: (businessId: number): Promise<PromotionRule[]> =>
    apiClient.get<PromotionRule[]>(`${BASE_PATH}/promotions/business/${businessId}`).then(res => res || []),

  getActive: (businessId: number): Promise<PromotionRule[]> =>
    apiClient.get<PromotionRule[]>(`${BASE_PATH}/promotions/business/${businessId}/active`).then(res => res || []),

  update: (id: number, data: Partial<PromotionRule>): Promise<PromotionRule> =>
    apiClient.put<PromotionRule>(`${BASE_PATH}/promotions/${id}`, data),

  delete: (id: number): Promise<void> =>
    apiClient.delete(`${BASE_PATH}/promotions/${id}`),
};

// ============================================
// Bookings API
// ============================================

export const bookingApi = {
  create: (data: RMBooking): Promise<RMBooking> =>
    apiClient.post<RMBooking>(`${BASE_PATH}/bookings`, data),

  getById: (id: number): Promise<RMBooking> =>
    apiClient.get<RMBooking>(`${BASE_PATH}/bookings/${id}`),

  getBySlot: (slotId: number): Promise<RMBooking[]> =>
    apiClient.get<RMBooking[]>(`${BASE_PATH}/bookings/slot/${slotId}`).then(res => res || []),

  getByBranch: (branchId: number): Promise<RMBooking[]> =>
    apiClient.get<RMBooking[]>(`${BASE_PATH}/bookings/branch/${branchId}`).then(res => res || []),

  getByBusiness: (businessId: number): Promise<RMBooking[]> =>
    apiClient.get<RMBooking[]>(`${BASE_PATH}/bookings/business/${businessId}`).then(res => res || []),

  getByUser: (userId: number): Promise<RMBooking[]> =>
    apiClient.get<RMBooking[]>(`/users/${userId}/bookings`).then(res => res || []),

  cancel: (id: number): Promise<RMBooking> =>
    apiClient.post<RMBooking>(`${BASE_PATH}/bookings/${id}/cancel`),
};

// ============================================
// Waitlist API
// ============================================

export const waitlistApi = {
  create: (data: RMWaitlist): Promise<RMWaitlist> =>
    apiClient.post<RMWaitlist>(`${BASE_PATH}/waitlist`, data),

  join: (data: RMWaitlist): Promise<RMWaitlist> =>
    apiClient.post<RMWaitlist>(`${BASE_PATH}/waitlist`, data),

  getBySlot: (slotId: number): Promise<RMWaitlist[]> =>
    apiClient.get<RMWaitlist[]>(`${BASE_PATH}/waitlist/slot/${slotId}`).then(res => res || []),

  getByBusiness: (businessId: number): Promise<RMWaitlist[]> =>
    apiClient.get<RMWaitlist[]>(`${BASE_PATH}/waitlist/business/${businessId}`).then(res => res || []),

  convertToBooking: (id: number): Promise<RMBooking> =>
    apiClient.post<RMBooking>(`${BASE_PATH}/waitlist/${id}/convert`),
};

// ============================================
// Export All
// ============================================

export const resourceModelApi = {
  categories: serviceCategoryApi,
  orderCategories: orderCategoryApi,
  orders: orderApi,
  services: serviceApi,
  tags: serviceTagApi,
  inventory: inventoryApi,
  promotions: promotionApi,
  bookings: bookingApi,
  waitlist: waitlistApi,
};

