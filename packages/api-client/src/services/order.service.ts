/**
 * Enhanced Order Service for MOT Phase 4
 * Handles all order-related API calls
 *
 * This service is platform-agnostic and works with both:
 * - Web: using apiClient (httpOnly cookies)
 * - Native: using nativeApiClient (Bearer tokens)
 */

import { getHttpClient } from '../core';
import { PaginatedResponse } from './business.service';

// ============================================
// Types
// ============================================

export type StationAssignmentMode = 'unassigned' | 'user_chosen' | 'auto_assigned';

export interface Order {
  id: number;
  customer_id?: number;
  user_id?: number;
  business_id: number;
  branch_id?: number;
  order_number: string;
  order_type: 'dine_in' | 'takeaway' | 'delivery' | 'pickup';
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  subtotal?: number;
  total_amount: number;
  tax_group_id?: number;
  tax_amount: number;
  tax_breakdown?: TaxBreakdownItem[];
  discount_amount: number;
  final_amount?: number;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_method?: string;
  special_instructions?: string;
  notes?: string;
  estimated_time?: number;
  table_number?: string;
  delivery_address?: string;
  // Customer info (for staff-created orders)
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  // Station assignment
  station_id?: number;
  station_label?: string;
  station_assignment_mode: StationAssignmentMode;
  station_assigned_at?: string;
  // PIN to Complete fields (for staff-created orders)
  completion_pin?: string;
  completion_qr_code?: string;
  pin_verified_at?: string;
  pin_verified_by?: number;
  // Tracking fields
  created_by?: number;
  created_by_role?: string;
  scheduled_at?: string;
  created_at: string;
  updated_at: string;
  // Related data
  items?: OrderItem[];
  business_name?: string;
  business_phone?: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  modifiers?: OrderItemModifier[];
  special_instructions?: string;
}

export interface OrderItemModifier {
  id: number;
  modifier_id: number;
  modifier_name: string;
  option_id: number;
  option_name: string;
  price: number;
}

// TAC (Tax and Charges) breakdown item
export interface TaxBreakdownItem {
  name: string;
  rate: number;
  amount: number;
}

export interface CreateOrderRequest {
  business_id: number;
  branch_id?: number;
  order_type: 'dine_in' | 'takeaway' | 'delivery' | 'pickup';
  items: CreateOrderItem[];
  tax_group_id?: number;
  tax_amount?: number;
  discount_amount?: number;
  notes?: string;
  special_instructions?: string;
  table_number?: string;
  delivery_address?: string;
  payment_method?: string;
  // Station assignment
  station_id?: number;
  station_assignment_mode?: StationAssignmentMode;
  // Customer info (optional - for tracking/notifications)
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
}

export interface CreateOrderItem {
  item_id: number;
  item_name: string;
  quantity: number;
  unit_price: number;
  modifiers?: {
    modifier_id: number;
    option_id: number;
  }[];
  special_instructions?: string;
}

export interface UpdateOrderStatusRequest {
  status: Order['status'];
  estimated_time?: number;
}

export interface VerifyCompletionPinRequest {
  pin: string;
}

export interface VerifyCompletionQRRequest {
  qr_code: string;
}

export interface CompletionVerificationResponse {
  verified: boolean;
  order_id: number;
  order_number: string;
  status: string;
  verified_at?: string;
  verified_by?: number;
  customer_name?: string;
  customer_phone?: string;
}

export interface OrderListParams {
  page?: number;
  page_size?: number;
  status?: Order['status'];
  order_type?: Order['order_type'];
  business_id?: number;
  branch_id?: number;
  customer_id?: number;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at' | 'total_amount' | 'status';
  sort_order?: 'asc' | 'desc';
}

export interface OrderStats {
  total_orders: number;
  pending_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  total_revenue: number;
  average_order_value: number;
}


// ============================================
// Service
// ============================================

