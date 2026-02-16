/**
 * WebSocket Client
 * Real-time communication for order updates, queue status, and notifications
 * Uses native WebSocket protocol (not Socket.IO)
 */

// Native WebSocket URL (ws:// protocol)
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080/motapp/v1/ws';

export type WebSocketEvent =
  | 'connection:established'
  | 'connection:lost'
  | 'connection:restored'
  // Order events
  | 'order:created'
  | 'order:updated'
  | 'order:status_changed'
  // Queue events
  | 'queue:joined'
  | 'queue:updated'
  | 'queue:entry_called'
  | 'queue:position_changed'
  // Menu events
  | 'menu:updated'
  | 'menu:availability_changed'
  // Business events
  | 'business:updated'
  | 'business:stats_updated'
  // Staff events
  | 'staff:assigned'
  // Booking events
  | 'booking:created'
  | 'booking:status_changed'
  // Review events
  | 'review:posted'
  // Inventory events
  | 'inventory:low'
  // Notification events
  | 'notification:new';

export interface WebSocketClientMessage<T = any> {
  event: WebSocketEvent;
  data: T;
  timestamp: string;
}

export interface OrderUpdateData {
  orderId: number;
  status: string;
  estimatedTime?: number;
  message?: string;
}

export interface QueueUpdateData {
  queueId: number;
  position: number;
  estimatedWaitTime: number;
  status: string;
}

export interface WebSocketNotificationData {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
}

export interface BusinessStatsData {
  todayOrders: number;
  todayRevenue: number;
  activeOrders: number;
  queueLength: number;
}

class WebSocketClient {
  private socket: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private listeners: Map<WebSocketEvent, Set<Function>> = new Map();
  private pingInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Don't auto-connect - let WebSocketProvider handle connection
  }

  /**
   * Connect to WebSocket server
   */
  connect(): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      this.socket = new WebSocket(WS_URL);
      this.setupEventHandlers();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('[WebSocket] Failed to initialize connection:', error);
      // Don't throw - allow the app to continue without WebSocket
      this.scheduleReconnect();
    }
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  /**
   * Schedule reconnection attempt
   */
  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      return;
    }

    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts);

    this.reconnectTimeout = setTimeout(() => {
      this.reconnectAttempts++;
      this.connect();
    }, delay);
  }

  /**
   * Setup event handlers
   */
  private setupEventHandlers(): void {
    if (!this.socket) return;

    this.socket.onopen = () => {
      this.reconnectAttempts = 0;

      // Start ping interval to keep connection alive
      this.pingInterval = setInterval(() => {
        if (this.socket?.readyState === WebSocket.OPEN) {
          this.emit('ping', {});
        }
      }, 30000); // Ping every 30 seconds
    };

    this.socket.onclose = () => {
      if (this.pingInterval) {
        clearInterval(this.pingInterval);
        this.pingInterval = null;
      }
      // Attempt to reconnect
      this.scheduleReconnect();
    };

    this.socket.onerror = () => {
      // Don't throw - allow the app to continue without WebSocket
    };

    this.socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        if (message.event && message.data !== undefined) {
          this.handleMessage({
            event: message.event,
            data: message.data,
            timestamp: message.timestamp || new Date().toISOString(),
          });
        }
      } catch {
        // Failed to parse message - ignore
      }
    };
  }

  /**
   * Handle incoming message
   */
  private handleMessage(message: WebSocketClientMessage): void {
    const listeners = this.listeners.get(message.event);
    if (listeners) {
      listeners.forEach((callback) => {
        try {
          callback(message.data);
        } catch (error) {
          console.error('[WebSocket] Error in listener:', error);
        }
      });
    }
  }

  /**
   * Subscribe to an event
   */
  on<T = unknown>(event: WebSocketEvent, callback: (_data: T) => void): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      const listeners = this.listeners.get(event);
      if (listeners) {
        listeners.delete(callback);
        if (listeners.size === 0) {
          this.listeners.delete(event);
        }
      }
    };
  }

  /**
   * Emit an event to the server
   */
  emit(event: string, data?: any): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      const message = JSON.stringify({ event, data });
      this.socket.send(message);
    } else {
      console.warn('[WebSocket] Cannot emit, not connected');
    }
  }

  /**
   * Join a room (for business-specific or order-specific updates)
   */
  joinRoom(room: string): void {
    this.emit('join', { room });
  }

  /**
   * Leave a room
   */
  leaveRoom(room: string): void {
    this.emit('leave', { room });
  }

  /**
   * Subscribe to order updates
   */
  subscribeToOrder(orderId: number, callback: (_data: OrderUpdateData) => void): () => void {
    this.joinRoom(`order:${orderId}`);
    return this.on('order:updated', callback);
  }

  /**
   * Subscribe to queue updates
   */
  subscribeToQueue(queueId: number, callback: (_data: QueueUpdateData) => void): () => void {
    this.joinRoom(`queue:${queueId}`);
    return this.on('queue:updated', callback);
  }

  /**
   * Subscribe to business stats updates
   */
  subscribeToBusinessStats(
    businessId: number,
    callback: (_data: BusinessStatsData) => void
  ): () => void {
    this.joinRoom(`business:${businessId}`);
    return this.on('business:stats_updated', callback);
  }

  /**
   * Subscribe to notifications
   */
  subscribeToNotifications(callback: (_data: WebSocketNotificationData) => void): () => void {
    return this.on('notification:new', callback);
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  /**
   * Get connection status
   */
  getStatus(): 'connected' | 'disconnected' | 'connecting' {
    if (!this.socket) return 'disconnected';
    if (this.socket.readyState === WebSocket.OPEN) return 'connected';
    if (this.socket.readyState === WebSocket.CONNECTING) return 'connecting';
    return 'disconnected';
  }
}

// Create singleton instance
let wsClient: WebSocketClient | null = null;

export const getWebSocketClient = (): WebSocketClient => {
  if (!wsClient) {
    wsClient = new WebSocketClient();
  }
  return wsClient;
};

export default getWebSocketClient;

