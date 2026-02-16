/**
 * Push Notification Service
 * Handles browser push notifications for nearby offers and updates
 */

import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface NotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  data?: any;
  tag?: string;
  requireInteraction?: boolean;
}

export type NotificationPermission = 'granted' | 'denied' | 'default';

// ============================================
// Service
// ============================================

class PushNotificationService {
  private registration: ServiceWorkerRegistration | null = null;
  private subscription: PushSubscription | null = null;

  /**
   * Check if push notifications are supported
   */
  isSupported(): boolean {
    return (
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    );
  }

  /**
   * Get current notification permission
   */
  getPermission(): NotificationPermission {
    if (!this.isSupported()) return 'denied';
    return Notification.permission as NotificationPermission;
  }

  /**
   * Request notification permission
   */
  async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) {
      console.warn('[PushNotification] Push notifications not supported');
      return 'denied';
    }

    try {
      const permission = await Notification.requestPermission();
      return permission as NotificationPermission;
    } catch (error) {
      console.error('[PushNotification] Failed to request permission:', error);
      return 'denied';
    }
  }

  /**
   * Register service worker
   */
  async registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
    if (!this.isSupported()) return null;

    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });

      this.registration = registration;
      return registration;
    } catch {
      return null;
    }
  }

  /**
   * Subscribe to push notifications
   */
  async subscribe(userId: number): Promise<PushSubscription | null> {
    if (!this.isSupported()) return null;

    try {
      // Ensure service worker is registered
      if (!this.registration) {
        this.registration = await this.registerServiceWorker();
      }

      if (!this.registration) {
        throw new Error('Service worker registration failed');
      }

      // Check permission
      const permission = this.getPermission();
      if (permission !== 'granted') {
        const newPermission = await this.requestPermission();
        if (newPermission !== 'granted') {
          throw new Error('Notification permission denied');
        }
      }

      // Subscribe to push
      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ''
        ),
      });

      this.subscription = subscription;

      // Send subscription to backend
      await this.sendSubscriptionToBackend(userId, subscription);

      return subscription;
    } catch {
      return null;
    }
  }

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribe(): Promise<boolean> {
    try {
      if (this.subscription) {
        await this.subscription.unsubscribe();
        this.subscription = null;
        
        // Notify backend
        await apiClient.delete('/notifications/push/unsubscribe');
        
        return true;
      }
      return false;
    } catch (error) {
      console.error('[PushNotification] Failed to unsubscribe:', error);
      return false;
    }
  }

  /**
   * Get current subscription
   */
  async getSubscription(): Promise<PushSubscription | null> {
    if (!this.registration) {
      this.registration = await navigator.serviceWorker.ready;
    }

    if (!this.registration) return null;

    try {
      const subscription = await this.registration.pushManager.getSubscription();
      this.subscription = subscription;
      return subscription;
    } catch (error) {
      console.error('[PushNotification] Failed to get subscription:', error);
      return null;
    }
  }

  /**
   * Send subscription to backend
   */
  private async sendSubscriptionToBackend(
    userId: number,
    subscription: PushSubscription
  ): Promise<void> {
    const subscriptionData: PushSubscriptionData = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: this.arrayBufferToBase64(subscription.getKey('p256dh')),
        auth: this.arrayBufferToBase64(subscription.getKey('auth')),
      },
    };

    await apiClient.post('/notifications/push/subscribe', {
      user_id: userId,
      subscription: subscriptionData,
    });
  }

  /**
   * Show local notification (for testing)
   */
  async showNotification(payload: NotificationPayload): Promise<void> {
    if (!this.registration) {
      console.warn('[PushNotification] No service worker registration');
      return;
    }

    try {
      await this.registration.showNotification(payload.title, {
        body: payload.body,
        icon: payload.icon || '/icons/icon-192x192.png',
        badge: payload.badge || '/icons/badge-72x72.png',
        data: payload.data,
        tag: payload.tag,
        requireInteraction: payload.requireInteraction || false,
      });
    } catch (error) {
      console.error('[PushNotification] Failed to show notification:', error);
    }
  }

  /**
   * Subscribe to nearby offers
   */
  async subscribeToNearbyOffers(
    userId: number,
    latitude: number,
    longitude: number,
    radiusKm: number = 5
  ): Promise<void> {
    await apiClient.post('/notifications/nearby-offers/subscribe', {
      user_id: userId,
      latitude,
      longitude,
      radius_km: radiusKm,
    });
  }

  /**
   * Unsubscribe from nearby offers
   */
  async unsubscribeFromNearbyOffers(userId: number): Promise<void> {
    await apiClient.post('/notifications/nearby-offers/unsubscribe', {
      user_id: userId,
    });
  }

  // ============================================
  // Utility Methods
  // ============================================

  /**
   * Convert URL-safe base64 to Uint8Array
   */
  private urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const buffer = new ArrayBuffer(rawData.length);
    const outputArray = new Uint8Array(buffer);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }

    return outputArray;
  }

  /**
   * Convert ArrayBuffer to base64
   */
  private arrayBufferToBase64(buffer: ArrayBuffer | null): string {
    if (!buffer) return '';
    
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }
}

export const pushNotificationService = new PushNotificationService();

