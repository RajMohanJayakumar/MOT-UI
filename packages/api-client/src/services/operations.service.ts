/**
 * Operations API Service (vNext)
 * Handles appointment, slot, and queue operations through unified backend
 */

import { apiClient } from '../core/http-client';
import type {
  ModeType,
  BookingStatus,
  QueueStatus,
  QueueGroup,
  BookingInstance,
  CreateBookingRequest,
  UpdateBookingRequest,
  JoinQueueRequest,
  JoinQueueResponse,
  PromoteToAppointmentRequest,
  ConvertModeRequest,
  CreateQueueGroupRequest,
  UpdateQueueGroupRequest,
  QueueStatusResponse,
} from '@/types/operations';

// ============================================
// LEGACY TYPES (for backward compatibility)
// ============================================

export interface OperationConfig {
  id: number;
  branch_id: number;
  enabled_modes: string[]; // DEPRECATED - kept for backward compatibility
  auto_enqueue_minutes: number;
  interleave_policy: 'appointment_first' | 'queue_first' | 'mixed';
  grace_period_minutes: number;
  priority_rules?: Record<string, any>;
  meta?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// Re-export types for convenience
export type {
  ModeType,
  BookingStatus,
  QueueStatus,
  QueueGroup,
  BookingInstance,
  CreateBookingRequest,
  UpdateBookingRequest,
  JoinQueueRequest,
  JoinQueueResponse,
  PromoteToAppointmentRequest,
  ConvertModeRequest,
  CreateQueueGroupRequest,
  UpdateQueueGroupRequest,
  QueueStatusResponse,
};

export interface QueueSummary {
  queue_group_id: number;
  queue_name: string;
  total_waiting: number;
  total_active: number;
  avg_wait_time_minutes: number;
  est_wait_time_minutes: number;
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Get all queue groups for a branch
 */
export async function getQueueGroups(branchId: number): Promise<QueueGroup[]> {
  return apiClient.get(`/operations/branches/${branchId}/queue-groups`);
}

/**
 * Create a new queue group
 */
export async function createQueueGroup(data: Partial<QueueGroup>): Promise<QueueGroup> {
  return apiClient.post('/operations/queue-groups', data);
}

/**
 * Update queue group status
 */
export async function updateQueueGroupStatus(
  queueGroupId: number,
  status: QueueStatus
): Promise<QueueGroup> {
  return apiClient.patch(`/operations/queue-groups/${queueGroupId}`, { status });
}

/**
 * Get queue summary
 */
export async function getQueueSummary(queueGroupId: number): Promise<QueueSummary> {
  return apiClient.get(`/operations/queue-groups/${queueGroupId}/status`);
}

/**
 * Join queue (customer)
 */
export async function joinQueue(data: {
  branch_id: number;
  queue_group_id: number;
  customer_id?: number;
  external_ref?: string;
  capacity?: number;
  meta?: Record<string, any>;
}): Promise<BookingInstance> {
  return apiClient.post('/operations/queue-groups/join', data);
}

/**
 * Leave queue
 */
export async function leaveQueue(bookingId: number): Promise<void> {
  await apiClient.post(`/operations/bookings/${bookingId}/leave-queue`);
}

/**
 * Get booking details
 */
export async function getBooking(bookingId: number): Promise<BookingInstance> {
  return apiClient.get(`/operations/bookings/${bookingId}`);
}

/**
 * Get customer's bookings (all types or filtered)
 */
export async function getCustomerBookings(customerId: number, type: string = 'all'): Promise<BookingInstance[]> {
  return apiClient.get(`/users/${customerId}/bookings?type=${type}`);
}

/**
 * Get queue entries for a queue group (via branch bookings endpoint)
 */
export async function getQueueEntries(queueGroupId: number, branchId: number): Promise<BookingInstance[]> {
  return apiClient.get(`/operations/branches/${branchId}/bookings?queue_group_id=${queueGroupId}`);
}

/**
 * Promote booking in queue (business)
 */
export async function promoteBooking(bookingId: number): Promise<BookingInstance> {
  return apiClient.post(`/operations/bookings/${bookingId}/promote`);
}

/**
 * Convert queue entry to appointment (business)
 */
export async function convertToAppointment(
  bookingId: number,
  startTime: string,
  expectedDuration: number
): Promise<BookingInstance> {
  return apiClient.post(`/operations/bookings/${bookingId}/promote`, {
    start_time: startTime,
    expected_duration: expectedDuration,
  });
}

/**
 * Serve next customer in queue (business)
 */
export async function serveNext(queueGroupId: number): Promise<BookingInstance> {
  return apiClient.post(`/operations/queue-groups/${queueGroupId}/serve-next`);
}

/**
 * Complete booking (business)
 */
export async function completeBooking(bookingId: number): Promise<BookingInstance> {
  return apiClient.post(`/operations/bookings/${bookingId}/complete`);
}

/**
 * Cancel booking
 */
export async function cancelBooking(bookingId: number, reason?: string): Promise<BookingInstance> {
  return apiClient.post(`/operations/bookings/${bookingId}/cancel`, { reason });
}

/**
 * Mark as no-show (business)
 */
export async function markNoShow(bookingId: number): Promise<BookingInstance> {
  return apiClient.post(`/operations/bookings/${bookingId}/no-show`);
}

/**
 * Get booking status history
 */
export async function getBookingHistory(bookingId: number): Promise<any[]> {
  return apiClient.get(`/operations/bookings/${bookingId}/history`);
}

