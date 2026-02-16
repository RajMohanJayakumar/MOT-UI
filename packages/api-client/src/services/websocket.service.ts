/**
 * WebSocket Service
 * Centralized, extensible WebSocket management for real-time features
 * 
 * Features:
 * - Generic event handling system
 * - Room-based subscriptions
 * - Automatic reconnection
 * - Type-safe event system
 * - Extensible for future features
 * - Connection state management
 * - Error handling and logging
 */

import io from 'socket.io-client';

// ============================================================================
// Types & Interfaces
// ============================================================================

/**
 * WebSocket connection status
 */
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error';

/**
 * WebSocket event categories for organization
 */
export type EventCategory =
  | 'queue'
  | 'order'
  | 'appointment'
  | 'notification'
  | 'business'
  | 'admin'
  | 'chat'
  | 'connection'
  | 'custom';

/**
 * Base event interface - all events extend this
 */
export interface BaseEvent<T = any> {
  event: string;
  category: EventCategory;
  data: T;
  timestamp: string;
  userId?: number;
  businessId?: number;
  branchId?: number;
}

/**
 * Event handler function type
 */
export type EventHandler<T = unknown> = (_data: T) => void;

/**
 * Subscription options
 */
export interface SubscriptionOptions {
  room?: string;
  autoResubscribe?: boolean;
  onError?: (_error: Error) => void;
}

/**
 * WebSocket configuration
 */
export interface WebSocketConfig {
  url?: string;
  reconnectionAttempts?: number;
  reconnectionDelay?: number;
  reconnectionDelayMax?: number;
  timeout?: number;
  transports?: ('websocket' | 'polling')[];
  autoConnect?: boolean;
}

// ============================================================================
// Event Registry - Define all events here for type safety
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
    CANCELLED: 'queue:cancelled',
    ENTRY_ADDED: 'queue:entry_added',
    ENTRY_REMOVED: 'queue:entry_removed',
  },
  
  // Order events
  ORDER: {
    CREATED: 'order:created',
    UPDATED: 'order:updated',
    STATUS_CHANGED: 'order:status_changed',
    ASSIGNED: 'order:assigned',
    READY: 'order:ready',
    COMPLETED: 'order:completed',
    CANCELLED: 'order:cancelled',
  },
  
  // Appointment events
  APPOINTMENT: {
    CREATED: 'appointment:created',
    UPDATED: 'appointment:updated',
    CONFIRMED: 'appointment:confirmed',
    REMINDER: 'appointment:reminder',
    CANCELLED: 'appointment:cancelled',
    RESCHEDULED: 'appointment:rescheduled',
  },
  
  // Notification events
  NOTIFICATION: {
    NEW: 'notification:new',
    READ: 'notification:read',
    DELETED: 'notification:deleted',
  },
  
  // Business events
  BUSINESS: {
    NEW_ORDER: 'business:new_order',
    NEW_QUEUE_ENTRY: 'business:new_queue_entry',
    NEW_APPOINTMENT: 'business:new_appointment',
    STATS_UPDATED: 'business:stats_updated',
    MENU_UPDATED: 'business:menu_updated',
    HOURS_UPDATED: 'business:hours_updated',
  },
  
  // Admin events
  ADMIN: {
    BUSINESS_PENDING: 'admin:business_pending',
    BUSINESS_APPROVED: 'admin:business_approved',
    BUSINESS_REJECTED: 'admin:business_rejected',
    SYSTEM_ALERT: 'admin:system_alert',
  },

  // Chat events
  CHAT: {
    MESSAGE_NEW: 'chat:message:new',
    MESSAGES_READ: 'chat:messages:read',
    TYPING_START: 'chat:typing:start',
    TYPING_STOP: 'chat:typing:stop',
    CONVERSATION_UPDATED: 'chat:conversation:updated',
    REACTION_ADDED: 'chat:reaction:added',
    REACTION_REMOVED: 'chat:reaction:removed',
    MESSAGE_EDITED: 'chat:message:edited',
    MESSAGE_DELETED: 'chat:message:deleted',
  },
} as const;

// ============================================================================
// WebSocket Service Class
// ============================================================================

