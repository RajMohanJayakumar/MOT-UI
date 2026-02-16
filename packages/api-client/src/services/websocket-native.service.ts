/**
 * Native WebSocket Service
 * Connects to Go backend WebSocket server (native WebSocket, not Socket.IO)
 * 
 * Features:
 * - Native WebSocket connection
 * - JWT authentication via query parameter
 * - Automatic reconnection
 * - Type-safe event system
 * - Connection state management
 * - Event handling with callbacks
 */

// ============================================================================
// Types & Interfaces
// ============================================================================

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface WebSocketMessage {
  event: string;
  data: unknown;
}

export type EventHandler<T = unknown> = (_data: T) => void;

export interface WebSocketConfig {
  url?: string;
  reconnectionAttempts?: number;
  reconnectionDelay?: number;
  reconnectionDelayMax?: number;
  autoConnect?: boolean;
}

// ============================================================================
// Event Registry - Matches backend events
// ============================================================================

export const WS_EVENTS = {
  // Connection events
  CONNECTION: {
    ESTABLISHED: 'connection:established',
    LOST: 'connection:lost',
    RESTORED: 'connection:restored',
    ERROR: 'connection:error',
  },

  // Queue events
  QUEUE: {
    POSITION_UPDATED: 'queue:position_updated',
    STATUS_CHANGED: 'queue:status_changed',
    READY: 'queue:ready',
    CALLED: 'queue:called',
    COMPLETED: 'queue:completed',
    CANCELLED: 'queue:cancelled',
    ENTRY_ADDED: 'queue:entry_added',
    ENTRY_REMOVED: 'queue:entry_removed',
  },

  // Order events
  ORDER: {
    STATUS_CHANGED: 'order:status_changed',
    UPDATED: 'order:updated',
    CREATED: 'order:created',
    CANCELLED: 'order:cancelled',
    COMPLETED: 'order:completed',
  },

  // Notification events
  NOTIFICATION: {
    NEW: 'notification:new',
  },

  // Appointment events
  APPOINTMENT: {
    CREATED: 'appointment:created',
    UPDATED: 'appointment:updated',
    CONFIRMED: 'appointment:confirmed',
    CANCELLED: 'appointment:cancelled',
    RESCHEDULED: 'appointment:rescheduled',
    REMINDER: 'appointment:reminder',
  },

  // Business events
  BUSINESS: {
    EVENT: 'business:event',
    STATS_UPDATED: 'business:stats_updated',
    NEW_ORDER: 'business:new_order',
    NEW_QUEUE_ENTRY: 'business:new_queue_entry',
    NEW_APPOINTMENT: 'business:new_appointment',
    MENU_UPDATED: 'business:menu_updated',
  },

  // Admin events
  ADMIN: {
    BUSINESS_PENDING: 'admin:business_pending',
    BUSINESS_APPROVED: 'admin:business_approved',
    BUSINESS_REJECTED: 'admin:business_rejected',
    SYSTEM_ALERT: 'admin:system_alert',
  },

  // Customer Activity events (for real-time tracking)
  ACTIVITY: {
    STAGE_CHANGED: 'activity:stage_changed',
    POSITION_UPDATED: 'activity:position_updated',
    CALLED: 'activity:called',
    COMPLETED: 'activity:completed',
    CANCELLED: 'activity:cancelled',
    UPDATE: 'activity_update', // Generic activity update event
  },
} as const;

// ============================================================================
// Native WebSocket Service Class
// ============================================================================

class NativeWebSocketService {
  private ws: WebSocket | null = null;
  private config: Required<WebSocketConfig>;
  private eventHandlers: Map<string, Set<EventHandler>> = new Map();
  private reconnectAttempts = 0;
  private status: ConnectionStatus = 'disconnected';
  private statusListeners: Set<(_status: ConnectionStatus) => void> = new Set();
  private token: string | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;

  constructor(config: WebSocketConfig = {}) {
    this.config = {
      url: config.url || process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080/motapp/v1/ws',
      reconnectionAttempts: config.reconnectionAttempts || 5,
      reconnectionDelay: config.reconnectionDelay || 1000,
      reconnectionDelayMax: config.reconnectionDelayMax || 5000,
      autoConnect: config.autoConnect !== undefined ? config.autoConnect : false,
    };

    // Auto-connect if enabled and in browser
    if (typeof window !== 'undefined' && this.config.autoConnect) {
      this.connect();
    }
  }

  // ==========================================================================
  // Connection Management
  // ==========================================================================

  /**
   * Connect to WebSocket server
   * Supports both token-based and cookie-based authentication
   */
  public connect(token?: string): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    if (token) {
      this.token = token;
    }

    this.setStatus('connecting');

