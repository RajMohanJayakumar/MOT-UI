/**
 * Service Management Types
 * Phase 6: Services & Quantity Management
 */

export type ServiceModeType = 'slot' | 'appointment' | 'queue';
export type QuantityPeriod = 'daily' | 'weekly' | 'monthly';

// Service Type for session-based services (cinema, fitness classes, workshops, events)
export type ServiceType = 'appointment' | 'reservation' | 'booking' | 'showtime' | 'session' | 'other';
export type BookingMode = 'time_range' | 'fixed_slot' | 'showtime' | 'session';

// ============================================
// Session Types (Generic term for Shows/Events)
// ============================================

export type SessionStatus = 'draft' | 'scheduled' | 'on_sale' | 'sold_out' | 'cancelled' | 'completed';
export type SessionSeatStatus = 'available' | 'reserved' | 'booked' | 'blocked' | 'sold';

/**
 * Session represents a scheduled event/occurrence of a service
 * Examples: cinema screening, fitness class, workshop, escape room slot
 */
export interface Session {
  id: number;
  business_id: number;
  branch_id: number;
  service_id: number;
  venue_station_id?: number; // Screen, room, studio, etc.

  name?: string;
  description?: string;

  session_date: string; // Date of the session (YYYY-MM-DD)
  start_time: string;   // Start time (HH:MM:SS)
  end_time: string;     // End time (HH:MM:SS)
  doors_open_time?: string;
  duration_minutes: number;

  // Capacity
  total_seats: number;
  available_seats: number;
  reserved_seats: number;
  sold_seats: number;

  // Pricing
  base_price: number;
  currency: string;

  // Status
  status: SessionStatus;
  is_active: boolean;
  is_featured: boolean;

  // Booking rules
  booking_opens_at?: string;
  booking_closes_at?: string;
  max_tickets_per_booking?: number;

  created_at: string;
  updated_at: string;

  // Joined fields
  service_name?: string;
  venue_name?: string;
}

/**
 * SessionSeat tracks seat/spot availability for each session
 */
export interface SessionSeat {
  id: number;
  session_id: number;
  station_id: number;
  status: SessionSeatStatus;
  booking_id?: number;
  reserved_until?: string;
  reserved_by?: number;
  price?: number;
  created_at: string;
  updated_at: string;

  // Joined fields
  row_label?: string;
  col_number?: number;
  seat_label?: string;
}

// Request Types for Sessions
export interface CreateSessionRequest {
  business_id: number;
  branch_id: number;
  service_id: number;
  venue_station_id?: number;
  name?: string;
  description?: string;
  session_date: string;
  start_time: string;
  end_time: string;
  doors_open_time?: string;
  duration_minutes?: number;
  base_price?: number;
  booking_opens_at?: string;
  booking_closes_at?: string;
  max_tickets_per_booking?: number;
}

export interface UpdateSessionRequest {
  name?: string;
  description?: string;
  session_date?: string;
  start_time?: string;
  end_time?: string;
  doors_open_time?: string;
  base_price?: number;
  status?: SessionStatus;
  booking_opens_at?: string;
  booking_closes_at?: string;
  max_tickets_per_booking?: number;
}

export interface ReserveSessionSeatsRequest {
  seat_ids: number[];
  reservation_minutes?: number;
}

export interface ReserveSessionSeatsResponse {
  reserved_seats: SessionSeat[];
  reservation_expires_at: string;
}

export interface Service {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  duration_mins: number;
  base_price: number;
  default_staff_id?: number;
  buffer_mins: number;
  image_url?: string;
  is_active: boolean;
  current_mode: ServiceModeType;
  created_at: string;
  updated_at: string;
}

export interface ServiceMode {
  id: number;
  service_id: number;
  mode: ServiceModeType;
  config: Record<string, any>;
  is_active: boolean;
  scheduled_start?: string;
  created_at: string;
}

export interface ProductSection {
  id: number;
  business_id: number;
  title: string;
  description?: string;
  position: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  products?: ProductWithQuantity[];
}

export interface ProductWithQuantity {
  id: number;
  name: string;
  price: number;
  section_id?: number;
  is_available: boolean;
  quantity_limits?: ProductQuantityLimit[];
}

export interface ProductQuantityLimit {
  id: number;
  product_id: number;
  branch_id?: number;
  period: QuantityPeriod;
  limit_count: number;
  reserved_percent: number;
  reset_time: string;
  timezone: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductAvailability {
  product_id: number;
  branch_id?: number;
  period: string;
  total_limit: number;
  booked_count: number;
  reserved_count: number;
  available_count: number;
  is_sold_out: boolean;
  period_start: string;
  period_end: string;
  next_reset_at: string;
}

// Request Types
export interface CreateServiceRequest {
  name: string;
  description?: string;
  duration_mins: number;
  base_price: number;
  default_staff_id?: number;
  buffer_mins?: number;
  image_url?: string;
  initial_mode: ServiceModeType;
  mode_config?: Record<string, any>;
}

export interface UpdateServiceRequest {
  name?: string;
  description?: string;
  duration_mins?: number;
  base_price?: number;
  default_staff_id?: number;
  buffer_mins?: number;
  image_url?: string;
}

export interface SwitchModeRequest {
  new_mode: ServiceModeType;
  config?: Record<string, any>;
  scheduled_start?: string;
}

export interface CreateSectionRequest {
  title: string;
  description?: string;
  position?: number;
}

export interface CreateQuantityLimitRequest {
  product_id: number;
  branch_id?: number;
  period: QuantityPeriod;
  limit_count: number;
  reserved_percent?: number;
  reset_time?: string;
  timezone?: string;
}

export interface BulkCreateLimitsRequest {
  product_ids: number[];
  branch_id?: number;
  period: QuantityPeriod;
  limit_count: number;
  reserved_percent?: number;
  reset_time?: string;
  timezone?: string;
}

// Response Types
export interface ServiceResponse {
  service: Service;
  current_mode: ServiceMode;
  available_modes: ServiceMode[];
}

export interface ModeSwitchPreview {
  current_mode: ServiceModeType;
  new_mode: ServiceModeType;
  affected_bookings: number;
  affected_appointments: number;
  affected_queue_entries: number;
  warnings: string[];
  can_switch: boolean;
}

export interface SectionWithProducts {
  section: ProductSection;
  products: ProductWithQuantity[];
  total_products: number;
}

// Socket.IO Event Payloads
export interface ServiceModeChangedPayload {
  service_id: number;
  service_name: string;
  business_id: number;
  old_mode: ServiceModeType;
  new_mode: ServiceModeType;
  timestamp: string;
}

export interface ProductLimitReachedPayload {
  product_id: number;
  business_id: number;
  branch_id?: number;
  period: QuantityPeriod;
  limit_count: number;
  status: 'limit_reached';
  timestamp: string;
}

export interface AvailabilityUpdatePayload {
  product_id: number;
  branch_id?: number;
  period: string;
  total_limit: number;
  booked_count: number;
  reserved_count: number;
  available_count: number;
  is_sold_out: boolean;
  period_start: string;
  period_end: string;
  next_reset_at: string;
  timestamp: string;
}

export interface SectionUpdatedPayload {
  section_id: number;
  section_name: string;
  business_id: number;
  position: number;
  is_active: boolean;
  timestamp: string;
}

export interface QuantityLimitUpdatedPayload {
  limit_id: number;
  product_id: number;
  business_id: number;
  branch_id?: number;
  period: QuantityPeriod;
  limit_count: number;
  is_active: boolean;
  timestamp: string;
}

