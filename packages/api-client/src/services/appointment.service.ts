/**
 * Enhanced Appointment Service for MOT Phase 4
 * Handles all appointment and slot booking API calls
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

// ============================================
// Types
// ============================================

export interface Appointment {
  id: number;
  business_id: number;
  branch_id: number;
  customer_id: number;
  slot_id?: number;
  appointment_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  service_type?: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  notes?: string;
  cancellation_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface Slot {
  id: number;
  business_id: number;
  branch_id: number;
  slot_date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
  available_count: number;
  is_available: boolean;
  price?: number;
  service_type?: string;
}

export interface CreateAppointmentRequest {
  business_id: number;
  branch_id: number;
  slot_id?: number;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  service_type?: string;
  appointment_date: string;
  start_time: string;
  duration_minutes?: number;
  notes?: string;
}

export interface UpdateAppointmentRequest {
  appointment_date?: string;
  start_time?: string;
  duration_minutes?: number;
  notes?: string;
  status?: Appointment['status'];
}

export interface RescheduleAppointmentRequest {
  appointment_date: string;
  start_time: string;
  slot_id?: number;
}

export interface AppointmentListParams {
  page?: number;
  page_size?: number;
  status?: Appointment['status'];
  business_id?: number;
  branch_id?: number;
  customer_id?: number;
  from_date?: string;
  to_date?: string;
  service_type?: string;
  sort_by?: 'appointment_date' | 'created_at' | 'status';
  sort_order?: 'asc' | 'desc';
}

export interface SlotAvailabilityParams {
  business_id: number;
  branch_id?: number;
  from_date: string;
  to_date: string;
  service_type?: string;
}

export interface AppointmentStats {
  total_appointments: number;
  pending_appointments: number;
  confirmed_appointments: number;
  completed_appointments: number;
  cancelled_appointments: number;
  no_show_count: number;
  completion_rate: number;
}

// ============================================
// Service
// ============================================

export const enhancedAppointmentService = {
  // ============================================
  // Appointment CRUD
  // ============================================

  /**
   * Create new appointment
   */
  async createAppointment(data: CreateAppointmentRequest): Promise<Appointment> {
    return apiClient.post<Appointment>('/appointments', data);
  },

  /**
   * Get appointment by ID
   */
  async getAppointmentById(appointmentId: number): Promise<Appointment> {
    return apiClient.get<Appointment>(`/appointments/${appointmentId}`);
  },

  /**
   * Update appointment
   */
  async updateAppointment(
    appointmentId: number,
    data: UpdateAppointmentRequest
  ): Promise<Appointment> {
    return apiClient.put<Appointment>(`/appointments/${appointmentId}`, data);
  },

  /**
   * Cancel appointment
   */
  async cancelAppointment(appointmentId: number, reason?: string): Promise<Appointment> {
    return apiClient.post<Appointment>(`/appointments/${appointmentId}/cancel`, { reason });
  },

  /**
   * Reschedule appointment
   */
  async rescheduleAppointment(
    appointmentId: number,
    data: RescheduleAppointmentRequest
  ): Promise<Appointment> {
    return apiClient.post<Appointment>(`/appointments/${appointmentId}/reschedule`, data);
  },

  /**
   * Confirm appointment
   */
  async confirmAppointment(appointmentId: number): Promise<Appointment> {
    return apiClient.post<Appointment>(`/appointments/${appointmentId}/confirm`);
  },

  /**
   * Mark appointment as in progress
   */
  async startAppointment(appointmentId: number): Promise<Appointment> {
    return apiClient.post<Appointment>(`/appointments/${appointmentId}/start`);
  },

  /**
   * Complete appointment
   */
  async completeAppointment(appointmentId: number): Promise<Appointment> {
    return apiClient.post<Appointment>(`/appointments/${appointmentId}/complete`);
  },

  /**
   * Mark appointment as no-show
   */
  async markNoShow(appointmentId: number): Promise<Appointment> {
    return apiClient.post<Appointment>(`/appointments/${appointmentId}/no-show`);
  },

  // ============================================
  // Appointment Lists
  // ============================================

  /**
   * Get appointments (with filters)
   */
  async getAppointments(
    params?: AppointmentListParams
  ): Promise<PaginatedResponse<Appointment>> {
    return apiClient.get<PaginatedResponse<Appointment>>('/appointments', { params });
  },

  /**
   * Get my appointments (for customer)
   * Note: Backend uses /users/:user_id/bookings for customer bookings
   * This endpoint returns appointments, queue entries, and slots
   */
  async getMyAppointments(
    params?: Omit<AppointmentListParams, 'customer_id'>
  ): Promise<PaginatedResponse<Appointment>> {
    return apiClient.get<PaginatedResponse<Appointment>>('/appointments', { params });
  },

  /**
   * Get business appointments
   */
  async getBusinessAppointments(
    businessId: number,
    branchId?: number,
    params?: Omit<AppointmentListParams, 'business_id' | 'branch_id'>
  ): Promise<PaginatedResponse<Appointment>> {
    const url = branchId
      ? `/businesses/${businessId}/branches/${branchId}/appointments`
      : `/businesses/${businessId}/appointments`;
    return apiClient.get<PaginatedResponse<Appointment>>(url, { params });
  },

  /**
   * Get upcoming appointments
   */
  async getUpcomingAppointments(businessId: number, branchId?: number): Promise<Appointment[]> {
    const url = branchId
      ? `/businesses/${businessId}/branches/${branchId}/appointments/upcoming`
      : `/businesses/${businessId}/appointments/upcoming`;
    return apiClient.get<Appointment[]>(url);
  },

  // ============================================
  // Slot Management
  // ============================================

  /**
   * Get available slots
   */
  async getAvailableSlots(params: SlotAvailabilityParams): Promise<Slot[]> {
    const { business_id, branch_id, ...queryParams } = params;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/slots/available`
      : `/businesses/${business_id}/slots/available`;
    return apiClient.get<Slot[]>(url, { params: queryParams });
  },

  /**
   * Get slot by ID
   */
  async getSlotById(slotId: number): Promise<Slot> {
    return apiClient.get<Slot>(`/slots/${slotId}`);
  },

  // ============================================
  // Statistics
  // ============================================

  /**
   * Get appointment statistics
   */
  async getAppointmentStats(
    businessId: number,
    branchId?: number,
    fromDate?: string,
    toDate?: string
  ): Promise<AppointmentStats> {
    const url = branchId
      ? `/businesses/${businessId}/branches/${branchId}/appointments/stats`
      : `/businesses/${businessId}/appointments/stats`;
    return apiClient.get<AppointmentStats>(url, {
      params: { from_date: fromDate, to_date: toDate },
    });
  },
};

export default enhancedAppointmentService;

