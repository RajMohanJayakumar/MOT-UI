/**
 * Google Maps Service
 * Handles Google Maps API interactions: geocoding, reverse geocoding, places autocomplete
 * Framework-agnostic - works with plain HTTP requests
 */

// Declare google namespace for TypeScript (Google Maps API types)
// eslint-disable-next-line no-var
declare var google: {
  maps: {
    places: {
      AutocompleteService: new () => {
        getPlacePredictions: (
          _request: { input: string; types?: string[]; componentRestrictions?: { country: string | string[] } },
          _callback: (_predictions: PlacePrediction[] | null, _status: string) => void
        ) => void;
      };
      PlacesService: new (_attrContainer: HTMLDivElement) => {
        getDetails: (
          _request: { placeId: string; fields: string[] },
          _callback: (_place: PlaceDetails | null, _status: string) => void
        ) => void;
      };
      PlacesServiceStatus: {
        OK: string;
        ZERO_RESULTS: string;
      };
    };
    Geocoder: new () => {
      geocode: (
        _request: { address?: string; location?: { lat: number; lng: number } },
        _callback: (_results: GeocodingResult[] | null, _status: string) => void
      ) => void;
    };
    GeocoderStatus: {
      OK: string;
      ZERO_RESULTS: string;
    };
  };
};

// ============================================
// Types
// ============================================

export interface PlacePrediction {
  place_id: string;
  description: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
  types: string[];
}

export interface PlaceDetails {
  place_id: string;
  formatted_address: string;
  name?: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  address_components: AddressComponent[];
}

export interface AddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

export interface ParsedAddress {
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  latitude: number;
  longitude: number;
}

export interface GeocodingResult {
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  address_components: AddressComponent[];
  place_id: string;
}

// ============================================
// Service
// ============================================

class GoogleMapsService {
  private apiKey: string | null = null;
  private isLoaded = false;
  private loadPromise: Promise<void> | null = null;

  /**
   * Initialize the service with API key
   */
  initialize(apiKey: string): void {
    this.apiKey = apiKey;
  }

