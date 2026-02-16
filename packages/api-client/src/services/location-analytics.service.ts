/**
 * Location Analytics Service
 * Tracks location permission acceptance, nearby search usage, and distance-based conversions
 */

import { apiClient } from './api';

// ============================================
// Types
// ============================================

export interface LocationAnalyticsEvent {
  event_type: 'permission_requested' | 'permission_granted' | 'permission_denied' | 'nearby_search' | 'distance_filter' | 'directions_clicked' | 'location_based_booking';
  user_id?: number;
  session_id: string;
  latitude?: number;
  longitude?: number;
  radius_km?: number;
  business_id?: number;
  distance_km?: number;
  metadata?: Record<string, any>;
  timestamp: string;
}

export interface LocationAnalyticsSummary {
  total_permission_requests: number;
  total_permissions_granted: number;
  total_permissions_denied: number;
  permission_acceptance_rate: number;
  total_nearby_searches: number;
  total_distance_filters: number;
  total_directions_clicks: number;
  total_location_based_bookings: number;
  average_search_radius_km: number;
  average_booking_distance_km: number;
  top_search_locations: Array<{
    latitude: number;
    longitude: number;
    count: number;
  }>;
  conversion_by_distance: Array<{
    distance_range: string;
    bookings: number;
    conversion_rate: number;
  }>;
}

// ============================================
// Service
// ============================================

class LocationAnalyticsService {
  private readonly baseUrl = '/analytics/location';
  private sessionId: string;
  private eventQueue: LocationAnalyticsEvent[] = [];
  private flushInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.sessionId = this.generateSessionId();
    this.startAutoFlush();
  }

  /**
   * Generate a unique session ID
   */
  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Start auto-flush timer (every 30 seconds)
   */
  private startAutoFlush(): void {
    this.flushInterval = setInterval(() => {
      this.flush();
    }, 30000); // 30 seconds
  }

  /**
   * Stop auto-flush timer
   */
  public stopAutoFlush(): void {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
    }
  }

  /**
   * Clear the event queue (useful for debugging/testing)
   */
  public clearQueue(): void {
    this.eventQueue = [];
  }

  /**
   * Track an analytics event
   */
  private track(event: Omit<LocationAnalyticsEvent, 'session_id' | 'timestamp'>): void {
    const fullEvent: LocationAnalyticsEvent = {
      ...event,
      session_id: this.sessionId,
      timestamp: new Date().toISOString(),
    };

    this.eventQueue.push(fullEvent);

    // Flush if queue is getting large
    if (this.eventQueue.length >= 10) {
      this.flush();
    }
  }

  /**
   * Flush events to backend
   */
  public async flush(): Promise<void> {
    if (this.eventQueue.length === 0) return;

    const events = [...this.eventQueue];
    this.eventQueue = [];

    try {
      // Send each event individually to match backend API
      for (const event of events) {
        await apiClient.post(`${this.baseUrl}/events`, {
          user_id: event.user_id,
          event_type: event.event_type,
          latitude: event.latitude,
          longitude: event.longitude,
          radius_km: event.radius_km,
          distance_km: event.distance_km,
          business_id: event.business_id,
          metadata: event.metadata,
        });
      }
    } catch (error) {
      console.error('[LocationAnalytics] Failed to flush events:', error);
      // Don't re-add events on failure to prevent infinite loops
      // The backend endpoint may not be implemented yet or may be failing
      // Events will be lost, but this prevents the app from crashing
    }
  }

  // ============================================
  // Event Tracking Methods
  // ============================================

  /**
   * Track location permission request
   */
  trackPermissionRequested(userId?: number): void {
    this.track({
      event_type: 'permission_requested',
      user_id: userId,
    });
  }

  /**
   * Track location permission granted
   */
  trackPermissionGranted(userId?: number, latitude?: number, longitude?: number): void {
    this.track({
      event_type: 'permission_granted',
      user_id: userId,
      latitude,
      longitude,
    });
  }

  /**
   * Track location permission denied
   */
  trackPermissionDenied(userId?: number): void {
    this.track({
      event_type: 'permission_denied',
      user_id: userId,
    });
  }

  /**
   * Track nearby business search
   */
  trackNearbySearch(
    userId: number | undefined,
    latitude: number,
    longitude: number,
    radiusKm: number,
    resultsCount: number
  ): void {
    this.track({
      event_type: 'nearby_search',
      user_id: userId,
      latitude,
      longitude,
      radius_km: radiusKm,
      metadata: { results_count: resultsCount },
    });
  }

  /**
   * Track distance filter usage
   */
  trackDistanceFilter(userId: number | undefined, radiusKm: number): void {
    this.track({
      event_type: 'distance_filter',
      user_id: userId,
      radius_km: radiusKm,
    });
  }

  /**
   * Track "Get Directions" click
   */
  trackDirectionsClick(
    userId: number | undefined,
    businessId: number,
    distanceKm?: number
  ): void {
    this.track({
      event_type: 'directions_clicked',
      user_id: userId,
      business_id: businessId,
      distance_km: distanceKm,
    });
  }

  /**
   * Track location-based booking/order
   */
  trackLocationBasedBooking(
    userId: number,
    businessId: number,
    distanceKm: number,
    latitude: number,
    longitude: number
  ): void {
    this.track({
      event_type: 'location_based_booking',
      user_id: userId,
      business_id: businessId,
      distance_km: distanceKm,
      latitude,
      longitude,
    });
  }

  // ============================================
  // Analytics Retrieval
  // ============================================

  /**
   * Get location analytics summary
   */
  async getSummary(startDate?: string, endDate?: string): Promise<LocationAnalyticsSummary> {
    try {
      const params: any = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const response = await apiClient.get<{ data: LocationAnalyticsSummary }>(
        `${this.baseUrl}/summary`,
        { params }
      );
      return response.data.data;
    } catch (error) {
      console.error('[LocationAnalytics] Failed to fetch summary:', error);
      throw error;
    }
  }

  /**
   * Get permission acceptance rate
   */
  async getPermissionAcceptanceRate(): Promise<number> {
    try {
      const summary = await this.getSummary();
      return summary.permission_acceptance_rate;
    } catch (error) {
      console.error('[LocationAnalytics] Failed to fetch acceptance rate:', error);
      return 0;
    }
  }

  /**
   * Get conversion by distance ranges
   */
  async getConversionByDistance(): Promise<Array<{ distance_range: string; bookings: number; conversion_rate: number }>> {
    try {
      const summary = await this.getSummary();
      return summary.conversion_by_distance;
    } catch (error) {
      console.error('[LocationAnalytics] Failed to fetch conversion by distance:', error);
      return [];
    }
  }

  /**
   * Get top search locations (heatmap data)
   */
  async getTopSearchLocations(): Promise<Array<{ latitude: number; longitude: number; count: number }>> {
    try {
      const summary = await this.getSummary();
      return summary.top_search_locations;
    } catch (error) {
      console.error('[LocationAnalytics] Failed to fetch top search locations:', error);
      return [];
    }
  }
}

export const locationAnalyticsService = new LocationAnalyticsService();

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    locationAnalyticsService.flush();
    locationAnalyticsService.stopAutoFlush();
  });
}

