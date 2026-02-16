/**
 * Business Orders Hooks
 * Hooks for managing business orders (view, update status, filter)
 */

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@mot/api-client';

// ============================================
// Types
// ============================================

export interface BusinessOrder {
  id: number;
  order_number: string;
  business_id: number;
  branch_id?: number;
  user_id: number;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  total_amount: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  payment_status: string;
  payment_method: string;
  order_type: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  created_by?: number;
  created_by_role?: string;
  placed_by: 'customer' | 'staff';
  // PIN to Complete fields
  completion_pin?: string;
  completion_qr_code?: string;
  pin_verified_at?: string;
  pin_verified_by?: number;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  notes?: string;
}

export interface OrderStats {
  total_orders: number;
  pending_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  total_revenue: number;
  average_order_value: number;
}

export interface CreateOrderItemRequest {
  item_id: number;
  item_name: string;
  quantity: number;
  unit_price: number;
  special_instructions?: string;
}

export interface CreateOrderRequest {
  business_id: number;
  branch_id?: number;
  order_type: 'dine_in' | 'takeaway' | 'delivery' | 'pickup';
  scheduled_at?: string;
  notes?: string;
  items: CreateOrderItemRequest[];
  tax_amount?: number;
  discount_amount?: number;
  // Customer info for staff-created orders (on behalf of customer)
  customer_user_id?: number; // Existing customer's user ID
  customer_name?: string;    // For guest customers
  customer_phone?: string;   // For guest customers
  customer_email?: string;   // For guest customers
  // Station assignment
  station_id?: number;
  station_assignment_mode?: 'unassigned' | 'user_chosen' | 'auto_assigned';
}

// ============================================
// API Functions
// ============================================

const businessOrdersApi = {
  getOrders: async (
    businessId: number,
    params?: {
      status?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<BusinessOrder[]> => {
    const response = await apiClient.get<BusinessOrder[]>(`/biz/${businessId}/orders`, {
      params,
    });
    return response || [];
  },

  getOrderById: async (orderId: number): Promise<BusinessOrder> => {
    const response = await apiClient.get<BusinessOrder>(`/orders/${orderId}`);
    return response;
  },

  updateOrderStatus: async (orderId: number, status: string): Promise<BusinessOrder> => {
    const response = await apiClient.patch<BusinessOrder>(`/orders/${orderId}/status`, {
      status,
    });
    return response;
  },

  getOrderStats: async (businessId: number): Promise<OrderStats> => {
    const response = await apiClient.get<OrderStats>(`/biz/${businessId}/orders/stats`);
    return response || {
      total_orders: 0,
      pending_orders: 0,
      completed_orders: 0,
      cancelled_orders: 0,
      total_revenue: 0,
      average_order_value: 0,
    };
  },

  createOrder: async (data: CreateOrderRequest): Promise<BusinessOrder> => {
    const response = await apiClient.post<BusinessOrder>('/orders', data);
    return response;
  },
};

// ============================================
// Hooks
// ============================================

/**
 * Get all orders for a business
 */
export function useBusinessOrders(
  businessId?: number,
  params?: {
    status?: string;
    limit?: number;
    offset?: number;
  }
) {
  return useQuery({
    queryKey: ['business', 'orders', businessId, params],
    queryFn: () => businessOrdersApi.getOrders(businessId!, params),
    enabled: !!businessId,
  });
}

/**
 * Get orders by status
 */
export function useOrdersByStatus(businessId?: number, status?: string) {
  return useQuery({
    queryKey: ['business', 'orders', businessId, 'status', status],
    queryFn: () => businessOrdersApi.getOrders(businessId!, { status }),
    enabled: !!businessId && !!status,
  });
}

/**
 * Get single order by ID
 */
export function useBusinessOrder(orderId?: number) {
  return useQuery({
    queryKey: ['business', 'order', orderId],
    queryFn: () => businessOrdersApi.getOrderById(orderId!),
    enabled: !!orderId,
  });
}

/**
 * Get order statistics
 */
export function useOrderStats(businessId?: number) {
  return useQuery({
    queryKey: ['business', 'orders', 'stats', businessId],
    queryFn: () => businessOrdersApi.getOrderStats(businessId!),
    enabled: !!businessId,
  });
}

/**
 * Update order status
 */
export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: number; status: string }) =>
      businessOrdersApi.updateOrderStatus(orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['business', 'dashboard'] });
    },
  });
}

/**
 * Create a new order (staff can create on behalf of customer)
 */
export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateOrderRequest) => businessOrdersApi.createOrder(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['business', 'dashboard'] });
    },
  });
}
