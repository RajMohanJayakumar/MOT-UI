/**
 * WebSocket Subscription Helpers
 * High-level subscription APIs for common use cases
 *
 * This file provides convenient subscription methods for:
 * - Queue updates
 * - Order tracking
 * - Appointment notifications
 * - Business analytics
 * - Admin alerts
 *
 * Each subscription automatically handles room joining/leaving
 */

import { getNativeWebSocketService, WS_EVENTS } from './websocket-native.service';
import { SoundType } from './process-stage.service';

// ============================================================================
// Type Definitions
// ============================================================================

export interface QueueUpdate {
  queueId: number;
  position: number;
  estimatedWaitTime: number;
  status: 'waiting' | 'ready' | 'called' | 'completed' | 'cancelled';
  customerId: number;
  businessId: number;
  branchId: number;
}

export interface OrderUpdate {
  orderId: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  estimatedTime?: number;
  message?: string;
  customerId: number;
  businessId: number;
  branchId: number;
}

export interface AppointmentUpdate {
  appointmentId: number;
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  startTime: string;
  endTime: string;
  message?: string;
  customerId: number;
  businessId: number;
  branchId: number;
  staffId?: number;
}

export interface NotificationData {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
  userId: number;
  actionUrl?: string;
  metadata?: Record<string, any>;
}

export interface BusinessStats {
  businessId: number;
  branchId?: number;
  todayOrders: number;
  todayRevenue: number;
  activeOrders: number;
  queueLength: number;
  upcomingAppointments: number;
  timestamp: string;
}

export interface AdminAlert {
  id: number;
  type: 'business_pending' | 'business_approved' | 'business_rejected' | 'system_alert';
  title: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface ActivityUpdate {
  activityId: number;
  activityType: 'queue' | 'order' | 'service' | 'waitlist' | 'booking' | 'ticket' | 'payment' | 'document' | 'message';
  eventType: 'stage_changed' | 'position_updated' | 'called' | 'completed' | 'cancelled';
  fromStageId?: number;
  toStageId?: number;
  fromStageName?: string;
  toStageName?: string;
  customerLabel?: string;
  positionBefore?: number;
  positionAfter?: number;
  partiesAhead?: number;
  estimatedWaitMinutes?: number;
  estimatedReadyAt?: string;
  soundType?: SoundType;
  message?: string;
  timestamp: string;
  businessId: number;
  branchId?: number;
}

// ============================================================================
// Subscription Service Class
// ============================================================================

class WebSocketSubscriptionService {
  private ws = getNativeWebSocketService();

  // ==========================================================================
  // Queue Subscriptions
  // ==========================================================================

  /**
   * Subscribe to queue position updates for a specific queue entry
   */
  subscribeToQueuePosition(queueId: number, callback: (_data: QueueUpdate) => void): () => void {
    const room = `queue:${queueId}`;
    this.ws.joinRoom(room);

    const unsubscribe = this.ws.on(WS_EVENTS.QUEUE.POSITION_UPDATED, callback);

    return () => {
      unsubscribe();
      this.ws.leaveRoom(room);
    };
  }

  /**
   * Subscribe to queue status changes
   */
  subscribeToQueueStatus(queueId: number, callback: (_data: QueueUpdate) => void): () => void {
    const room = `queue:${queueId}`;
    this.ws.joinRoom(room);

    const unsubscribe = this.ws.on(WS_EVENTS.QUEUE.STATUS_CHANGED, callback);

    return () => {
      unsubscribe();
      this.ws.leaveRoom(room);
    };
  }

