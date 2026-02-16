/**
 * Distance Alert Service
 * Background geolocation tracking to notify when user is near favorite businesses
 */

import { geolocationService, LocationData } from './geolocation.service';
import { pushNotificationService } from './push-notification.service';

// ============================================
// Types
// ============================================

export interface FavoriteBusiness {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
  category?: string;
}

export interface DistanceAlertConfig {
  enabled: boolean;
  radiusMeters: number; // Alert when within this distance
  checkIntervalMs: number; // How often to check location
  businesses: FavoriteBusiness[];
}

export interface DistanceAlert {
  businessId: number;
  businessName: string;
  distanceMeters: number;
  timestamp: number;
}

// ============================================
// Service
// ============================================

class DistanceAlertService {
  private watchId: number | null = null;
  private config: DistanceAlertConfig = {
    enabled: false,
    radiusMeters: 500, // Default: 500 meters
    checkIntervalMs: 60000, // Default: 1 minute
    businesses: [],
  };
  private lastAlerts: Map<number, number> = new Map(); // businessId -> timestamp
  private alertCooldownMs = 3600000; // 1 hour cooldown between alerts for same business

  /**
   * Check if background geolocation is supported
   */
  isSupported(): boolean {
    return 'geolocation' in navigator && 'permissions' in navigator;
  }

  /**
   * Start distance alerts
   */
  async start(businesses: FavoriteBusiness[], radiusMeters: number = 500): Promise<boolean> {
    if (!this.isSupported()) {
      console.warn('[DistanceAlert] Geolocation not supported');
      return false;
    }

    try {
      // Request location permission
      const permission = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
      
      if (permission.state === 'denied') {
        console.warn('[DistanceAlert] Location permission denied');
        return false;
      }

      // Update config
      this.config = {
        enabled: true,
        radiusMeters,
        checkIntervalMs: 60000,
        businesses,
      };

      // Start watching position
      this.watchId = geolocationService.watchPosition(
        (position) => this.handlePositionUpdate(position),
        (error) => console.error('[DistanceAlert] Position error:', error),
        {
          enableHighAccuracy: false, // Use low accuracy to save battery
          maximumAge: 30000, // 30 seconds
          timeout: 10000,
        }
      );

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Stop distance alerts
   */
  stop(): void {
    if (this.watchId !== null) {
      geolocationService.clearWatch(this.watchId);
      this.watchId = null;
    }

    this.config.enabled = false;
  }

  /**
   * Update favorite businesses
   */
  updateBusinesses(businesses: FavoriteBusiness[]): void {
    this.config.businesses = businesses;
  }

  /**
   * Update alert radius
   */
  updateRadius(radiusMeters: number): void {
    this.config.radiusMeters = radiusMeters;
  }

  /**
   * Get current config
   */
  getConfig(): DistanceAlertConfig {
    return { ...this.config };
  }

  /**
   * Handle position update
   */
  private handlePositionUpdate(position: LocationData): void {
    if (!this.config.enabled) return;

    const userLat = position.latitude;
    const userLon = position.longitude;

    // Check distance to each favorite business
    for (const business of this.config.businesses) {
      const distance = geolocationService.calculateDistance(
        userLat,
        userLon,
        business.latitude,
        business.longitude
      );

      const distanceMeters = distance * 1000; // Convert km to meters

      // Check if within alert radius
      if (distanceMeters <= this.config.radiusMeters) {
        this.triggerAlert(business, distanceMeters);
      }
    }
  }

  /**
   * Trigger distance alert
   */
  private async triggerAlert(business: FavoriteBusiness, distanceMeters: number): Promise<void> {
    const now = Date.now();
    const lastAlert = this.lastAlerts.get(business.id);

    // Check cooldown
    if (lastAlert && now - lastAlert < this.alertCooldownMs) {
      return; // Skip if alerted recently
    }

    // Update last alert time
    this.lastAlerts.set(business.id, now);

    // Format distance
    const distanceText = distanceMeters < 100
      ? 'very close to'
      : `${Math.round(distanceMeters)}m from`;

    // Show notification
    try {
      await pushNotificationService.showNotification({
        title: `You're near ${business.name}!`,
        body: `You're ${distanceText} ${business.name}. ${business.category ? `Great ${business.category} nearby!` : 'Check it out!'}`,
        icon: '/icons/icon-192x192.png',
        tag: `distance-alert-${business.id}`,
        requireInteraction: false,
        data: {
          type: 'distance_alert',
          businessId: business.id,
          businessName: business.name,
          distance: distanceMeters,
          url: `/customer/business/${business.id}`,
        },
      });
    } catch {
      // Failed to show notification - ignore
    }
  }

  /**
   * Clear alert history
   */
  clearAlertHistory(): void {
    this.lastAlerts.clear();
  }

  /**
   * Get alert history
   */
  getAlertHistory(): DistanceAlert[] {
    const alerts: DistanceAlert[] = [];
    
    this.lastAlerts.forEach((timestamp, businessId) => {
      const business = this.config.businesses.find(b => b.id === businessId);
      if (business) {
        alerts.push({
          businessId,
          businessName: business.name,
          distanceMeters: 0, // Historical distance not tracked
          timestamp,
        });
      }
    });

    return alerts.sort((a, b) => b.timestamp - a.timestamp);
  }

  /**
   * Save config to localStorage
   */
  saveConfig(): void {
    try {
      localStorage.setItem('distance_alert_config', JSON.stringify({
        enabled: this.config.enabled,
        radiusMeters: this.config.radiusMeters,
        checkIntervalMs: this.config.checkIntervalMs,
      }));
    } catch (error) {
      console.error('[DistanceAlert] Failed to save config:', error);
    }
  }

  /**
   * Load config from localStorage
   */
  loadConfig(): void {
    try {
      const saved = localStorage.getItem('distance_alert_config');
      if (saved) {
        const config = JSON.parse(saved);
        this.config.radiusMeters = config.radiusMeters || 500;
        this.config.checkIntervalMs = config.checkIntervalMs || 60000;
      }
    } catch (error) {
      console.error('[DistanceAlert] Failed to load config:', error);
    }
  }
}

export const distanceAlertService = new DistanceAlertService();

// Load config on initialization
if (typeof window !== 'undefined') {
  distanceAlertService.loadConfig();
}

