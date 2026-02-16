/**
 * Business Queue Hooks
 * Hooks for managing queue entries (serve, skip, mark no-show)
 */

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@mot/api-client';

// ============================================
// Types
// ============================================

export interface QueueEntry {
  id: number;
  business_id: number;
  branch_id?: number;
  queue_group_id?: number;
  service_id?: number;
  item_id?: number;
  queue_type: 'general' | 'service' | 'item' | 'booking';
  user_id?: number;
  temp_user_ref?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  token_number: string;
  party_size?: number;
  status: 'waiting' | 'called' | 'serving' | 'completed' | 'cancelled' | 'no_show';
  priority?: number;
  position_in_queue?: number;
  estimated_wait_time?: number;
  actual_wait_time?: number;
  estimated_ready_at?: string;
  notify_at_position?: number;
  notification_sent?: boolean;
  notification_sent_at?: string;
  notes?: string;
  joined_at: string;
  called_at?: string;
  served_at?: string;
  completed_at?: string;
  counter_id?: number;
  station_id?: number;
  station_assignment_mode?: 'unassigned' | 'user_chosen' | 'auto_assigned';
  station_assigned_at?: string;
  created_at: string;
  updated_at: string;
  created_by?: number;
  created_by_role?: string;
  placed_by: 'customer' | 'staff';
}

export interface CreateQueueEntryRequest {
  branch_id?: number;
  queue_type: string;
  party_size?: number;
  service_id?: number;
  staff_id?: number;
  priority?: number;
  estimated_wait_time?: number;
  scheduled_time?: string;
  notes?: string;
  customer_phone?: string;
  customer_name?: string;
  customer_email?: string;
  estimated_ready_time?: string;
  customer_user_id?: number; // For staff creating entry on behalf of existing customer
  // Station assignment
  station_id?: number;
  station_assignment_mode?: 'unassigned' | 'user_chosen' | 'auto_assigned';
}

export interface QueueListResponse {
  entries: QueueEntry[];
  total_count: number;
  waiting_count: number;
  active_count: number;
}

export interface QueueStats {
  total_waiting: number;
  total_serving: number;
  total_completed_today: number;
  average_wait_time: number;
  current_wait_time: number;
  longest_wait_time: number;
}

// ============================================
// API Functions
// ============================================

const queueApi = {
  getQueue: async (
    businessId: number,
    params?: {
      status?: string;
      limit?: number;
    }
  ): Promise<QueueListResponse> => {
    const response = await apiClient.get<QueueEntry[] | QueueListResponse>(`/business/${businessId}/queue`, {
      params,
    });
    // API returns array directly, not { entries: [...] }
    if (Array.isArray(response)) {
      return {
        entries: response,
        total_count: response.length,
        waiting_count: response.filter(e => e.status === 'waiting').length,
        active_count: response.filter(e => e.status === 'serving').length,
      };
    }
    return response || {
      entries: [],
      total_count: 0,
      waiting_count: 0,
      active_count: 0,
    };
  },

  getQueueStats: async (businessId: number): Promise<QueueStats> => {
    const response = await apiClient.get<QueueStats>(`/business/${businessId}/queue/stats`);
    return response || {
      total_waiting: 0,
      total_serving: 0,
      total_completed_today: 0,
      average_wait_time: 0,
      current_wait_time: 0,
      longest_wait_time: 0,
    };
  },

  serveEntry: async (queueId: number, staffId?: number, tableNumber?: string): Promise<void> => {
    const body: Record<string, any> = {};
    if (staffId) body.staff_id = staffId;
    if (tableNumber) body.table_number = tableNumber;
    await apiClient.post(`/dashboard/queue/${queueId}/serve`, body);
  },

  skipEntry: async (queueId: number, reason?: string): Promise<void> => {
    const body: Record<string, any> = {};
    if (reason) body.reason = reason;
    await apiClient.post(`/dashboard/queue/${queueId}/skip`, body);
  },

  markNoShow: async (queueId: number): Promise<void> => {
    await apiClient.post(`/dashboard/queue/${queueId}/no-show`);
  },

  updateStatus: async (queueId: number, status: string): Promise<void> => {
    await apiClient.post(`/queue/${queueId}/status`, {
      status,
    });
  },

  createEntry: async (businessId: number, data: CreateQueueEntryRequest): Promise<QueueEntry> => {
    const response = await apiClient.post<QueueEntry>(`/business/${businessId}/queue`, data);
    return response;
  },
};

// ============================================
// Hooks
// ============================================

/**
 * Get queue entries (auto-refresh every 10 seconds)
 */
export function useQueue(businessId?: number, params?: { status?: string; limit?: number }) {
  return useQuery({
    queryKey: ['business', 'queue', businessId, params],
    queryFn: () => queueApi.getQueue(businessId!, params),
    enabled: !!businessId,
    refetchInterval: 10000, // Refresh every 10 seconds
  });
}

/**
 * Get queue statistics
 */
export function useQueueStats(businessId?: number) {
  return useQuery({
    queryKey: ['business', 'queue', 'stats', businessId],
    queryFn: () => queueApi.getQueueStats(businessId!),
    enabled: !!businessId,
    refetchInterval: 15000, // Refresh every 15 seconds
  });
}

/**
 * Serve queue entry
 */
export function useServeQueueEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ queueId, staffId, tableNumber }: { queueId: number; staffId?: number; tableNumber?: string }) =>
      queueApi.serveEntry(queueId, staffId, tableNumber),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'queue'] });
      queryClient.invalidateQueries({ queryKey: ['business', 'dashboard'] });
    },
  });
}

/**
 * Skip queue entry
 */
export function useSkipQueueEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ queueId, reason }: { queueId: number; reason?: string }) =>
      queueApi.skipEntry(queueId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'queue'] });
    },
  });
}

/**
 * Mark queue entry as no-show
 */
export function useMarkNoShow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (queueId: number) => queueApi.markNoShow(queueId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'queue'] });
    },
  });
}

/**
 * Create a new queue entry (staff can create on behalf of customer)
 */
export function useCreateQueueEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateQueueEntryRequest }) =>
      queueApi.createEntry(businessId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'queue'] });
      queryClient.invalidateQueries({ queryKey: ['business', 'dashboard'] });
    },
  });
}

/**
 * Complete queue entry (mark as completed)
 */
export function useCompleteQueueEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (queueId: number) => queueApi.updateStatus(queueId, 'completed'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'queue'] });
      queryClient.invalidateQueries({ queryKey: ['business', 'dashboard'] });
    },
  });
}

/**
 * Cancel queue entry
 */
export function useCancelQueueEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (queueId: number) => queueApi.updateStatus(queueId, 'cancelled'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business', 'queue'] });
    },
  });
}