  /**
   * Load Google Maps script dynamically
   */
  async loadScript(): Promise<void> {
    if (this.isLoaded) return;
    if (this.loadPromise) return this.loadPromise;

    if (!this.apiKey) {
      throw new Error('Google Maps API key not set. Call initialize() first.');
    }

    this.loadPromise = new Promise((resolve, reject) => {
      // Check if already loaded
      if (typeof google !== 'undefined' && google.maps) {
        this.isLoaded = true;
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${this.apiKey}&libraries=places`;
      script.async = true;
      script.defer = true;

      script.onload = () => {
        this.isLoaded = true;
        resolve();
      };

      script.onerror = () => {
        reject(new Error('Failed to load Google Maps script'));
      };

      document.head.appendChild(script);
    });

    return this.loadPromise;
  }

  /**
   * Check if script is loaded
   */
  isScriptLoaded(): boolean {
    return this.isLoaded && typeof google !== 'undefined' && !!google.maps;
  }

  /**
   * Get autocomplete predictions for an address query
   */
  async getPlacePredictions(
    input: string,
    options?: {
      types?: string[];
      componentRestrictions?: { country: string | string[] };
    }
  ): Promise<PlacePrediction[]> {
    await this.loadScript();

    return new Promise((resolve, reject) => {
      const service = new google.maps.places.AutocompleteService();

      service.getPlacePredictions(
        {
          input,
          types: options?.types || ['address'],
          componentRestrictions: options?.componentRestrictions,
        },
        (predictions: any[] | null, status: any) => {
          if (status === google.maps.places.PlacesServiceStatus.OK && predictions) {
            resolve(
              predictions.map((p: any) => ({
                place_id: p.place_id,
                description: p.description,
                structured_formatting: {
                  main_text: p.structured_formatting.main_text,
                  secondary_text: p.structured_formatting.secondary_text || '',
                },
                types: p.types,
              }))
            );
          } else if (status === google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
            resolve([]);
          } else {
            reject(new Error(`Places API error: ${status}`));
          }
        }
      );
    });
  }

  /**
   * Get place details by place_id
   */
  async getPlaceDetails(placeId: string): Promise<PlaceDetails> {
    await this.loadScript();

    return new Promise((resolve, reject) => {
      // Create a temporary div for PlacesService (required by Google API)
      const tempDiv = document.createElement('div');
      const service = new google.maps.places.PlacesService(tempDiv);

      service.getDetails(
        {
          placeId,
          fields: ['place_id', 'formatted_address', 'name', 'geometry', 'address_components'],
        },
        (place: any, status: any) => {
          if (status === google.maps.places.PlacesServiceStatus.OK && place) {
            resolve({
              place_id: place.place_id || placeId,
              formatted_address: place.formatted_address || '',
              name: place.name,
              geometry: {
                location: {
                  lat: place.geometry?.location?.lat() || 0,
                  lng: place.geometry?.location?.lng() || 0,
                },
              },
              address_components: (place.address_components || []).map((c: any) => ({
                long_name: c.long_name,
                short_name: c.short_name,
                types: c.types,
              })),
            });
          } else {
            reject(new Error(`Place details API error: ${status}`));
          }
        }
      );
    });
  }

  /**
   * Geocode an address string to coordinates
   */
  async geocodeAddress(address: string): Promise<GeocodingResult | null> {
    await this.loadScript();

    return new Promise((resolve, reject) => {
      const geocoder = new google.maps.Geocoder();

      geocoder.geocode({ address }, (results: any[] | null, status: any) => {
        if (status === google.maps.GeocoderStatus.OK && results && results[0]) {
          const result = results[0];
          resolve({
            formatted_address: result.formatted_address,
            geometry: {
              location: {
                lat: result.geometry.location.lat(),
                lng: result.geometry.location.lng(),
              },
            },
            address_components: result.address_components.map((c: any) => ({
              long_name: c.long_name,
              short_name: c.short_name,
              types: c.types,
            })),
            place_id: result.place_id,
          });
        } else if (status === google.maps.GeocoderStatus.ZERO_RESULTS) {
          resolve(null);
        } else {
          reject(new Error(`Geocoding API error: ${status}`));
        }
      });
    });
  }

  /**
   * Reverse geocode coordinates to address
   */
  async reverseGeocode(lat: number, lng: number): Promise<GeocodingResult | null> {
    await this.loadScript();

    return new Promise((resolve, reject) => {
      const geocoder = new google.maps.Geocoder();

      geocoder.geocode({ location: { lat, lng } }, (results: any[] | null, status: any) => {
        if (status === google.maps.GeocoderStatus.OK && results && results[0]) {
          const result = results[0];
          resolve({
            formatted_address: result.formatted_address,
            geometry: {
              location: { lat, lng },
            },
            address_components: result.address_components.map((c: any) => ({
              long_name: c.long_name,
              short_name: c.short_name,
              types: c.types,
            })),
            place_id: result.place_id,
          });
        } else if (status === google.maps.GeocoderStatus.ZERO_RESULTS) {
          resolve(null);
        } else {
          reject(new Error(`Reverse geocoding API error: ${status}`));
        }
      });
    });
  }

  /**
   * Parse address components into a structured address
   */
  parseAddressComponents(components: AddressComponent[], lat: number, lng: number): ParsedAddress {
    const getComponent = (types: string[]): string => {
      for (const type of types) {
        const comp = components.find((c) => c.types.includes(type));
        if (comp) return comp.long_name;
      }
      return '';
    };

    const streetNumber = getComponent(['street_number']);
    const route = getComponent(['route']);
    const sublocality = getComponent(['sublocality', 'sublocality_level_1']);

    return {
      address_line1: [streetNumber, route].filter(Boolean).join(' ') || sublocality,
      address_line2: sublocality && route ? sublocality : '',
      city: getComponent(['locality', 'administrative_area_level_2']),
      state: getComponent(['administrative_area_level_1']),
      country: getComponent(['country']),
      zip_code: getComponent(['postal_code']),
      latitude: lat,
      longitude: lng,
    };
  }

  /**
   * Get parsed address from place_id
   */
  async getParsedAddressFromPlaceId(placeId: string): Promise<ParsedAddress> {
    const details = await this.getPlaceDetails(placeId);
    return this.parseAddressComponents(
      details.address_components,
      details.geometry.location.lat,
      details.geometry.location.lng
    );
  }

  /**
   * Get API key (for map components)
   */
  getApiKey(): string | null {
    return this.apiKey;
  }
}

// Export singleton instance
export const googleMapsService = new GoogleMapsService();
