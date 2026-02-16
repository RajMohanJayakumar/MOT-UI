// ⭐ SINGLE SOURCE OF TRUTH for API Client
export * from './core';
export * from './services';
export * from './hooks';
export * from './providers';

// Explicit re-exports to avoid Next.js barrel optimization issues
export { enhancedBranchService } from './services/branch.service';
export { getWebSocketSubscriptions } from './services/websocket-subscriptions.service';
