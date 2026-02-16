/**
 * Enhanced Queue Service for MOT Phase 4
 * Handles all queue management API calls
 */

import { apiClient } from '../core/http-client';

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
  created_at: string;
  updated_at: string;
  created_by?: number;
  created_by_role?: string;
  placed_by: 'customer' | 'staff';
}

export interface QueueStats {
  total_waiting: number;
  total_serving: number;
  total_completed_today: number;
  average_wait_time: number;
  current_wait_time: number;
  longest_wait_time: number;
}

export interface QueueListResponse {
  entries: QueueEntry[];
  total_count: number;
  waiting_count: number;
  active_count: number;
}

export interface JoinQueueRequest {
  business_id: number;
  branch_id?: number;
  queue_type: 'order' | 'appointment' | 'table_booking' | 'service';
  customer_name?: string;
  customer_phone?: string;
  party_size?: number;
  notes?: string;
  service_id?: number;
  scheduled_time?: string;
}

export interface UpdateQueueStatusRequest {
  status: QueueEntry['status'];
}

export interface QueueListParams {
  page?: number;
  page_size?: number;
  status?: QueueEntry['status'];
  business_id?: number;
  branch_id?: number;
  from_date?: string;
  to_date?: string;
  sort_by?: 'position' | 'joined_at' | 'party_size';
  sort_order?: 'asc' | 'desc';
}

export interface QueueConfig {
  id: number;
  business_id: number;
  branch_id?: number;
  is_active: boolean;
  max_queue_size?: number;
  auto_call_enabled: boolean;
  call_interval_minutes: number;
  no_show_timeout_minutes: number;
  created_at: string;
  updated_at: string;
}

// ============================================
// Service
// ============================================

export const enhancedQueueService = {
  // ============================================
  // Queue Entry Management
  // ============================================

  /**
   * Join queue
   */
  async joinQueue(data: JoinQueueRequest): Promise<QueueEntry> {
    // Backend route: POST /business/:id/queue
    const url = `/business/${data.business_id}/queue`;
    return apiClient.post<QueueEntry>(url, data);
  },

  /**
   * Get queue entry by ID
   */
  async getQueueEntry(entryId: number): Promise<QueueEntry> {
    return apiClient.get<QueueEntry>(`/queue/${entryId}`);
  },

  /**
   * Get my queue entries (for customer)
   */
  async getMyQueueEntries(status?: QueueEntry['status']): Promise<QueueEntry[]> {
    return apiClient.get<QueueEntry[]>('/my/queue', {
      params: { status },
    });
  },

  /**
   * Get current queue position
   */
  async getQueuePosition(entryId: number): Promise<{ position: number; estimated_wait_time: number }> {
    return apiClient.get(`/queue/${entryId}/position`);
  },

  /**
   * Update queue entry status
   */
  async updateQueueStatus(entryId: number, data: UpdateQueueStatusRequest): Promise<QueueEntry> {
    return apiClient.post<QueueEntry>(`/queue/${entryId}/status`, data);
  },

  /**
   * Cancel queue entry
   */
  async cancelQueueEntry(entryId: number): Promise<QueueEntry> {
    return apiClient.post<QueueEntry>(`/queue/${entryId}/cancel`);
  },

  /**
   * Leave queue (alias for cancel)
   */
  async leaveQueue(entryId: number): Promise<void> {
    await apiClient.delete(`/queue/${entryId}`)
  },

  // ============================================
  // Business Queue Management
  // ============================================

  /**
   * Get queue for business/branch
   */
  async getQueue(
    businessId: number,
    branchId?: number,
    params?: Omit<QueueListParams, 'business_id' | 'branch_id'>
  ): Promise<QueueListResponse> {
    // Backend uses /business/:id/queue (not /businesses/:id/branches/:branch_id/queue)
    // Branch filtering is done via query params
    const url = `/business/${businessId}/queue`;

    const queryParams = {
      ...params,
      ...(branchId && { branch_id: branchId }),
    };

    return apiClient.get<QueueListResponse>(url, {
      params: queryParams,
    });
  },

  /**
   * Get active queue (waiting + called + serving)
   */
  async getActiveQueue(businessId: number, branchId?: number): Promise<QueueEntry[]> {
    // Backend uses /business/:id/queue with status filter
    const url = `/business/${businessId}/queue`;
    const params = {
      status: 'waiting,called,serving',
      ...(branchId && { branch_id: branchId }),
    };

    return apiClient.get<QueueEntry[]>(url, { params });
  },

  /**
   * Call next in queue
   */
  async callNext(businessId: number, branchId?: number): Promise<QueueEntry> {
    // Backend uses /business/:id/queue/call-next
    const url = `/business/${businessId}/queue/call-next`;
    const data = branchId ? { branch_id: branchId } : {};

    return apiClient.post<QueueEntry>(url, data);
  },

  /**
   * Call specific queue entry
   */
  async callEntry(entryId: number): Promise<QueueEntry> {
    return apiClient.post<QueueEntry>(`/queue/${entryId}/call`);
  },

  /**
   * Mark entry as serving
   */
  async markServing(entryId: number): Promise<QueueEntry> {
    return apiClient.post<QueueEntry>(`/queue/${entryId}/serving`);
  },

  /**
   * Complete queue entry
   */
  async completeEntry(entryId: number): Promise<QueueEntry> {
    return apiClient.post<QueueEntry>(`/queue/${entryId}/complete`);
  },

  /**
   * Mark entry as no-show
   */
  async markNoShow(entryId: number): Promise<QueueEntry> {
    return apiClient.post<QueueEntry>(`/queue/${entryId}/no-show`);
  },

  /**
   * Skip queue entry (move to end)
   */
  async skipEntry(entryId: number): Promise<QueueEntry> {
    return apiClient.post<QueueEntry>(`/queue/${entryId}/skip`);
  },

  // ============================================
  // Queue Statistics
  // ============================================

  /**
   * Get queue statistics
   */
  async getQueueStats(businessId: number, branchId?: number): Promise<QueueStats> {
    // Backend uses /business/:id/queue/stats
    const url = `/business/${businessId}/queue/stats`;

    const params = branchId ? { branch_id: branchId } : {};

    return apiClient.get<QueueStats>(url, { params });
  },

  /**
   * Get estimated wait time for new entry
   */
  async getEstimatedWaitTime(
    businessId: number,
    branchId?: number,
    partySize?: number
  ): Promise<{ estimated_wait_time: number; queue_position: number; total_waiting: number }> {
    return apiClient.get(`/business/${businessId}/queue/estimated-wait-time`, {
      params: { branch_id: branchId, party_size: partySize },
    });
  },

  // ============================================
  // Queue Configuration
  // ============================================

  /**
   * Get queue configuration
   */
  async getQueueConfig(businessId: number, branchId?: number): Promise<QueueConfig> {
    return apiClient.get(`/business/${businessId}/queue/config`, {
      params: { branch_id: branchId },
    });
  },

  /**
   * Update queue configuration
   */
  async updateQueueConfig(
    businessId: number,
    config: Partial<QueueConfig>,
    branchId?: number
  ): Promise<QueueConfig> {
    return apiClient.put(`/business/${businessId}/queue/config`, config, {
      params: { branch_id: branchId },
    });
  },
};

export default enhancedQueueService;