export const enhancedOrderService = {
  // ============================================
  // Order CRUD
  // ============================================

  /**
   * Create new order
   */
  async createOrder(data: CreateOrderRequest): Promise<Order> {
    return getHttpClient().post<Order>('/orders', data);
  },

  /**
   * Get order by ID
   */
  async getOrderById(orderId: number): Promise<Order> {
    return getHttpClient().get<Order>(`/orders/${orderId}`);
  },

  /**
   * Get order items
   */
  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return getHttpClient().get<OrderItem[]>(`/orders/${orderId}/items`);
  },

  /**
   * Update order status
   */
  async updateOrderStatus(orderId: number, data: UpdateOrderStatusRequest): Promise<Order> {
    return getHttpClient().patch<Order>(`/orders/${orderId}/status`, data);
  },

  /**
   * Cancel order
   */
  async cancelOrder(orderId: number, reason?: string): Promise<Order> {
    return getHttpClient().post<Order>(`/orders/${orderId}/cancel`, {
      reason,
    });
  },

  // ============================================
  // Order Lists
  // ============================================

  /**
   * Get orders (with filters)
   */
  async getOrders(params?: OrderListParams): Promise<PaginatedResponse<Order>> {
    return getHttpClient().get<PaginatedResponse<Order>>('/orders', {
      params,
    });
  },

  /**
   * Get my orders (for customer)
   */
  async getMyOrders(params?: Omit<OrderListParams, 'customer_id'>): Promise<PaginatedResponse<Order>> {
    // Use the correct backend endpoint: /customer/orders
    return getHttpClient().get<PaginatedResponse<Order>>('/customer/orders', {
      params,
    });
  },

  /**
   * Get business orders
   */
  async getBusinessOrders(
    businessId: number,
    branchId?: number,
    params?: Omit<OrderListParams, 'business_id' | 'branch_id'>
  ): Promise<PaginatedResponse<Order>> {
    // Backend uses /biz/:business_id/orders with branch_id as query param
    const url = `/biz/${businessId}/orders`;

    return getHttpClient().get<PaginatedResponse<Order>>(url, {
      params: { ...params, ...(branchId && { branch_id: branchId }) },
    });
  },

  /**
   * Get active orders (pending, confirmed, preparing)
   */
  async getActiveOrders(businessId: number, branchId?: number): Promise<Order[]> {
    // Backend uses /biz/:business_id/orders with status filter
    const url = `/biz/${businessId}/orders`;

    return getHttpClient().get<Order[]>(url, {
      params: { status: 'pending,confirmed,preparing', ...(branchId && { branch_id: branchId }) },
    });
  },

  // ============================================
  // Order Statistics
  // ============================================

  /**
   * Get order statistics
   */
  async getOrderStats(
    businessId: number,
    branchId?: number,
    fromDate?: string,
    toDate?: string
  ): Promise<OrderStats> {
    // Backend uses /biz/:business_id/orders/stats with branch_id as query param
    const url = `/biz/${businessId}/orders/stats`;

    return getHttpClient().get<OrderStats>(url, {
      params: { from_date: fromDate, to_date: toDate, ...(branchId && { branch_id: branchId }) },
    });
  },

  /**
   * Get order history for customer
   */
  async getOrderHistory(
    page: number = 1,
    pageSize: number = 20
  ): Promise<PaginatedResponse<Order>> {
    return this.getMyOrders({
      page,
      page_size: pageSize,
      sort_by: 'created_at',
      sort_order: 'desc',
    });
  },

  // ============================================
  // Payment
  // ============================================

  /**
   * Process payment for order
   */
  async processPayment(
    orderId: number,
    paymentMethod: string,
    paymentDetails?: any
  ): Promise<{ success: boolean; transaction_id?: string }> {
    return getHttpClient().post(`/orders/${orderId}/payment`, {
      payment_method: paymentMethod,
      payment_details: paymentDetails,
    });
  },

  /**
   * Refund order
   */
  async refundOrder(orderId: number, reason?: string): Promise<Order> {
    return getHttpClient().post<Order>(`/orders/${orderId}/refund`, {
      reason,
    });
  },

  // ============================================
  // Order Tracking
  // ============================================

  /**
   * Track order by order number
   */
  async trackOrder(orderNumber: string): Promise<Order> {
    return getHttpClient().get<Order>(`/orders/track/${orderNumber}`);
  },

  /**
   * Get estimated time for order
   */
  async getEstimatedTime(orderId: number): Promise<{ estimated_time: number }> {
    return getHttpClient().get(`/orders/${orderId}/estimated-time`);
  },

  // ============================================
  // PIN to Complete Verification
  // ============================================

  /**
   * Verify completion PIN for an order
   */
  async verifyCompletionPin(
    orderId: number,
    pin: string
  ): Promise<CompletionVerificationResponse> {
    return getHttpClient().post<CompletionVerificationResponse>(
      `/orders/${orderId}/verify-pin`,
      { pin }
    );
  },

  /**
   * Verify completion QR code for an order
   */
  async verifyCompletionQR(qrCode: string): Promise<CompletionVerificationResponse> {
    return getHttpClient().post<CompletionVerificationResponse>(
      '/orders/verify-qr',
      { qr_code: qrCode }
    );
  },
};

// Export as both named and default export for compatibility
export const orderService = enhancedOrderService;
export default enhancedOrderService;
