'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { enhancedOrderService, type CreateOrderRequest, type Order } from '@mot/api-client';

/**
 * Hook for getting customer orders
 */
export function useOrders(options?: { page?: number; pageSize?: number; status?: string }) {
  const { page = 1, pageSize = 10, status } = options || {};

  return useQuery({
    queryKey: ['customer', 'orders', page, pageSize, status],
    queryFn: async () => {
      const params: any = { page, page_size: pageSize };
      if (status) {
        params.status = status;
      }
      const response = await enhancedOrderService.getMyOrders(params);
      return response;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook for getting a single order by ID
 */
export function useOrder(orderId: number, enabled: boolean = true) {
  return useQuery({
    queryKey: ['customer', 'order', orderId],
    queryFn: async () => {
      const response = await enhancedOrderService.getOrderById(orderId);
      return response;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5, // 5 minutes
    enabled: enabled && !!orderId,
  });
}

// Alias for consistency
export const useOrderById = useOrder;

/**
 * Hook for getting active orders (in progress)
 */
export function useActiveOrders() {
  return useQuery({
    queryKey: ['customer', 'orders', 'active'],
    queryFn: async () => {
      const response = await enhancedOrderService.getMyOrders({
        status: 'pending' as any,
        page: 1,
        page_size: 20,
      });
      return response;
    },
    staleTime: 1000 * 30, // 30 seconds (active orders update frequently)
    gcTime: 1000 * 60 * 2, // 2 minutes
    refetchInterval: 1000 * 30, // Refetch every 30 seconds
  });
}

/**
 * Hook for getting order history
 */
export function useOrderHistory(page: number = 1, pageSize: number = 10) {
  return useQuery({
    queryKey: ['customer', 'orders', 'history', page, pageSize],
    queryFn: async () => {
      const response = await enhancedOrderService.getMyOrders({
        status: 'completed' as any,
        page,
        page_size: pageSize,
      });
      return response;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
  });
}

/**
 * Hook for creating a new order
 */
export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderData: CreateOrderRequest) => {
      const response = await enhancedOrderService.createOrder(orderData);
      return response;
    },
    onSuccess: () => {
      // Invalidate orders queries to refetch
      queryClient.invalidateQueries({ queryKey: ['customer', 'orders'] });
    },
  });
}

/**
 * Hook for canceling an order
 */
export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ orderId, reason }: { orderId: number; reason?: string }) => {
      const response = await enhancedOrderService.cancelOrder(orderId, reason);
      return response;
    },
    onSuccess: (_data: Order, variables: { orderId: number; reason?: string }) => {
      // Invalidate specific order and orders list
      queryClient.invalidateQueries({ queryKey: ['customer', 'order', variables.orderId] });
      queryClient.invalidateQueries({ queryKey: ['customer', 'orders'] });
    },
  });
}

/**
 * Hook for tracking order status (real-time)
 */
export function useOrderTracking(orderId: number, enabled: boolean = true) {
  return useQuery({
    queryKey: ['customer', 'order', orderId, 'tracking'],
    queryFn: async () => {
      const response = await enhancedOrderService.getOrderById(orderId);
      return response;
    },
    staleTime: 1000 * 10, // 10 seconds
    gcTime: 1000 * 60, // 1 minute
    refetchInterval: 1000 * 10, // Refetch every 10 seconds for real-time tracking
    enabled: enabled && !!orderId,
  });
}

