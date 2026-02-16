/**
 * Geolocation Service
 * Handles browser geolocation API, permission management, and distance calculations
 */

// ============================================
// Types
// ============================================

export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number | null;
  altitudeAccuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
}

export interface LocationData extends Coordinates {
  timestamp: number;
}

export interface GeolocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}

export interface GeolocationPermission {
  state: 'granted' | 'denied' | 'prompt' | 'unsupported';
  error?: string;
}

// ============================================
// Constants
// ============================================

const EARTH_RADIUS_KM = 6371;
const LOCATION_CACHE_KEY = 'mot_user_location';
const LOCATION_CACHE_DURATION = 3600000; // 1 hour in milliseconds

const DEFAULT_OPTIONS: GeolocationOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 300000, // 5 minutes
};

// ============================================
// Service
// ============================================

class GeolocationService {
  private watchId: number | null = null;

  /**
   * Check if geolocation is supported
   */
  isSupported(): boolean {
    return 'geolocation' in navigator;
  }

  /**
   * Check permission status
   */
  async checkPermission(): Promise<GeolocationPermission> {
    if (!this.isSupported()) {
      return {
        state: 'unsupported',
        error: 'Geolocation is not supported by your browser',
      };
    }

    // Check if Permissions API is available
    if ('permissions' in navigator) {
      try {
        const result = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
        return { state: result.state as 'granted' | 'denied' | 'prompt' };
      } catch (err) {
        console.warn('[GeolocationService] Permissions API not available:', err);
      }
    }

    // Fallback: try to get cached location
    const cached = this.getCachedLocation();
    if (cached) {
      return { state: 'granted' };
    }

    return { state: 'prompt' };
  }

  /**
   * Get current position
   */
  async getCurrentPosition(options?: GeolocationOptions): Promise<LocationData> {
    if (!this.isSupported()) {
      throw new Error('Geolocation is not supported by your browser');
    }

    const opts = { ...DEFAULT_OPTIONS, ...options };

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const locationData: LocationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude,
            altitudeAccuracy: position.coords.altitudeAccuracy,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: position.timestamp,
          };

          // Cache the location
          this.cacheLocation(locationData);

          resolve(locationData);
        },
        (error) => {
          let errorMessage = 'Failed to get location';
          
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location permission denied. Please enable location access in your browser settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information is unavailable. Please check your device settings.';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out. Please try again.';
              break;
          }

          reject(new Error(errorMessage));
        },
        opts
      );
    });
  }

  /**
   * Watch position changes
   */
  watchPosition(
    onSuccess: (_location: LocationData) => void,
    onError?: (_error: Error) => void,
    options?: GeolocationOptions
  ): number {
    if (!this.isSupported()) {
      throw new Error('Geolocation is not supported by your browser');
    }

    const opts = { ...DEFAULT_OPTIONS, ...options };

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const locationData: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          altitude: position.coords.altitude,
          altitudeAccuracy: position.coords.altitudeAccuracy,
          heading: position.coords.heading,
          speed: position.coords.speed,
          timestamp: position.timestamp,
        };

        this.cacheLocation(locationData);
        onSuccess(locationData);
      },
      (error) => {
        if (onError) {
          onError(new Error(error.message));
        }
      },
      opts
    );

    return this.watchId;
  }

  /**
   * Stop watching position
   */
  clearWatch(watchId?: number): void {
    const id = watchId || this.watchId;
    if (id !== null) {
      navigator.geolocation.clearWatch(id);
      if (id === this.watchId) {
        this.watchId = null;
      }
    }
  }

  /**
   * Cache location to localStorage
   */
  private cacheLocation(location: LocationData): void {
    try {
      localStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(location));
    } catch (err) {
      console.warn('[GeolocationService] Failed to cache location:', err);
    }
  }

  /**
   * Get cached location from localStorage
   */
  getCachedLocation(): LocationData | null {
    try {
      const cached = localStorage.getItem(LOCATION_CACHE_KEY);
      if (!cached) return null;

      const location = JSON.parse(cached) as LocationData;

      // Check if cache is still valid
      const age = Date.now() - location.timestamp;
      if (age > LOCATION_CACHE_DURATION) {
        this.clearCache();
        return null;
      }

      return location;
    } catch (err) {
      console.warn('[GeolocationService] Failed to get cached location:', err);
      return null;
    }
  }

  /**
   * Clear cached location
   */
  clearCache(): void {
    try {
      localStorage.removeItem(LOCATION_CACHE_KEY);
    } catch (err) {
      console.warn('[GeolocationService] Failed to clear cache:', err);
    }
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   * Returns distance in kilometers
   */
  calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return EARTH_RADIUS_KM * c;
  }

  /**
   * Format distance for display
   */
  formatDistance(distanceKm: number): string {
    if (distanceKm < 1) {
      return `${Math.round(distanceKm * 1000)}m`;
    }
    return `${distanceKm.toFixed(1)}km`;
  }

  /**
   * Convert degrees to radians
   */
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Get location with fallback to cached
   */
  async getLocationWithFallback(options?: GeolocationOptions): Promise<LocationData> {
    try {
      return await this.getCurrentPosition(options);
    } catch (err) {
      console.warn('[GeolocationService] Failed to get current position, trying cache:', err);
      
      const cached = this.getCachedLocation();
      if (cached) {
        return cached;
      }

      throw err;
    }
  }

  /**
   * Request permission and get location
   */
  async requestPermissionAndGetLocation(options?: GeolocationOptions): Promise<LocationData> {
    const permission = await this.checkPermission();

    if (permission.state === 'unsupported') {
      throw new Error(permission.error || 'Geolocation not supported');
    }

    if (permission.state === 'denied') {
      throw new Error('Location permission denied. Please enable it in your browser settings.');
    }

    return this.getCurrentPosition(options);
  }
}

// Export singleton instance
export const geolocationService = new GeolocationService();