class WebSocketService {
  private socket: Socket | null = null;
  private config: Required<WebSocketConfig>;
  private eventHandlers: Map<string, Set<EventHandler>> = new Map();
  private rooms: Set<string> = new Set();
  private reconnectAttempts = 0;
  private status: ConnectionStatus = 'disconnected';
  private statusListeners: Set<(_status: ConnectionStatus) => void> = new Set();
  private token: string | null = null;

  constructor(config: WebSocketConfig = {}) {
    this.config = {
      url: config.url || process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:8080',
      reconnectionAttempts: config.reconnectionAttempts || 5,
      reconnectionDelay: config.reconnectionDelay || 1000,
      reconnectionDelayMax: config.reconnectionDelayMax || 5000,
      timeout: config.timeout || 20000,
      transports: config.transports || ['websocket', 'polling'],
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
   */
  public connect(token?: string): void {
    if (this.socket?.connected) {
      return;
    }

    if (token) {
      this.token = token;
    }

    this.setStatus('connecting');

    this.socket = io(this.config.url, {
      auth: {
        token: this.token,
      },
      transports: this.config.transports,
      reconnection: true,
      reconnectionAttempts: this.config.reconnectionAttempts,
      reconnectionDelay: this.config.reconnectionDelay,
      reconnectionDelayMax: this.config.reconnectionDelayMax,
      timeout: this.config.timeout,
    });

    this.setupSocketHandlers();
  }

  /**
   * Disconnect from WebSocket server
   */
  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.rooms.clear();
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
    if (this.socket) {
      this.socket.auth = { token };
      if (this.socket.connected) {
        this.socket.disconnect().connect();
      }
    }
  }

  // ==========================================================================
  // Event Handling
  // ==========================================================================

  /**
   * Subscribe to an event
   * @returns Unsubscribe function
   */
  public on<T = unknown>(event: string, handler: EventHandler<T>): () => void {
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
   * Emit an event to the server
   */
  public emit(event: string, data?: any): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      console.warn('[WebSocket] Cannot emit, not connected:', event);
    }
  }

  // ==========================================================================
  // Room Management
  // ==========================================================================

  /**
   * Join a room for targeted updates
   */
  public joinRoom(room: string): void {
    if (this.rooms.has(room)) {
      return;
    }

    this.emit('join', { room });
    this.rooms.add(room);
  }

  /**
   * Leave a room
   */
  public leaveRoom(room: string): void {
    if (!this.rooms.has(room)) {
      return;
    }

    this.emit('leave', { room });
    this.rooms.delete(room);
  }

  /**
   * Leave all rooms
   */
  public leaveAllRooms(): void {
    this.rooms.forEach(room => this.leaveRoom(room));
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
    return this.socket?.connected || false;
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

  private setupSocketHandlers(): void {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      this.reconnectAttempts = 0;
      this.setStatus('connected');
      this.notifyHandlers(WS_EVENTS.CONNECTION.ESTABLISHED, { connected: true });

      // Rejoin all rooms
      this.rooms.forEach(room => this.emit('join', { room }));
    });

    this.socket.on('disconnect', (reason) => {
      this.setStatus('disconnected');
      this.notifyHandlers(WS_EVENTS.CONNECTION.LOST, { reason });
    });

    this.socket.on('connect_error', (error) => {
      this.reconnectAttempts++;
      this.setStatus('error');
      this.notifyHandlers(WS_EVENTS.CONNECTION.ERROR, { error: error.message });

      if (this.reconnectAttempts >= this.config.reconnectionAttempts) {
        this.disconnect();
      }
    });

    this.socket.on('reconnect', (attemptNumber) => {
      this.reconnectAttempts = 0;
      this.setStatus('connected');
      this.notifyHandlers(WS_EVENTS.CONNECTION.RESTORED, { attemptNumber });
    });

    this.socket.on('reconnect_attempt', () => {
      this.setStatus('reconnecting');
    });

    // Listen for all custom events
    this.socket.onAny((event: string, data: unknown) => {
      this.notifyHandlers(event, data);
    });
  }

  private notifyHandlers(event: string, data: unknown): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch {
          // Error in event handler - ignore
        }
      });
    }
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let wsServiceInstance: WebSocketService | null = null;

export const getWebSocketService = (): WebSocketService => {
  if (!wsServiceInstance) {
    wsServiceInstance = new WebSocketService();
  }
  return wsServiceInstance;
};

// Named export for convenience
export const websocketService = getWebSocketService();

export default getWebSocketService;

