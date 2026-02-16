/**
 * Application-Specific API Service
 * 
 * This wraps the generic HttpService with application-specific logic:
 * - Authentication (JWT tokens)
 * - Token refresh
 * - Business-scoped requests
 * - Error handling
 * - Redirects
 */

import HttpService, { HttpServiceConfig } from './http.service';
import { useAuthStore } from '@/store/auth.store';
import { InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

class ApiService {
  private http: HttpService;

  constructor() {
    // Create HTTP service instance with base URL
    this.http = new HttpService(API_BASE_URL);

    // Setup application-specific interceptors
    this.setupAuthInterceptor();
    this.setupTokenRefreshInterceptor();
  }

  /**
   * Setup authentication interceptor
   * Automatically adds JWT token to requests
   */
  private setupAuthInterceptor() {
    this.http.addRequestInterceptor((config: InternalAxiosRequestConfig) => {
      // Skip auth for certain requests
      const skipAuth = (config as any).skipAuth;
      if (skipAuth) {
        return config;
      }

      // NOTE: Tokens are stored in httpOnly cookies, not in the auth store
      // The browser automatically sends cookies with requests
      // No need to add Authorization header manually

      return config;
    });
  }

  /**
   * Setup token refresh interceptor
   * Automatically refreshes token on 401 errors
   *
   * NOTE: Tokens are in httpOnly cookies, so the browser handles sending them automatically.
   * If we get a 401, it means the token is invalid/expired and we should logout.
   */
  private setupTokenRefreshInterceptor() {
    this.http.addErrorInterceptor(async (error: any) => {
      // Handle 401 Unauthorized - Token expired or invalid
      if (error.response?.status === 401) {
        // Clear auth state
        useAuthStore.getState().clearAuth();

        // Redirect to login
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/auth/login')) {
          window.location.href = '/auth/login';
        }
      }

      // If not handled, throw the error
      throw error;
    });
  }

  /**
   * GET request
   */
  async get<T = any>(url: string, config?: HttpServiceConfig): Promise<T> {
    return this.http.get<T>(url, config);
  }

  /**
   * POST request
   */
  async post<T = any>(url: string, data?: any, config?: HttpServiceConfig): Promise<T> {
    return this.http.post<T>(url, data, config);
  }

  /**
   * PUT request
   */
  async put<T = any>(url: string, data?: any, config?: HttpServiceConfig): Promise<T> {
    return this.http.put<T>(url, data, config);
  }

  /**
   * PATCH request
   */
  async patch<T = any>(url: string, data?: any, config?: HttpServiceConfig): Promise<T> {
    return this.http.patch<T>(url, data, config);
  }

  /**
   * DELETE request
   */
  async delete<T = any>(url: string, config?: HttpServiceConfig): Promise<T> {
    return this.http.delete<T>(url, config);
  }

  /**
   * Business-scoped GET request
   * Automatically includes business_id in the URL path
   * Uses /biz/ prefix to avoid backend route conflicts
   */
  async getForBusiness<T = any>(
    businessId: number | string,
    endpoint: string,
    config?: HttpServiceConfig
  ): Promise<T> {
    const url = `/biz/${businessId}${endpoint}`;
    return this.get<T>(url, config);
  }

  /**
   * Business-scoped POST request
   * Using /biz/ prefix to match backend route structure
   */
  async postForBusiness<T = any>(
    businessId: number | string,
    endpoint: string,
    data?: any,
    config?: HttpServiceConfig
  ): Promise<T> {
    const url = `/biz/${businessId}${endpoint}`;
    return this.post<T>(url, data, config);
  }

  /**
   * Business-scoped PUT request
   * Using /biz/ prefix to match backend route structure
   */
  async putForBusiness<T = any>(
    businessId: number | string,
    endpoint: string,
    data?: any,
    config?: HttpServiceConfig
  ): Promise<T> {
    const url = `/biz/${businessId}${endpoint}`;
    return this.put<T>(url, data, config);
  }

  /**
   * Business-scoped PATCH request
   * Using /biz/ prefix to match backend route structure
   */
  async patchForBusiness<T = any>(
    businessId: number | string,
    endpoint: string,
    data?: any,
    config?: HttpServiceConfig
  ): Promise<T> {
    const url = `/biz/${businessId}${endpoint}`;
    return this.patch<T>(url, data, config);
  }

  /**
   * Business-scoped DELETE request
   * Using /biz/ prefix to match backend route structure
   */
  async deleteForBusiness<T = any>(
    businessId: number | string,
    endpoint: string,
    config?: HttpServiceConfig
  ): Promise<T> {
    const url = `/biz/${businessId}${endpoint}`;
    return this.delete<T>(url, config);
  }

  /**
   * Upload file
   */
  async uploadFile<T = any>(
    url: string,
    file: File,
    fieldName: string = 'file',
    additionalData?: Record<string, any>
  ): Promise<T> {
    const formData = new FormData();
    formData.append(fieldName, file);

    if (additionalData) {
      Object.entries(additionalData).forEach(([key, value]) => {
        formData.append(key, typeof value === 'object' ? JSON.stringify(value) : value);
      });
    }

    return this.post<T>(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }

  /**
   * Get data for multiple businesses (for comparison)
   */
  async getForMultipleBusinesses<T = any>(
    businessIds: number[],
    endpoint: string,
    config?: HttpServiceConfig
  ): Promise<T[]> {
    const requests = businessIds.map(id => 
      this.getForBusiness<T>(id, endpoint, config)
    );
    return Promise.all(requests);
  }

  /**
   * Get the underlying HTTP service for advanced usage
   */
  getHttpService(): HttpService {
    return this.http;
  }
}

// Export singleton instance
export const apiService = new ApiService();

// Export default for convenience
export default apiService;