  /**
   * Subscribe to all queue events for a specific queue
   */
  subscribeToQueue(queueId: number, callbacks: {
    onPositionUpdate?: (_data: QueueUpdate) => void;
    onStatusChange?: (_data: QueueUpdate) => void;
    onReady?: (_data: QueueUpdate) => void;
    onCalled?: (_data: QueueUpdate) => void;
    onCancelled?: (_data: QueueUpdate) => void;
  }): () => void {
    const room = `queue:${queueId}`;
    this.ws.joinRoom(room);

    const unsubscribers: (() => void)[] = [];

    if (callbacks.onPositionUpdate) {
      unsubscribers.push(this.ws.on(WS_EVENTS.QUEUE.POSITION_UPDATED, callbacks.onPositionUpdate));
    }
    if (callbacks.onStatusChange) {
      unsubscribers.push(this.ws.on(WS_EVENTS.QUEUE.STATUS_CHANGED, callbacks.onStatusChange));
    }
    if (callbacks.onReady) {
      unsubscribers.push(this.ws.on(WS_EVENTS.QUEUE.READY, callbacks.onReady));
    }
    if (callbacks.onCalled) {
      unsubscribers.push(this.ws.on(WS_EVENTS.QUEUE.CALLED, callbacks.onCalled));
    }
    if (callbacks.onCancelled) {
      unsubscribers.push(this.ws.on(WS_EVENTS.QUEUE.CANCELLED, callbacks.onCancelled));
    }

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  /**
   * Subscribe to all queue entries for a branch (business view)
   */
  subscribeToBranchQueue(branchId: number, callback: (_data: QueueUpdate) => void): () => void {
    const room = `branch:${branchId}:queue`;
    this.ws.joinRoom(room);

    const unsubscribers = [
      this.ws.on(WS_EVENTS.QUEUE.ENTRY_ADDED, callback),
      this.ws.on(WS_EVENTS.QUEUE.ENTRY_REMOVED, callback),
      this.ws.on(WS_EVENTS.QUEUE.STATUS_CHANGED, callback),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  // ==========================================================================
  // Order Subscriptions
  // ==========================================================================

  /**
   * Subscribe to order updates
   */
  subscribeToOrder(orderId: number, callback: (_data: OrderUpdate) => void): () => void {
    const room = `order:${orderId}`;
    this.ws.joinRoom(room);

    const unsubscribers = [
      this.ws.on(WS_EVENTS.ORDER.UPDATED, callback),
      this.ws.on(WS_EVENTS.ORDER.STATUS_CHANGED, callback),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  /**
   * Subscribe to all orders for a branch (business view)
   */
  subscribeToBranchOrders(branchId: number, callback: (_data: OrderUpdate) => void): () => void {
    const room = `branch:${branchId}:orders`;
    this.ws.joinRoom(room);

    const unsubscribers = [
      this.ws.on(WS_EVENTS.ORDER.CREATED, callback),
      this.ws.on(WS_EVENTS.ORDER.UPDATED, callback),
      this.ws.on(WS_EVENTS.ORDER.STATUS_CHANGED, callback),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  // ==========================================================================
  // Appointment Subscriptions
  // ==========================================================================

  /**
   * Subscribe to appointment updates
   */
  subscribeToAppointment(appointmentId: number, callback: (_data: AppointmentUpdate) => void): () => void {
    const room = `appointment:${appointmentId}`;
    this.ws.joinRoom(room);

    const unsubscribers = [
      this.ws.on(WS_EVENTS.APPOINTMENT.UPDATED, callback),
      this.ws.on(WS_EVENTS.APPOINTMENT.CONFIRMED, callback),
      this.ws.on(WS_EVENTS.APPOINTMENT.REMINDER, callback),
      this.ws.on(WS_EVENTS.APPOINTMENT.CANCELLED, callback),
      this.ws.on(WS_EVENTS.APPOINTMENT.RESCHEDULED, callback),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  /**
   * Subscribe to all appointments for a branch (business view)
   */
  subscribeToBranchAppointments(branchId: number, callback: (_data: AppointmentUpdate) => void): () => void {
    const room = `branch:${branchId}:appointments`;
    this.ws.joinRoom(room);

    const unsubscribers = [
      this.ws.on(WS_EVENTS.APPOINTMENT.CREATED, callback),
      this.ws.on(WS_EVENTS.APPOINTMENT.UPDATED, callback),
      this.ws.on(WS_EVENTS.APPOINTMENT.CONFIRMED, callback),
      this.ws.on(WS_EVENTS.APPOINTMENT.CANCELLED, callback),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  // ==========================================================================
  // Notification Subscriptions
  // ==========================================================================

  /**
   * Subscribe to user notifications
   */
  subscribeToNotifications(userId: number, callback: (_data: NotificationData) => void): () => void {
    const room = `user:${userId}:notifications`;
    this.ws.joinRoom(room);

    const unsubscribe = this.ws.on(WS_EVENTS.NOTIFICATION.NEW, callback);

    return () => {
      unsubscribe();
      this.ws.leaveRoom(room);
    };
  }

  // ==========================================================================
  // Business Subscriptions
  // ==========================================================================

  /**
   * Subscribe to business statistics updates
   */
  subscribeToBusinessStats(businessId: number, branchId: number | undefined, callback: (_data: BusinessStats) => void): () => void {
    const room = branchId ? `branch:${branchId}:stats` : `business:${businessId}:stats`;
    this.ws.joinRoom(room);

    const unsubscribe = this.ws.on(WS_EVENTS.BUSINESS.STATS_UPDATED, callback);

    return () => {
      unsubscribe();
      this.ws.leaveRoom(room);
    };
  }

  /**
   * Subscribe to all business events (new orders, queue entries, appointments)
   */
  subscribeToBusinessEvents(branchId: number, callbacks: {
    onNewOrder?: (_data: OrderUpdate) => void;
    onNewQueueEntry?: (_data: QueueUpdate) => void;
    onNewAppointment?: (_data: AppointmentUpdate) => void;
  }): () => void {
    const room = `branch:${branchId}:events`;
    this.ws.joinRoom(room);

    const unsubscribers: (() => void)[] = [];

    if (callbacks.onNewOrder) {
      unsubscribers.push(this.ws.on(WS_EVENTS.BUSINESS.NEW_ORDER, callbacks.onNewOrder));
    }
    if (callbacks.onNewQueueEntry) {
      unsubscribers.push(this.ws.on(WS_EVENTS.BUSINESS.NEW_QUEUE_ENTRY, callbacks.onNewQueueEntry));
    }
    if (callbacks.onNewAppointment) {
      unsubscribers.push(this.ws.on(WS_EVENTS.BUSINESS.NEW_APPOINTMENT, callbacks.onNewAppointment));
    }

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  /**
   * Subscribe to menu updates
   */
  subscribeToMenuUpdates(branchId: number, callback: (_data: unknown) => void): () => void {
    const room = `branch:${branchId}:menu`;
    this.ws.joinRoom(room);

    const unsubscribe = this.ws.on(WS_EVENTS.BUSINESS.MENU_UPDATED, callback);

    return () => {
      unsubscribe();
      this.ws.leaveRoom(room);
    };
  }

  // ==========================================================================
  // Admin Subscriptions
  // ==========================================================================

  /**
   * Subscribe to admin alerts
   */
  subscribeToAdminAlerts(callback: (_data: AdminAlert) => void): () => void {
    const room = 'admin:alerts';
    this.ws.joinRoom(room);

    const unsubscribers = [
      this.ws.on(WS_EVENTS.ADMIN.BUSINESS_PENDING, callback),
      this.ws.on(WS_EVENTS.ADMIN.BUSINESS_APPROVED, callback),
      this.ws.on(WS_EVENTS.ADMIN.BUSINESS_REJECTED, callback),
      this.ws.on(WS_EVENTS.ADMIN.SYSTEM_ALERT, callback),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  // ==========================================================================
  // Customer Activity Subscriptions (Real-time Tracking)
  // ==========================================================================

  /**
   * Subscribe to activity updates for a specific activity
   * Used for real-time tracking of orders, queue entries, services, etc.
   */
  subscribeToActivity(activityId: number, callback: (_data: ActivityUpdate) => void): () => void {
    const room = `activity:${activityId}`;
    this.ws.joinRoom(room);

    const unsubscribers = [
      this.ws.on(WS_EVENTS.ACTIVITY.STAGE_CHANGED, callback),
      this.ws.on(WS_EVENTS.ACTIVITY.POSITION_UPDATED, callback),
      this.ws.on(WS_EVENTS.ACTIVITY.CALLED, callback),
      this.ws.on(WS_EVENTS.ACTIVITY.COMPLETED, callback),
      this.ws.on(WS_EVENTS.ACTIVITY.CANCELLED, callback),
      this.ws.on(WS_EVENTS.ACTIVITY.UPDATE, callback),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  /**
   * Subscribe to order tracking updates
   * Convenience method for order-specific tracking
   */
  subscribeToOrderTracking(orderId: number, callback: (_data: ActivityUpdate) => void): () => void {
    const room = `order:${orderId}`;
    this.ws.joinRoom(room);

    const unsubscribers = [
      this.ws.on(WS_EVENTS.ORDER.STATUS_CHANGED, callback),
      this.ws.on(WS_EVENTS.ORDER.UPDATED, callback),
      this.ws.on(WS_EVENTS.ACTIVITY.UPDATE, callback),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  /**
   * Subscribe to queue position updates for a customer
   * Provides real-time position and ETA updates
   */
  subscribeToQueueTracking(queueId: number, callback: (_data: ActivityUpdate) => void): () => void {
    const room = `queue:${queueId}`;
    this.ws.joinRoom(room);

    const unsubscribers = [
      this.ws.on(WS_EVENTS.QUEUE.POSITION_UPDATED, callback),
      this.ws.on(WS_EVENTS.QUEUE.STATUS_CHANGED, callback),
      this.ws.on(WS_EVENTS.ACTIVITY.CALLED, callback),
      this.ws.on(WS_EVENTS.ACTIVITY.UPDATE, callback),
    ];

    return () => {
      unsubscribers.forEach(unsub => unsub());
      this.ws.leaveRoom(room);
    };
  }

  // ==========================================================================
  // Generic Subscriptions
  // ==========================================================================

  /**
   * Subscribe to a custom event
   * Use this for future features not yet defined
   */
  subscribeToCustomEvent(event: string, callback: (_data: unknown) => void, room?: string): () => void {
    if (room) {
      this.ws.joinRoom(room);
    }

    const unsubscribe = this.ws.on(event, callback);

    return () => {
      unsubscribe();
      if (room) {
        this.ws.leaveRoom(room);
      }
    };
  }

  /**
   * Subscribe to multiple custom events
   */
  subscribeToCustomEvents(subscriptions: Array<{
    event: string;
    callback: (_data: unknown) => void;
    room?: string;
  }>): () => void {
    const unsubscribers = subscriptions.map(sub =>
      this.subscribeToCustomEvent(sub.event, sub.callback, sub.room)
    );

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let subscriptionServiceInstance: WebSocketSubscriptionService | null = null;

export const getWebSocketSubscriptions = (): WebSocketSubscriptionService => {
  if (!subscriptionServiceInstance) {
    subscriptionServiceInstance = new WebSocketSubscriptionService();
  }
  return subscriptionServiceInstance;
};

export default getWebSocketSubscriptions;

