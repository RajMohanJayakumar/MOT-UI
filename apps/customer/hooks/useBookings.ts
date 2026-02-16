/**
 * Bookings Hooks
 * Unified hooks for all booking types (appointments, queue, tables, slots)
 */

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  bookingApi,
  type Booking,
  type Show,
  type ShowSeat,
  type CreateShowRequest,
  type ReserveSeatsRequest,
  type ReserveSeatsResponse,
  enhancedQueueService,
  type QueueEntry,
  stationService,
  type Station,
  type FindAvailableStationsRequest,
} from '@mot/api-client';

// ============================================
// Types
// ============================================

// Extended Booking type with optional fields that may be returned by API
interface ExtendedBooking extends Booking {
  business_name?: string;
}

// Extended QueueEntry type with optional fields that may be returned by API
interface ExtendedQueueEntry extends QueueEntry {
  business_name?: string;
}

export interface UnifiedBooking {
  id: number;
  type: 'appointment' | 'queue' | 'table' | 'slot';
  business_id: number;
  business_name: string;
  status: string;
  date: string;
  time?: string;
  details: any;
}

// ============================================
// Hooks
// ============================================

/**
 * Get all bookings (appointments, queue, tables, slots)
 */
export function useAllBookings() {
  return useQuery({
    queryKey: ['customer', 'bookings', 'all'],
    queryFn: async () => {
      // Fetch all booking types in parallel
      const [appointments, queueEntries] = await Promise.all([
        bookingApi.getBookings().catch(() => []),
        enhancedQueueService.getMyQueueEntries().catch(() => []),
      ]);

      // Combine and normalize all bookings
      const unified: UnifiedBooking[] = [
        ...(appointments as ExtendedBooking[]).map((apt) => ({
          id: apt.id,
          type: 'appointment' as const,
          business_id: apt.business_id,
          business_name: apt.business_name || 'Unknown Business',
          status: apt.status,
          date: apt.booking_date,
          time: apt.start_time,
          details: apt,
        })),
        ...(queueEntries as ExtendedQueueEntry[]).map((queue) => ({
          id: queue.id,
          type: 'queue' as const,
          business_id: queue.business_id,
          business_name: queue.business_name || 'Unknown Business',
          status: queue.status,
          date: queue.joined_at,
          details: queue,
        })),
      ];

      // Sort by date descending
      unified.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      return unified;
    },
  });
}

/**
 * Get bookings by type
 */
export function useBookingsByType(type?: 'appointment' | 'queue' | 'table' | 'slot') {
  const allBookingsQuery = useAllBookings();

  // Filter the data from the all bookings query
  const filteredData = allBookingsQuery.data
    ? (type ? allBookingsQuery.data.filter(b => b.type === type) : allBookingsQuery.data)
    : undefined;

  return {
    ...allBookingsQuery,
    data: filteredData,
  };
}

/**
 * Get appointments
 */
export function useAppointments(status?: string, date?: string) {
  return useQuery({
    queryKey: ['customer', 'appointments', status, date],
    queryFn: () => bookingApi.getBookings(status, date),
  });
}

/**
 * Get appointment by ID
 */
export function useAppointment(id: number) {
  return useQuery({
    queryKey: ['customer', 'appointment', id],
    queryFn: () => bookingApi.getBooking(id),
    enabled: !!id,
  });
}

/**
 * Get my queue entries
 */
export function useMyQueueEntries() {
  return useQuery({
    queryKey: ['customer', 'queue', 'my'],
    queryFn: () => enhancedQueueService.getMyQueueEntries(),
  });
}

/**
 * Get queue entry by ID
 */
export function useQueueEntry(id: number) {
  return useQuery({
    queryKey: ['customer', 'queue', id],
    queryFn: () => enhancedQueueService.getQueueEntry(id),
    enabled: !!id,
  });
}

/**
 * Cancel appointment
 */
