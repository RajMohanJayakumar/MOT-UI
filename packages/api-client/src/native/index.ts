/**
 * Native API Client Module
 *
 * React Native specific API client that uses Bearer tokens from secure storage
 * instead of httpOnly cookies.
 *
 * USAGE:
 * In your React Native app's initialization (e.g., _layout.tsx):
 *
 * ```typescript
 * import { initializeNativeClient } from '@mot/api-client/native';
 * initializeNativeClient();
 * ```
 *
 * Then you can use the shared services:
 * ```typescript
 * import { orderService } from '@mot/api-client';
 * const orders = await orderService.getBusinessOrders(businessId);
 * ```
 */

export { createNativeApiClient, nativeApiClient } from './native-http-client';
export type { NativeApiClientConfig, TokenProvider } from './native-http-client';

// Re-export the setHttpClient for native apps
import { setHttpClient } from '../core';
import { nativeApiClient } from './native-http-client';

/**
 * Initialize the native HTTP client for React Native apps.
 * Call this once at app startup to use native authentication (Bearer tokens).
 *
 * This allows all shared services (orderService, menuService, etc.) to work
 * with the native client instead of the web client.
 */
export function initializeNativeClient(): void {
  setHttpClient(nativeApiClient);
}

// Re-export shared services for convenience
// These will use the native client after initializeNativeClient() is called
export { orderService, enhancedOrderService } from '../services/order.service';
export type { Order, OrderItem, CreateOrderRequest, UpdateOrderStatusRequest, OrderListParams, OrderStats } from '../services/order.service';

