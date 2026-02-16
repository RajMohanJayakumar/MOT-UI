/**
 * WebSocket Provider
 * Initializes and manages WebSocket connection globally
 */

'use client';

import React, { useEffect, createContext, useContext, useState } from 'react';
import { getWebSocketClient } from '../core/websocket-client';
import { useAuthStore } from '@mot/auth/store';

interface WebSocketContextValue {
  connected: boolean;
  reconnecting: boolean;
}

const WebSocketContext = createContext<WebSocketContextValue>({
  connected: false,
  reconnecting: false,
});

export function useWebSocketContext() {
  return useContext(WebSocketContext);
}

interface WebSocketProviderProps {
  children: React.ReactNode;
}

export function WebSocketProvider({ children }: WebSocketProviderProps) {
  const { isAuthenticated } = useAuthStore();
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);

  useEffect(() => {
    const wsClient = getWebSocketClient();

    if (!isAuthenticated) {
      wsClient.disconnect();
      setConnected(false);
      return;
    }

    // Connect using Socket.IO (cookies will be sent automatically)
    wsClient.connect();

    // Handle connection events
    const handleConnectionEstablished = () => {
      setConnected(true);
      setReconnecting(false);
    };

    const handleConnectionLost = () => {
      setConnected(false);
      setReconnecting(true);
    };

    const handleConnectionRestored = () => {
      setConnected(true);
      setReconnecting(false);
    };

    // Subscribe to events and store unsubscribe functions
    const unsubscribeEstablished = wsClient.on('connection:established', handleConnectionEstablished);
    const unsubscribeLost = wsClient.on('connection:lost', handleConnectionLost);
    const unsubscribeRestored = wsClient.on('connection:restored', handleConnectionRestored);

    // Set initial state
    setConnected(wsClient.isConnected());

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    // Cleanup - call unsubscribe functions
    return () => {
      unsubscribeEstablished();
      unsubscribeLost();
      unsubscribeRestored();
    };
  }, [isAuthenticated]);

  return (
    <WebSocketContext.Provider value={{ connected, reconnecting }}>
      {children}
      
      {/* Connection Status Indicator */}
      {reconnecting && (
        <div className="fixed bottom-4 right-4 bg-yellow-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 z-50">
          <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          Reconnecting...
        </div>
      )}
    </WebSocketContext.Provider>
  );
}