export function useCancelAppointment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => bookingApi.cancelBooking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'bookings'] });
      queryClient.invalidateQueries({ queryKey: ['customer', 'appointments'] });
    },
  });
}

/**
 * Leave queue
 */
export function useLeaveQueue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => enhancedQueueService.leaveQueue(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'bookings'] });
      queryClient.invalidateQueries({ queryKey: ['customer', 'queue'] });
    },
  });
}

/**
 * Join queue
 */
export function useJoinQueue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      business_id: number;
      branch_id?: number;
      queue_type: 'order' | 'appointment' | 'table_booking' | 'service';
      party_size?: number;
      notes?: string;
      service_id?: number;
    }) => enhancedQueueService.joinQueue(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'bookings'] });
      queryClient.invalidateQueries({ queryKey: ['customer', 'queue'] });
    },
  });
}

/**
 * Get active queue entries (waiting/called status)
 */
export function useActiveQueueEntries() {
  return useQuery({
    queryKey: ['customer', 'queue', 'active'],
    queryFn: () => enhancedQueueService.getMyQueueEntries('waiting'),
    refetchInterval: 10000, // Refresh every 10 seconds for real-time updates
  });
}

// ============================================
// Station/Table Booking Hooks
// ============================================

/**
 * Find available stations (tables, seats, etc.) for a given time range
 */
export function useFindAvailableStations(
  branchId: number,
  request: FindAvailableStationsRequest,
  enabled = true
) {
  return useQuery({
    queryKey: ['customer', 'stations', 'available', branchId, request],
    queryFn: () => stationService.findAvailableStations(branchId, request),
    enabled: enabled && !!branchId && !!request.date && !!request.start_time,
  });
}

/**
 * Check if a specific station is available
 */
export function useCheckStationAvailability(
  stationId: number,
  date: string,
  startTime: string,
  endTime: string,
  enabled = true
) {
  return useQuery({
    queryKey: ['customer', 'station', 'availability', stationId, date, startTime, endTime],
    queryFn: () =>
      stationService.checkStationAvailability(stationId, date, startTime, endTime),
    enabled: enabled && !!stationId && !!date && !!startTime && !!endTime,
  });
}

/**
 * Create a table/station booking
 */
export function useCreateStationBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      business_id: number;
      branch_id: number;
      station_id: number;
      booking_date: string;
      start_time: string;
      end_time: string;
      party_size?: number;
      customer_name?: string;
      customer_phone?: string;
      customer_email?: string;
      notes?: string;
    }) => bookingApi.createBooking(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'bookings'] });
      queryClient.invalidateQueries({ queryKey: ['customer', 'stations'] });
    },
  });
}

// ============================================
// Show/Theatre Booking Hooks
// ============================================

/**
 * Get shows for a branch
 */
export function useShows(branchId: number, serviceId?: number, date?: string, enabled = true) {
  return useQuery({
    queryKey: ['customer', 'shows', branchId, serviceId, date],
    queryFn: () => bookingApi.getShows(branchId, serviceId, date),
    enabled: enabled && !!branchId,
  });
}

/**
 * Get show by ID
 */
export function useShow(showId: number, enabled = true) {
  return useQuery({
    queryKey: ['customer', 'show', showId],
    queryFn: () => bookingApi.getShowById(showId),
    enabled: enabled && !!showId,
  });
}

/**
 * Get seats for a show
 */
export function useShowSeats(showId: number, enabled = true) {
  return useQuery({
    queryKey: ['customer', 'show', showId, 'seats'],
    queryFn: () => bookingApi.getShowSeats(showId),
    enabled: enabled && !!showId,
  });
}

/**
 * Reserve seats for a show
 */
export function useReserveSeats() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      showId,
      request,
    }: {
      showId: number;
      request: ReserveSeatsRequest;
    }) => bookingApi.reserveSeats(showId, request),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['customer', 'bookings'] });
      queryClient.invalidateQueries({ queryKey: ['customer', 'show', variables.showId, 'seats'] });
    },
  });
}

