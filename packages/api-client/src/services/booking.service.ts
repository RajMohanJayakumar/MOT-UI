/**
 * Booking/Appointments API Service
 * Handles all booking, appointment, and scheduling operations
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

// Types
export interface Booking {
  id: number;
  business_id: number;
  customer_id: number;
  service_id?: number;
  staff_id?: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  duration: number; // in minutes
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  party_size: number;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  notes?: string;
  confirmation_code: string;
  payment_status: 'pending' | 'paid' | 'refunded';
  total_amount: number;
  // PIN to Complete fields (for staff-created bookings)
  completion_pin?: string; // 6-digit PIN for booking completion verification
  completion_qr_code?: string; // QR code data for booking completion verification
  pin_verified_at?: string; // Timestamp when PIN was verified
  pin_verified_by?: number; // Staff user who verified the PIN
  // Creator info
  created_by?: number;
  created_by_role?: 'customer' | 'staff' | 'admin';
  created_at: string;
  updated_at: string;

  // Station/Table booking fields
  station_id?: number;
  station?: {
    id: number;
    label: string;
    kind: string;
    capacity?: number;
  };

  // Show/Event booking fields (for theatre-style bookings)
  show_id?: number;
  show?: Show;

  // Check-in tracking
  checked_in_at?: string;
}

export interface BookingWindow {
  id: number;
  business_id: number;
  day_of_week: number; // 0-6 (Sunday-Saturday)
  start_time: string;
  end_time: string;
  slot_duration: number; // in minutes
  max_bookings_per_slot: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookingService {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  duration: number; // in minutes
  price: number;
  is_active: boolean;
  requires_staff: boolean;
  max_party_size: number;
  created_at: string;
  updated_at: string;
}

export interface StaffSchedule {
  id: number;
  business_id: number;
  staff_id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
  created_at: string;
  updated_at: string;
  staff_name?: string;
}

export interface StaffException {
  id: number;
  staff_id: number;
  exception_date: string;
  start_time?: string;
  end_time?: string;
  is_available: boolean;
  reason?: string;
  created_at: string;
  updated_at: string;
}

export interface TimeSlot {
  time: string;
  available: boolean;
  available_staff: number;
  max_capacity: number;
  current_bookings: number;
}

export interface BookingStats {
  total_bookings: number;
  confirmed_bookings: number;
  completed_bookings: number;
  cancelled_bookings: number;
  no_show_bookings: number;
  total_revenue: number;
  average_booking_value: number;
  completion_rate: number;
}

// ============================================
// Show/Event Types (Theatre-style bookings)
// ============================================

export type ShowStatus = 'scheduled' | 'open' | 'closed' | 'cancelled' | 'completed';
export type ShowSeatStatus = 'available' | 'reserved' | 'sold' | 'blocked';

export interface Show {
  id: number;
  business_id: number;
  branch_id: number;
  service_id?: number;
  screen_station_id?: number;
  name?: string;
  show_date: string;
  start_time: string;
  end_time: string;
  total_seats: number;
  available_seats: number;
  reserved_seats: number;
  sold_seats: number;
  base_price: number;
  status: ShowStatus;
  booking_opens_at?: string;
  booking_closes_at?: string;
  max_tickets_per_booking?: number;
  created_at: string;
  updated_at: string;
  // Joined fields
  service_name?: string;
  screen_name?: string;
}

export interface ShowSeat {
  id: number;
  show_id: number;
  station_id: number;
  status: ShowSeatStatus;
  booking_id?: number;
  reserved_until?: string;
  reserved_by?: number;
  price_override?: number;
  created_at: string;
  updated_at: string;
  // Joined fields
  row_label?: string;
  col_number?: number;
  seat_label?: string;
}

export interface CreateShowRequest {
  business_id: number;
  branch_id: number;
  service_id?: number;
  screen_station_id?: number;
  name?: string;
  show_date: string;
  start_time: string;
  end_time: string;
  base_price?: number;
  booking_opens_at?: string;
  booking_closes_at?: string;
  max_tickets_per_booking?: number;
}

export interface UpdateShowRequest {
  name?: string;
  show_date?: string;
  start_time?: string;
  end_time?: string;
  base_price?: number;
  status?: ShowStatus;
  booking_opens_at?: string;
  booking_closes_at?: string;
  max_tickets_per_booking?: number;
}

export interface ReserveSeatsRequest {
  seat_ids: number[];
  reservation_minutes?: number;
}

export interface ReserveSeatsResponse {
  reserved_seats: ShowSeat[];
  reservation_expires_at: string;
}

// API Functions

export const bookingApi = {
  // Bookings
  getBookings: async (status?: string, date?: string): Promise<Booking[]> => {
    let url = `${API_BASE_URL}/appointments`;
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (date) params.append('date', date);
    if (params.toString()) url += `?${params.toString()}`;
    
    const response = await fetch(url, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch bookings');
    const data = await response.json();
    return data.data;
  },

  getBooking: async (bookingId: number): Promise<Booking> => {
    const response = await fetch(`${API_BASE_URL}/appointments/${bookingId}`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch booking');
    const data = await response.json();
    return data.data;
  },

  createBooking: async (booking: Partial<Booking>): Promise<Booking> => {
    const response = await fetch(`${API_BASE_URL}/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(booking),
    });
    if (!response.ok) throw new Error('Failed to create booking');
    const data = await response.json();
    return data.data;
  },

  updateBooking: async (bookingId: number, booking: Partial<Booking>): Promise<Booking> => {
    const response = await fetch(`${API_BASE_URL}/appointments/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(booking),
    });
    if (!response.ok) throw new Error('Failed to update booking');
    const data = await response.json();
    return data.data;
  },

  updateBookingStatus: async (bookingId: number, status: Booking['status']): Promise<Booking> => {
    const response = await fetch(`${API_BASE_URL}/appointments/${bookingId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    });
    if (!response.ok) throw new Error('Failed to update booking status');
    const data = await response.json();
    return data.data;
  },

  cancelBooking: async (bookingId: number, reason?: string): Promise<Booking> => {
    const response = await fetch(`${API_BASE_URL}/appointments/${bookingId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ reason }),
    });
    if (!response.ok) throw new Error('Failed to cancel booking');
    const data = await response.json();
    return data.data;
  },

  confirmBooking: async (bookingId: number): Promise<Booking> => {
    const response = await fetch(`${API_BASE_URL}/appointments/${bookingId}/confirm`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to confirm booking');
    const data = await response.json();
    return data.data;
  },

  // PIN Completion verification
  verifyCompletionPin: async (businessId: number, bookingId: number, pin: string): Promise<{ verified: boolean; booking_id: number; status: string; verified_at: string; verified_by: number }> => {
    const response = await fetch(`${API_BASE_URL}/biz/${businessId}/bookings/${bookingId}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ pin }),
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to verify PIN');
    }
    const data = await response.json();
    return data.data;
  },

  // Availability
  checkAvailability: async (date: string, serviceId?: number, staffId?: number): Promise<TimeSlot[]> => {
    let url = `${API_BASE_URL}/appointments/availability?date=${date}`;
    if (serviceId) url += `&service_id=${serviceId}`;
    if (staffId) url += `&staff_id=${staffId}`;
    
    const response = await fetch(url, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to check availability');
    const data = await response.json();
    return data.data;
  },

  // Booking Windows
  getBookingWindows: async (): Promise<BookingWindow[]> => {
    const response = await fetch(`${API_BASE_URL}/appointment-windows`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch booking windows');
    const data = await response.json();
    return data.data;
  },

  createBookingWindow: async (window: Partial<BookingWindow>): Promise<BookingWindow> => {
    const response = await fetch(`${API_BASE_URL}/appointment-windows`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(window),
    });
    if (!response.ok) throw new Error('Failed to create booking window');
    const data = await response.json();
    return data.data;
  },

  updateBookingWindow: async (windowId: number, window: Partial<BookingWindow>): Promise<BookingWindow> => {
    const response = await fetch(`${API_BASE_URL}/appointment-windows/${windowId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(window),
    });
    if (!response.ok) throw new Error('Failed to update booking window');
    const data = await response.json();
    return data.data;
  },

  deleteBookingWindow: async (windowId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/appointment-windows/${windowId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete booking window');
  },

  // Services
  getServices: async (): Promise<BookingService[]> => {
    const response = await fetch(`${API_BASE_URL}/appointment-services`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch services');
    const data = await response.json();
    return data.data;
  },

  createService: async (service: Partial<BookingService>): Promise<BookingService> => {
    const response = await fetch(`${API_BASE_URL}/appointment-services`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(service),
    });
    if (!response.ok) throw new Error('Failed to create service');
    const data = await response.json();
    return data.data;
  },

  updateService: async (serviceId: number, service: Partial<BookingService>): Promise<BookingService> => {
    const response = await fetch(`${API_BASE_URL}/appointment-services/${serviceId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(service),
    });
    if (!response.ok) throw new Error('Failed to update service');
    const data = await response.json();
    return data.data;
  },

  deleteService: async (serviceId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/appointment-services/${serviceId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete service');
  },

  // Staff Scheduling
  getStaffSchedules: async (staffId?: number): Promise<StaffSchedule[]> => {
    const url = staffId
      ? `${API_BASE_URL}/staff-schedules?staff_id=${staffId}`
      : `${API_BASE_URL}/staff-schedules`;

    const response = await fetch(url, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch staff schedules');
    const data = await response.json();
    return data.data;
  },

  createStaffSchedule: async (schedule: Partial<StaffSchedule>): Promise<StaffSchedule> => {
    const response = await fetch(`${API_BASE_URL}/staff-schedules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(schedule),
    });
    if (!response.ok) throw new Error('Failed to create staff schedule');
    const data = await response.json();
    return data.data;
  },

  updateStaffSchedule: async (scheduleId: number, schedule: Partial<StaffSchedule>): Promise<StaffSchedule> => {
    const response = await fetch(`${API_BASE_URL}/staff-schedules/${scheduleId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(schedule),
    });
    if (!response.ok) throw new Error('Failed to update staff schedule');
    const data = await response.json();
    return data.data;
  },

  deleteStaffSchedule: async (scheduleId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/staff-schedules/${scheduleId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete staff schedule');
  },

  // Staff Exceptions
  getStaffExceptions: async (staffId: number): Promise<StaffException[]> => {
    const response = await fetch(`${API_BASE_URL}/staff-exceptions?staff_id=${staffId}`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch staff exceptions');
    const data = await response.json();
    return data.data;
  },

  createStaffException: async (exception: Partial<StaffException>): Promise<StaffException> => {
    const response = await fetch(`${API_BASE_URL}/staff-exceptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(exception),
    });
    if (!response.ok) throw new Error('Failed to create staff exception');
    const data = await response.json();
    return data.data;
  },

  deleteStaffException: async (exceptionId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/staff-exceptions/${exceptionId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete staff exception');
  },

  // Statistics
  getBookingStats: async (startDate?: string, endDate?: string): Promise<BookingStats> => {
    let url = `${API_BASE_URL}/appointments/stats`;
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    if (params.toString()) url += `?${params.toString()}`;

    const response = await fetch(url, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch booking stats');
    const data = await response.json();
    return data.data;
  },

  // Check-in
  checkInBooking: async (businessId: number, bookingId: number): Promise<Booking> => {
    const response = await fetch(`${API_BASE_URL}/biz/${businessId}/bookings/${bookingId}/check-in`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to check in booking');
    const data = await response.json();
    return data.data;
  },

  // ============================================
  // Shows/Events (Theatre-style bookings)
  // ============================================

  createShow: async (businessId: number, show: CreateShowRequest): Promise<Show> => {
    const response = await fetch(`${API_BASE_URL}/biz/${businessId}/shows`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(show),
    });
    if (!response.ok) throw new Error('Failed to create show');
    const data = await response.json();
    return data.data;
  },

  getShows: async (branchId: number, serviceId?: number, date?: string): Promise<Show[]> => {
    let url = `${API_BASE_URL}/branches/${branchId}/shows`;
    const params = new URLSearchParams();
    if (serviceId) params.append('service_id', serviceId.toString());
    if (date) params.append('date', date);
    if (params.toString()) url += `?${params.toString()}`;

    const response = await fetch(url, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch shows');
    const data = await response.json();
    return data.data;
  },

  getShowById: async (showId: number): Promise<Show> => {
    const response = await fetch(`${API_BASE_URL}/shows/${showId}`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch show');
    const data = await response.json();
    return data.data;
  },

  updateShow: async (showId: number, updates: UpdateShowRequest): Promise<Show> => {
    const response = await fetch(`${API_BASE_URL}/shows/${showId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(updates),
    });
    if (!response.ok) throw new Error('Failed to update show');
    const data = await response.json();
    return data.data;
  },

  deleteShow: async (showId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/shows/${showId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete show');
  },

  getShowSeats: async (showId: number): Promise<ShowSeat[]> => {
    const response = await fetch(`${API_BASE_URL}/shows/${showId}/seats`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch show seats');
    const data = await response.json();
    return data.data;
  },

  reserveSeats: async (showId: number, request: ReserveSeatsRequest): Promise<ReserveSeatsResponse> => {
    const response = await fetch(`${API_BASE_URL}/shows/${showId}/seats/reserve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(request),
    });
    if (!response.ok) throw new Error('Failed to reserve seats');
    const data = await response.json();
    return data.data;
  },

  // ============================================
  // Sessions (Generic API - wraps Shows)
  // Use these for cinema sessions, fitness classes, workshops, events
  // ============================================

  createSession: async (businessId: number, session: CreateSessionRequest): Promise<Session> => {
    // Map session fields to show fields
    const showRequest: CreateShowRequest = {
      business_id: session.business_id,
      branch_id: session.branch_id,
      service_id: session.service_id,
      screen_station_id: session.venue_station_id,
      name: session.name,
      show_date: session.session_date,
      start_time: session.start_time,
      end_time: session.end_time,
      base_price: session.base_price,
      booking_opens_at: session.booking_opens_at,
      booking_closes_at: session.booking_closes_at,
      max_tickets_per_booking: session.max_tickets_per_booking,
    };
    const show = await bookingApi.createShow(businessId, showRequest);
    return mapShowToSession(show);
  },

  getSessions: async (branchId: number, serviceId?: number, date?: string): Promise<Session[]> => {
    const shows = await bookingApi.getShows(branchId, serviceId, date);
    return shows.map(mapShowToSession);
  },

  getSessionById: async (sessionId: number): Promise<Session> => {
    const show = await bookingApi.getShowById(sessionId);
    return mapShowToSession(show);
  },

  updateSession: async (sessionId: number, updates: UpdateSessionRequest): Promise<Session> => {
    const showUpdates: UpdateShowRequest = {
      name: updates.name,
      show_date: updates.session_date,
      start_time: updates.start_time,
      end_time: updates.end_time,
      base_price: updates.base_price,
      status: updates.status as ShowStatus,
      booking_opens_at: updates.booking_opens_at,
      booking_closes_at: updates.booking_closes_at,
      max_tickets_per_booking: updates.max_tickets_per_booking,
    };
    const show = await bookingApi.updateShow(sessionId, showUpdates);
    return mapShowToSession(show);
  },

  deleteSession: async (sessionId: number): Promise<void> => {
    return bookingApi.deleteShow(sessionId);
  },

  getSessionSeats: async (sessionId: number): Promise<SessionSeat[]> => {
    const seats = await bookingApi.getShowSeats(sessionId);
    return seats.map(mapShowSeatToSessionSeat);
  },

  reserveSessionSeats: async (sessionId: number, request: ReserveSessionSeatsRequest): Promise<ReserveSessionSeatsResponse> => {
    const response = await bookingApi.reserveSeats(sessionId, request);
    return {
      reserved_seats: response.reserved_seats.map(mapShowSeatToSessionSeat),
      reservation_expires_at: response.reservation_expires_at,
    };
  },
};

// ============================================
// Session Type Definitions (for API)
// ============================================

export type SessionStatus = 'draft' | 'scheduled' | 'on_sale' | 'sold_out' | 'cancelled' | 'completed';
export type SessionSeatStatus = 'available' | 'reserved' | 'booked' | 'blocked' | 'sold';

export interface Session {
  id: number;
  business_id: number;
  branch_id: number;
  service_id?: number;
  venue_station_id?: number;
  name?: string;
  session_date: string;
  start_time: string;
  end_time: string;
  total_seats: number;
  available_seats: number;
  reserved_seats: number;
  sold_seats: number;
  base_price: number;
  status: SessionStatus;
  booking_opens_at?: string;
  booking_closes_at?: string;
  max_tickets_per_booking?: number;
  created_at: string;
  updated_at: string;
  service_name?: string;
  venue_name?: string;
}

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
  row_label?: string;
  col_number?: number;
  seat_label?: string;
}

export interface CreateSessionRequest {
  business_id: number;
  branch_id: number;
  service_id?: number;
  venue_station_id?: number;
  name?: string;
  session_date: string;
  start_time: string;
  end_time: string;
  base_price?: number;
  booking_opens_at?: string;
  booking_closes_at?: string;
  max_tickets_per_booking?: number;
}

export interface UpdateSessionRequest {
  name?: string;
  session_date?: string;
  start_time?: string;
  end_time?: string;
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

// Helper functions to map Show to Session
function mapShowToSession(show: Show): Session {
  return {
    id: show.id,
    business_id: show.business_id,
    branch_id: show.branch_id,
    service_id: show.service_id,
    venue_station_id: show.screen_station_id,
    name: show.name,
    session_date: show.show_date,
    start_time: show.start_time,
    end_time: show.end_time,
    total_seats: show.total_seats,
    available_seats: show.available_seats,
    reserved_seats: show.reserved_seats,
    sold_seats: show.sold_seats,
    base_price: show.base_price,
    status: show.status as SessionStatus,
    booking_opens_at: show.booking_opens_at,
    booking_closes_at: show.booking_closes_at,
    max_tickets_per_booking: show.max_tickets_per_booking,
    created_at: show.created_at,
    updated_at: show.updated_at,
    service_name: show.service_name,
    venue_name: show.screen_name,
  };
}

function mapShowSeatToSessionSeat(seat: ShowSeat): SessionSeat {
  return {
    id: seat.id,
    session_id: seat.show_id,
    station_id: seat.station_id,
    status: seat.status as SessionSeatStatus,
    booking_id: seat.booking_id,
    reserved_until: seat.reserved_until,
    reserved_by: seat.reserved_by,
    price: seat.price_override,
    created_at: seat.created_at,
    updated_at: seat.updated_at,
    row_label: seat.row_label,
    col_number: seat.col_number,
    seat_label: seat.seat_label,
  };
}
