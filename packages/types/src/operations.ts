/**
 * Operations Types (vNext)
 * 
 * Unified Booking/Ordering model supporting:
 * - Appointments (scheduled with start_time)
 * - Slots (capacity-based time windows)
 * - Queue (walk-in with position tracking)
 * 
 * Based on ui-foundation/docs/HYBRID_OPERATIONS_MODEL.md
 */

// ============================================
// ENUMS
// ============================================

/**
 * Category type determines the booking/ordering experience
 * - appointment: Scheduled service with specific time
 * - reservation: Reserved slot/table with time window
 * - booking: General booking (flexible interpretation)
 */
export type CategoryType = 'appointment' | 'reservation' | 'booking';

/**
 * Mode type for booking instances
 */
export type ModeType = 'appointment' | 'slot' | 'queue';

/**
 * Booking status lifecycle
 */
export type BookingStatus = 'waiting' | 'active' | 'completed' | 'cancelled' | 'no_show';

/**
 * Queue status
 */
export type QueueStatus = 'active' | 'paused' | 'closed';

/**
 * Queue mode binding
 */
export type QueueModeBinding = 'appointment' | 'slot' | 'mixed';

/**
 * Slot scope options
 */
export type SlotScope = 'session' | 'day' | 'week' | 'month';

// ============================================
// CORE MODELS
// ============================================

/**
 * Queue Group - Dynamic queue for appointments/slots/walk-ins
 */
export interface QueueGroup {
  id: string;
  branch_id: string;
  queue_name: string;
  mode_binding: QueueModeBinding;
  auto_assign: boolean;
  est_wait_time_per_entry: number; // minutes
  status: QueueStatus;
  capacity?: number;
  meta?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

/**
 * Booking Instance - Unified record for appointment/slot/queue entry
 */
export interface BookingInstance {
  id: string;
  business_id: string;
  branch_id: string;
  customer_id?: string;
  external_ref?: string;
  mode_type: ModeType;
  start_time?: string; // ISO8601 UTC
  expected_duration?: number; // minutes
  queue_group_id?: string;
  queue_position?: number;
  status: BookingStatus;
  capacity?: number;
  service_id?: string;
  staff_id?: string;
  meta?: Record<string, any>;
  preorder: boolean;
  // Customer info (for staff-created bookings)
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  // PIN to Complete fields (for staff-created bookings)
  completion_pin?: string; // 6-digit PIN for booking completion verification
  completion_qr_code?: string; // QR code data for booking completion verification
  pin_verified_at?: string; // Timestamp when PIN was verified
  pin_verified_by?: string; // Staff user who verified the PIN
  // Creator info
  created_by?: string;
  created_by_role?: 'customer' | 'staff' | 'admin';
  created_at: string;
  updated_at: string;
}

/**
 * Queue Counter - Helper for atomic position assignment
 */
export interface QueueCounter {
  queue_group_id: string;
  last_pos: number;
}

/**
 * Booking Instance Status History - Audit trail
 */
export interface BookingInstanceStatusHistory {
  id: string;
  booking_instance_id: string;
  old_status: BookingStatus;
  new_status: BookingStatus;
  changed_by?: string;
  reason?: string;
  created_at: string;
}

/**
 * Resource Window - Controls when booking/ordering is open
 */
export interface ResourceWindow {
  id: string;
  branch_id: string;
  resource_type: 'slot' | 'order';
  window_start?: string; // ISO8601 UTC
  window_end?: string; // ISO8601 UTC
  is_open: boolean;
  preorder_allowed: boolean;
  preorder_limit_days?: number;
  meta?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

/**
 * Queue Config - Per-service or per-item queue configuration
 */
export interface QueueConfig {
  id: string;
  resource_id: string; // service_id or item_id
  resource_type: 'service' | 'item';
  enabled: boolean;
  max_queue_length?: number;
  est_time_per_customer: number; // minutes
  meta?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// ============================================
// REQUEST/RESPONSE TYPES
// ============================================

/**
 * Create Booking Request
 */
export interface CreateBookingRequest {
  business_id: string;
  branch_id: string;
  customer_id?: string;
  external_ref?: string;
  mode_type: ModeType;
  start_time?: string; // ISO8601 UTC
  expected_duration?: number;
  queue_group_id?: string;
  capacity?: number;
  service_id?: string;
  staff_id?: string;
  meta?: Record<string, any>;
  preorder?: boolean;

  // Station assignment (new creation mode system)
  creation_mode_code?: string; // NO_STATION, ASSIGN_STATION_NOW, AUTO_ASSIGN_STATION
  station_request?: {
    station_id?: number;
    party_size?: number;
    notes?: string;
    preferred_station_kind?: string;
    preferred_area_id?: number;
    preferred_min_capacity?: number;
  };
}

/**
 * Update Booking Request
 */
export interface UpdateBookingRequest {
  status?: BookingStatus;
  start_time?: string;
  staff_id?: string;
  meta?: Record<string, any>;
  changed_by?: string;
}

/**
 * Join Queue Request
 */
export interface JoinQueueRequest {
  business_id: string;
  branch_id: string;
  queue_group_id: string;
  customer_id?: string;
  meta?: Record<string, any>;
}

/**
 * Join Queue Response
 */
export interface JoinQueueResponse {
  booking_id: string;
  queue_position: number;
  eta_minutes: number;
  queue_group_id: string;
  status: BookingStatus;
}

/**
 * Promote to Appointment Request
 */
export interface PromoteToAppointmentRequest {
  start_time: string; // ISO8601 UTC
  expected_duration?: number;
  staff_id?: string;
}

/**
 * Convert Mode Request
 */
export interface ConvertModeRequest {
  target_mode: ModeType;
  queue_group_id?: string;
}

/**
 * Create Queue Group Request
 */
export interface CreateQueueGroupRequest {
  branch_id: string;
  queue_name: string;
  mode_binding: QueueModeBinding;
  auto_assign?: boolean;
  est_wait_time_per_entry?: number;
  capacity?: number;
  meta?: Record<string, any>;
}

/**
 * Update Queue Group Request
 */
export interface UpdateQueueGroupRequest {
  queue_name?: string;
  status?: QueueStatus;
  est_wait_time_per_entry?: number;
  capacity?: number;
}

/**
 * Queue Status Response
 */
export interface QueueStatusResponse {
  queue_group_id: string;
  queue_name: string;
  status: QueueStatus;
  current_length: number;
  capacity?: number;
  est_wait_time: number; // minutes
  active_bookings: BookingInstance[];
}

// ============================================
// WEBSOCKET EVENT PAYLOADS
// ============================================

/**
 * Booking Update Event Payload
 */
export interface BookingUpdatePayload {
  booking_id: string;
  mode_type: ModeType;
  queue_position?: number;
  status: BookingStatus;
  start_time?: string;
  eta_minutes?: number;
  action: 'joined' | 'updated' | 'completed' | 'promoted' | 'cancelled';
}

/**
 * Queue Position Change Event Payload
 */
export interface QueuePositionChangePayload {
  queue_group_id: string;
  booking_id: string;
  old_position: number;
  new_position: number;
  eta_minutes: number;
}

/**
 * Queue Summary Event Payload
 */
export interface QueueSummaryPayload {
  queue_group_id: string;
  queue_name: string;
  length: number;
  status: QueueStatus;
  est_wait_time: number;
  is_active: boolean;
}

