/**
 * Sync Service - MOT Platform
 * Handles data synchronization between devices and offline support
 */

import { apiClient } from '../core/http-client';

export interface SyncStatus {
  last_sync: string;
  pending_changes: number;
  sync_in_progress: boolean;
  last_error?: string;
  entities: {
    entity_type: string;
    last_sync: string;
    pending_count: number;
  }[];
}

export interface SyncConflict {
  id: number;
  entity_type: string;
  entity_id: number;
  local_data: Record<string, any>;
  server_data: Record<string, any>;
  conflict_type: 'update' | 'delete';
  created_at: string;
  resolved_at?: string;
  resolution?: 'local' | 'server' | 'merged';
}

export interface SyncPullRequest {
  entity_types?: string[];
  since?: string;
  full_sync?: boolean;
}

export interface SyncPushRequest {
  changes: Array<{
    entity_type: string;
    entity_id?: number;
    action: 'create' | 'update' | 'delete';
    data: Record<string, any>;
    local_timestamp: string;
  }>;
}

export interface SyncResult {
  success: boolean;
  synced_count: number;
  failed_count: number;
  conflicts: SyncConflict[];
  last_sync: string;
}

class SyncService {
  /**
   * Pull changes from server
   */
  async pullSync(request: SyncPullRequest): Promise<{
    entities: Record<string, any[]>;
    sync_token: string;
    has_more: boolean;
  }> {
    return apiClient.post('/sync/pull', request);
  }

  /**
   * Push local changes to server
   */
  async pushSync(request: SyncPushRequest): Promise<SyncResult> {
    return apiClient.post('/sync/push', request);
  }

  /**
   * Get current sync status
   */
  async getSyncStatus(): Promise<SyncStatus> {
    return apiClient.get('/sync/status');
  }

  /**
   * Get sync queue (pending changes)
   */
  async getSyncQueue(params?: {
    entity_type?: string;
    limit?: number;
  }): Promise<{ queue: any[]; total: number }> {
    return apiClient.get('/sync/queue', { params });
  }

  /**
   * Get sync conflicts
   */
  async getSyncConflicts(params?: {
    entity_type?: string;
    resolved?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ conflicts: SyncConflict[]; total: number }> {
    return apiClient.get('/sync/conflicts', { params });
  }

  /**
   * Resolve a sync conflict
   */
  async resolveConflict(conflictId: number, resolution: {
    resolution: 'local' | 'server' | 'merged';
    merged_data?: Record<string, any>;
  }): Promise<{ resolved: boolean }> {
    return apiClient.post(`/sync/conflicts/${conflictId}/resolve`, resolution);
  }

  /**
   * Sync orders specifically
   */
  async syncOrders(params?: { since?: string }): Promise<{
    orders: any[];
    sync_token: string;
  }> {
    return apiClient.get('/sync/orders', { params });
  }

  /**
   * Sync appointments specifically
   */
  async syncAppointments(params?: { since?: string }): Promise<{
    appointments: any[];
    sync_token: string;
  }> {
    return apiClient.get('/sync/appointments', { params });
  }

  /**
   * Full sync (reset and pull everything)
   */
  async fullSync(entityTypes?: string[]): Promise<SyncResult> {
    return apiClient.post('/sync/full', { entity_types: entityTypes });
  }
}

export const syncService = new SyncService();
export default syncService;

