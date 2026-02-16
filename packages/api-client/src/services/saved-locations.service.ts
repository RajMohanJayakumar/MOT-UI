/**
 * Saved Locations Service
 * Manages customer saved addresses (home, work, favorites)
 */

import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export interface SavedLocation {
  id: number;
  user_id: number;
  label: string; // 'home', 'work', 'favorite', or custom
  name?: string; // Optional custom name
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  latitude: number;
  longitude: number;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateSavedLocationRequest {
  label: string;
  name?: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  latitude: number;
  longitude: number;
  is_default?: boolean;
}

export interface UpdateSavedLocationRequest {
  label?: string;
  name?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  is_default?: boolean;
}

// ============================================
// Service
// ============================================

class SavedLocationsService {
  private readonly baseUrl = '/customer/addresses';

  /**
   * Get all saved locations for the current user
   */
  async getAll(): Promise<SavedLocation[]> {
    try {
      return apiClient.get<SavedLocation[]>(this.baseUrl);
    } catch (error) {
      console.error('[SavedLocations] Failed to fetch locations:', error);
      throw error;
    }
  }

  /**
   * Get a specific saved location by ID
   */
  async getById(id: number): Promise<SavedLocation> {
    try {
      return apiClient.get<SavedLocation>(`${this.baseUrl}/${id}`);
    } catch (error) {
      console.error('[SavedLocations] Failed to fetch location:', error);
      throw error;
    }
  }

  /**
   * Get default location
   */
  async getDefault(): Promise<SavedLocation | null> {
    try {
      const locations = await this.getAll();
      return locations.find(loc => loc.is_default) || null;
    } catch (error) {
      console.error('[SavedLocations] Failed to fetch default location:', error);
      return null;
    }
  }

  /**
   * Get location by label (home, work, etc.)
   */
  async getByLabel(label: string): Promise<SavedLocation | null> {
    try {
      const locations = await this.getAll();
      return locations.find(loc => loc.label.toLowerCase() === label.toLowerCase()) || null;
    } catch (error) {
      console.error('[SavedLocations] Failed to fetch location by label:', error);
      return null;
    }
  }

  /**
   * Create a new saved location
   */
  async create(data: CreateSavedLocationRequest): Promise<SavedLocation> {
    try {
      return apiClient.post<SavedLocation>(this.baseUrl, data);
    } catch (error) {
      console.error('[SavedLocations] Failed to create location:', error);
      throw error;
    }
  }

  /**
   * Update a saved location
   */
  async update(id: number, data: UpdateSavedLocationRequest): Promise<SavedLocation> {
    try {
      return apiClient.put<SavedLocation>(`${this.baseUrl}/${id}`, data);
    } catch (error) {
      console.error('[SavedLocations] Failed to update location:', error);
      throw error;
    }
  }

  /**
   * Delete a saved location
   */
  async delete(id: number): Promise<void> {
    try {
      await apiClient.delete(`${this.baseUrl}/${id}`);
    } catch (error) {
      console.error('[SavedLocations] Failed to delete location:', error);
      throw error;
    }
  }

  /**
   * Set a location as default
   */
  async setDefault(id: number): Promise<SavedLocation> {
    try {
      return apiClient.put<SavedLocation>(`${this.baseUrl}/${id}/default`, {});
    } catch (error) {
      console.error('[SavedLocations] Failed to set default location:', error);
      throw error;
    }
  }

  /**
   * Geocode an address to get coordinates
   * Uses browser Geocoding API or fallback to backend
   */
  async geocodeAddress(address: string): Promise<{ latitude: number; longitude: number } | null> {
    try {
      // Try browser Geocoding API first (if available)
      if ('geolocation' in navigator && 'Geocoder' in window) {
        // Note: Browser Geocoding API is limited, may need backend implementation
        console.warn('[SavedLocations] Browser Geocoding API not fully supported');
      }

      // Fallback to backend geocoding
      return apiClient.post<{ latitude: number; longitude: number }>(
        '/geocode',
        { address }
      );
    } catch (error) {
      console.error('[SavedLocations] Failed to geocode address:', error);
      return null;
    }
  }

  /**
   * Reverse geocode coordinates to get address
   */
  async reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
    try {
      const response = await apiClient.post<{ address: string }>(
        '/reverse-geocode',
        { latitude, longitude }
      );
      return response.address;
    } catch (error) {
      console.error('[SavedLocations] Failed to reverse geocode:', error);
      return null;
    }
  }

  /**
   * Save current location with a label
   */
  async saveCurrentLocation(
    latitude: number,
    longitude: number,
    label: string,
    name?: string
  ): Promise<SavedLocation> {
    try {
      // Get address from coordinates
      const address = await this.reverseGeocode(latitude, longitude);
      
      if (!address) {
        throw new Error('Failed to get address from coordinates');
      }

      // Parse address (simplified - may need better parsing)
      const parts = address.split(',').map(p => p.trim());
      
      return await this.create({
        label,
        name,
        address_line1: parts[0] || '',
        city: parts[1] || '',
        state: parts[2] || '',
        postal_code: '',
        country: parts[parts.length - 1] || 'India',
        latitude,
        longitude,
      });
    } catch (error) {
      console.error('[SavedLocations] Failed to save current location:', error);
      throw error;
    }
  }
}

export const savedLocationsService = new SavedLocationsService();

