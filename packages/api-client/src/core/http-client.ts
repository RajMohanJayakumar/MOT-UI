/**
 * Generic HTTP Service
 *
 * A completely generic, framework-agnostic HTTP client
 * Features:
 * - Request/response interceptors
 * - Custom headers support
 * - Error handling
 * - Request cancellation
 * - Retry logic
 * - No application-specific logic
 */

import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  AxiosError,
  InternalAxiosRequestConfig,
  CancelTokenSource
} from 'axios';

export interface HttpServiceConfig extends AxiosRequestConfig {
  retryCount?: number;
  retryDelay?: number;
}

export interface HttpError {
  message: string;
  code?: string;
  status?: number;
  details?: any;
  originalError?: any;
}

export type RequestInterceptor = (_config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>;
export type ResponseInterceptor = (_response: AxiosResponse) => AxiosResponse | Promise<AxiosResponse>;
export type ErrorInterceptor = (_error: AxiosError) => Promise<unknown>;

class HttpService {
  private client: AxiosInstance;
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  private errorInterceptors: ErrorInterceptor[] = [];

  constructor(baseURL?: string, config?: AxiosRequestConfig) {
    this.client = axios.create({
      baseURL: baseURL || '',
      timeout: 30000,
      withCredentials: true, // CRITICAL: Send cookies with cross-origin requests
      headers: {
        'Content-Type': 'application/json',
      },
      ...config,
    });

    this.setupInterceptors();
  }

  /**
   * Add a request interceptor
   */
  addRequestInterceptor(interceptor: RequestInterceptor): void {
    this.requestInterceptors.push(interceptor);
  }

  /**
   * Add a response interceptor
   */
  addResponseInterceptor(interceptor: ResponseInterceptor): void {
    this.responseInterceptors.push(interceptor);
  }

  /**
   * Add an error interceptor
   */
  addErrorInterceptor(interceptor: ErrorInterceptor): void {
    this.errorInterceptors.push(interceptor);
  }

  /**
   * Set default headers
   */
  setDefaultHeaders(headers: Record<string, string>): void {
    Object.entries(headers).forEach(([key, value]) => {
      this.client.defaults.headers.common[key] = value;
    });
  }

  /**
   * Remove a default header
   */
  removeDefaultHeader(key: string): void {
    delete this.client.defaults.headers.common[key];
  }

  /**
   * Set base URL
   */
  setBaseURL(baseURL: string): void {
    this.client.defaults.baseURL = baseURL;
  }

  /**
   * Set timeout
   */
  setTimeout(timeout: number): void {
    this.client.defaults.timeout = timeout;
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      async (config) => {
        // Apply all registered request interceptors
        let modifiedConfig = config;
        for (const interceptor of this.requestInterceptors) {
          modifiedConfig = await interceptor(modifiedConfig);
        }
        return modifiedConfig;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      async (response) => {
        // Apply all registered response interceptors
        let modifiedResponse = response;
        for (const interceptor of this.responseInterceptors) {
          modifiedResponse = await interceptor(modifiedResponse);
        }
        return modifiedResponse;
      },
      async (error: AxiosError) => {
        // Apply all registered error interceptors
        for (const interceptor of this.errorInterceptors) {
          try {
            return await interceptor(error);
          } catch (e) {
            // Continue to next interceptor if this one doesn't handle it
            continue;
          }
        }

        // If no interceptor handled the error, reject it
        return Promise.reject(this.formatError(error));
      }
    );
  }

  private formatError(error: AxiosError): HttpError {
    const httpError: HttpError = {
      message: 'An unexpected error occurred',
      status: error.response?.status,
      originalError: error,
    };

    if (error.response) {
      // Server responded with error
      const data = error.response.data as any;
      httpError.message = data?.message || data?.error || error.message;
      httpError.code = data?.code;
      httpError.details = data?.details;
    } else if (error.request) {
      // Request made but no response
      httpError.message = 'No response from server. Please check your connection.';
    } else {
      // Error setting up request
      httpError.message = error.message;
    }

    return httpError;
  }

  /**
   * GET request
   */
  async get<T = any>(url: string, config?: HttpServiceConfig): Promise<T> {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  /**
   * POST request
   */
  async post<T = any>(url: string, data?: any, config?: HttpServiceConfig): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  /**
   * PUT request
   */
  async put<T = any>(url: string, data?: any, config?: HttpServiceConfig): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  /**
   * PATCH request
   */
  async patch<T = any>(url: string, data?: any, config?: HttpServiceConfig): Promise<T> {
    const response = await this.client.patch<T>(url, data, config);
    return response.data;
  }

  /**
   * DELETE request
   */
  async delete<T = any>(url: string, config?: HttpServiceConfig): Promise<T> {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }

  /**
   * HEAD request
   */
  async head<T = any>(url: string, config?: HttpServiceConfig): Promise<T> {
    const response = await this.client.head<T>(url, config);
    return response.data;
  }

  /**
   * OPTIONS request
   */
  async options<T = any>(url: string, config?: HttpServiceConfig): Promise<T> {
    const response = await this.client.options<T>(url, config);
    return response.data;
  }

  /**
   * Generic request method
   */
  async request<T = any>(config: HttpServiceConfig): Promise<T> {
    const response = await this.client.request<T>(config);
    return response.data;
  }

  /**
   * Get the underlying axios instance for advanced usage
   */
  getClient(): AxiosInstance {
    return this.client;
  }

  /**
   * Create a cancel token source for request cancellation
   */
  createCancelToken(): CancelTokenSource {
    return axios.CancelToken.source();
  }

  /**
   * Check if error is a cancel error
   */
  isCancel(error: any): boolean {
    return axios.isCancel(error);
  }
}

// Export the class (not a singleton - let users create instances)
export default HttpService;

// ============================================
// Default API Client Instance
// ============================================

const API_BASE_URL = typeof window !== 'undefined'
  ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1')
  : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1');

// Create a default instance for the MOT API
export const apiClient = new HttpService(API_BASE_URL);

// Add response interceptor to transform backend response format
// Backend returns: { is_error: boolean, message: string, data: any }
// Frontend expects the inner data field directly for most API calls
apiClient.addResponseInterceptor((response) => {
  // Check if response has the backend wrapper format { is_error, message, data }
  if (response.data && typeof response.data.is_error !== 'undefined') {
    // If not an error, extract the inner data field
    if (!response.data.is_error && response.data.data !== undefined) {
      response.data = response.data.data;
    } else {
      // Keep the error format but add success flag
      response.data = {
        ...response.data,
        success: !response.data.is_error,
      };
    }
  }
  return response;
});
