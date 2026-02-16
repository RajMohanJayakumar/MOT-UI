/**
 * Native HTTP Client
 * 
 * A React Native specific HTTP client that:
 * - Uses Bearer token authentication (from secure storage)
 * - Handles token refresh automatically
 * - Works without cookies (mobile apps can't use httpOnly cookies)
 */

import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosError,
  InternalAxiosRequestConfig,
} from 'axios';

// Token provider interface - allows injecting token storage
export interface TokenProvider {
  getAccessToken(): Promise<string | null>;
  getRefreshToken(): Promise<string | null>;
  setTokens(accessToken: string, refreshToken: string): Promise<void>;
  clearTokens(): Promise<void>;
}

export interface NativeApiClientConfig extends AxiosRequestConfig {
  tokenProvider?: TokenProvider;
  onTokenRefreshFailed?: () => void;
}

export interface HttpError {
  message: string;
  code?: string;
  status?: number;
  details?: any;
  originalError?: any;
}

class NativeHttpClient {
  private client: AxiosInstance;
  private tokenProvider?: TokenProvider;
  private onTokenRefreshFailed?: () => void;
  private isRefreshing = false;
  private refreshQueue: Array<{
    resolve: (token: string) => void;
    reject: (error: any) => void;
  }> = [];

  constructor(baseURL: string, config?: NativeApiClientConfig) {
    this.tokenProvider = config?.tokenProvider;
    this.onTokenRefreshFailed = config?.onTokenRefreshFailed;

    this.client = axios.create({
      baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
      ...config,
    });

    this.setupInterceptors();
  }

  setTokenProvider(provider: TokenProvider) {
    this.tokenProvider = provider;
  }

  private setupInterceptors() {
    // Request interceptor - add auth token
    this.client.interceptors.request.use(
      async (config) => {
        if (this.tokenProvider) {
          const token = await this.tokenProvider.getAccessToken();
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor - handle token refresh
    this.client.interceptors.response.use(
      (response) => {
        // Transform backend wrapper format
        if (response.data && typeof response.data.is_error !== 'undefined') {
          if (!response.data.is_error && response.data.data !== undefined) {
            response.data = response.data.data;
          }
        }
        return response;
      },
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        // Handle 401 - try token refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
          if (this.isRefreshing) {
            // Wait for ongoing refresh
            return new Promise((resolve, reject) => {
              this.refreshQueue.push({ resolve, reject });
            }).then((token) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return this.client(originalRequest);
            });
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          try {
            const newToken = await this.refreshTokens();
            this.processQueue(null, newToken);
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return this.client(originalRequest);
          } catch (refreshError) {
            this.processQueue(refreshError, null);
            this.onTokenRefreshFailed?.();
            return Promise.reject(refreshError);
          } finally {
            this.isRefreshing = false;
          }
        }

        return Promise.reject(this.formatError(error));
      }
    );
  }

  private async refreshTokens(): Promise<string> {
    if (!this.tokenProvider) {
      throw new Error('No token provider configured');
    }

    const refreshToken = await this.tokenProvider.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await axios.post(
      `${this.client.defaults.baseURL}/auth/refresh`,
      {},
      {
        headers: {
          Authorization: `Bearer ${refreshToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = response.data?.data || response.data;
    await this.tokenProvider.setTokens(data.access_token, data.refresh_token);
    return data.access_token;
  }

  private processQueue(error: any, token: string | null) {
    this.refreshQueue.forEach(({ resolve, reject }) => {
      if (error) {
        reject(error);
      } else if (token) {
        resolve(token);
      }
    });
    this.refreshQueue = [];
  }

  private formatError(error: AxiosError): HttpError {
    const httpError: HttpError = {
      message: 'An unexpected error occurred',
      status: error.response?.status,
      originalError: error,
    };

    if (error.response) {
      const data = error.response.data as any;
      httpError.message = data?.message || data?.error || error.message;
      httpError.code = data?.code;
      httpError.details = data?.details;
    } else if (error.request) {
      httpError.message = 'No response from server. Please check your connection.';
    } else {
      httpError.message = error.message;
    }

    return httpError;
  }

  // HTTP Methods
  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.patch<T>(url, data, config);
    return response.data;
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }

  getClient(): AxiosInstance {
    return this.client;
  }
}

export function createNativeApiClient(baseURL: string, config?: NativeApiClientConfig) {
  return new NativeHttpClient(baseURL, config);
}

// Default instance (configure with setTokenProvider before use)
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';
export const nativeApiClient = new NativeHttpClient(API_BASE_URL);

export default NativeHttpClient;