    try {
      // For cookie-based auth, just connect without token
      // The browser will automatically send cookies with the WebSocket request
      let url = this.config.url;

      // Only add token to URL if we have a real token (not 'cookie-based')
      if (this.token && this.token !== 'cookie-based') {
        url = `${url}?token=${this.token}`;
      }
      // For cookie-based auth, add a dummy parameter to help with debugging
      else {
        url = `${url}?auth=cookie`;
      }

      this.ws = new WebSocket(url);

      this.setupWebSocketHandlers();
    } catch {
      this.setStatus('error');
      this.scheduleReconnect();
    }
  }

  /**
   * Disconnect from WebSocket server
   */
  public disconnect(): void {
    this.clearTimers();
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    this.setStatus('disconnected');
  }

  /**
   * Reconnect with new token
   */
  public reconnect(token?: string): void {
    this.disconnect();
    this.connect(token);
  }

  /**
   * Update authentication token
   */
  public updateToken(token: string): void {
    this.token = token;
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.reconnect(token);
    }
  }

  // ==========================================================================
  // Event Handling
  // ==========================================================================

  /**
   * Subscribe to an event
   * @returns Unsubscribe function
   */
  public on<T = any>(event: string, handler: EventHandler<T>): () => void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }

    this.eventHandlers.get(event)!.add(handler as EventHandler);

    // Return unsubscribe function
    return () => this.off(event, handler);
  }

  /**
   * Unsubscribe from an event
   */
  public off<T = any>(event: string, handler: EventHandler<T>): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.delete(handler as EventHandler);
      if (handlers.size === 0) {
        this.eventHandlers.delete(event);
      }
    }
  }

  /**
   * Subscribe to an event once
   */
  public once<T = any>(event: string, handler: EventHandler<T>): void {
    const wrappedHandler = (data: T) => {
      handler(data);
      this.off(event, wrappedHandler);
    };
    this.on(event, wrappedHandler);
  }

  /**
   * Send a message to the server
   */
  public send(event: string, data?: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      const message: WebSocketMessage = { event, data };
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('[WebSocket] Cannot send, not connected:', event);
    }
  }

  /**
   * Join a room for targeted updates
   */
  public joinRoom(room: string): void {
    this.send('join', { room });
  }

  /**
   * Leave a room
   */
  public leaveRoom(room: string): void {
    this.send('leave', { room });
  }

  // ==========================================================================
  // Status Management
  // ==========================================================================

  /**
   * Get current connection status
   */
  public getStatus(): ConnectionStatus {
    return this.status;
  }

  /**
   * Check if connected
   */
  public isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  /**
   * Subscribe to status changes
   */
  public onStatusChange(listener: (_status: ConnectionStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  // ==========================================================================
  // Private Methods
  // ==========================================================================

  private setStatus(status: ConnectionStatus): void {
    if (this.status !== status) {
      this.status = status;
      this.statusListeners.forEach(listener => listener(status));
    }
  }

  private setupWebSocketHandlers(): void {
    if (!this.ws) return;

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.setStatus('connected');
      this.notifyHandlers(WS_EVENTS.CONNECTION.ESTABLISHED, { connected: true });
      // Note: Browser automatically handles WebSocket ping/pong frames
      // No need to manually send pings - the backend sends protocol-level pings
      // and the browser automatically responds with pongs
    };

    this.ws.onclose = (event) => {
      this.setStatus('disconnected');
      this.notifyHandlers(WS_EVENTS.CONNECTION.LOST, { code: event.code, reason: event.reason });
      this.clearTimers();

      // Auto-reconnect if not a normal closure
      if (event.code !== 1000) {
        this.scheduleReconnect();
      }
    };

    this.ws.onerror = (error) => {
      this.setStatus('error');
      this.notifyHandlers(WS_EVENTS.CONNECTION.ERROR, { error });
    };

    this.ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        this.notifyHandlers(message.event, message.data);
      } catch (error) {
        console.error('[WebSocket] Failed to parse message:', error);
      }
    };
  }

  private notifyHandlers(event: string, data: any): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error('[WebSocket] Error in event handler:', error);
        }
      });
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.config.reconnectionAttempts) {
      return;
    }

    this.reconnectAttempts++;
    this.setStatus('reconnecting');

    const delay = Math.min(
      this.config.reconnectionDelay * Math.pow(2, this.reconnectAttempts - 1),
      this.config.reconnectionDelayMax
    );

    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, delay);
  }

  private clearTimers(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let wsServiceInstance: NativeWebSocketService | null = null;

export const getNativeWebSocketService = (): NativeWebSocketService => {
  if (!wsServiceInstance) {
    wsServiceInstance = new NativeWebSocketService();
  }
  return wsServiceInstance;
};

// Named export for convenience (matches the import pattern used in components)
export const websocketService = getNativeWebSocketService();

export default getNativeWebSocketService;

