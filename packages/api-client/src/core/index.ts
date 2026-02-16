export * from './http-client';
export * from './websocket-client';

// ============================================
// Shared HTTP Client Interface
// ============================================

import { AxiosRequestConfig } from 'axios';

/**
 * Platform-agnostic HTTP client interface
 * Both web (apiClient) and native (nativeApiClient) implement this interface
 */
export interface IHttpClient {
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>;
  put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>;
  patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>;
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
}

// Re-export the web client
import { apiClient } from './http-client';
export { apiClient };

// Global client reference that can be swapped for different platforms
let _currentClient: IHttpClient = apiClient;

/**
 * Get the current HTTP client (web or native)
 */
export function getHttpClient(): IHttpClient {
  return _currentClient;
}

/**
 * Set the HTTP client for the current platform
 * Call this at app initialization to set the native client for React Native apps
 */
export function setHttpClient(client: IHttpClient): void {
  _currentClient = client;
}

