/**
 * Entity Media Service
 * Handles associations between media and entities (business, user, service, order, etc.)
 */

import { apiClient } from '../core/http-client';
import { Media } from './media.service';

// ============================================
// Types
// ============================================

export type EntityType = 'business' | 'user' | 'service' | 'service_category' | 'order' | 'order_category' | 'product' | 'review';

export interface EntityMedia {
  id: number;
  entity_type: EntityType;
  entity_id: number;
  media_id: number;
  is_primary: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  media?: Media;
}

export interface CreateEntityMediaRequest {
  entity_type: EntityType;
  entity_id: number;
  media_id: number;
  is_primary?: boolean;
  sort_order?: number;
}

export interface UpdateSortOrderRequest {
  sort_order: number;
}

// ============================================
// Service
// ============================================

export const entityMediaService = {
  /**
   * Create an entity media association
   */
  async createEntityMedia(request: CreateEntityMediaRequest): Promise<EntityMedia> {
    return apiClient.post<EntityMedia>('/entity-media', request);
  },

  /**
   * Get all media for an entity
   */
  async getEntityMedia(entityType: EntityType, entityId: number): Promise<EntityMedia[]> {
    return apiClient.get<EntityMedia[]>(`/entity-media/list/${entityType}/${entityId}`);
  },

  /**
   * Delete an entity media association
   */
  async deleteEntityMedia(id: number): Promise<void> {
    await apiClient.delete(`/entity-media/delete/${id}`)
  },

  /**
   * Set a media as primary for an entity
   */
  async setPrimaryMedia(entityType: EntityType, entityId: number, mediaId: number): Promise<void> {
    await apiClient.put(
      `/entity-media/primary/${entityType}/${entityId}/${mediaId}`,
      {}
    )
  },

  /**
   * Update sort order of an entity media
   */
  async updateSortOrder(id: number, sortOrder: number): Promise<void> {
    await apiClient.put(`/entity-media/sort-order/${id}`, { sort_order: sortOrder })
  },

  /**
   * Upload and associate media with an entity in one call
   * This is a convenience method that uploads a file and creates the association
   */
  async uploadAndAssociate(
    file: File,
    entityType: EntityType,
    entityId: number,
    options?: {
      isPrimary?: boolean;
      sortOrder?: number;
      compress?: boolean;
      onProgress?: (_progress: number) => void;
    }
  ): Promise<{ media: unknown; entityMedia: EntityMedia }> {
    // Import mediaService dynamically to avoid circular dependency
    const { mediaService } = await import('./media.service');

    // Upload the file first
    const media = await mediaService.uploadFile({
      file,
      is_public: true,
      compress: options?.compress,
      onProgress: options?.onProgress,
    });

    // Create the entity media association
    const entityMedia = await this.createEntityMedia({
      entity_type: entityType,
      entity_id: entityId,
      media_id: media.id,
      is_primary: options?.isPrimary,
      sort_order: options?.sortOrder,
    });

    return { media, entityMedia };
  },
};

export default entityMediaService;

