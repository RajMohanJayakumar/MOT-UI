import { apiClient } from '../core/http-client';
import type {
  CustomFieldDefinition,
  CustomFieldValue,
  CustomFieldWithValue,
  CreateCustomFieldDefinitionRequest,
  UpdateCustomFieldDefinitionRequest,
  SetCustomFieldValueRequest,
  BulkSetCustomFieldValuesRequest,
  CustomFieldTargetEntity,
  CustomFieldPhase,
} from '@mot/types';

// ============================================
// Types (re-export from @mot/types)
// ============================================

export type {
  CustomFieldDefinition,
  CustomFieldValue,
  CustomFieldWithValue,
  CreateCustomFieldDefinitionRequest,
  UpdateCustomFieldDefinitionRequest,
  SetCustomFieldValueRequest,
  BulkSetCustomFieldValuesRequest,
  CustomFieldTargetEntity,
  CustomFieldPhase,
};

export interface CustomFieldDefinitionFilter {
  targetEntity?: CustomFieldTargetEntity;
  phase?: CustomFieldPhase;
  isActive?: boolean;
  branchId?: number;
}

// ============================================
// API Service
// ============================================

export const customFieldService = {
  /**
   * Create a new custom field definition
   */
  createDefinition: async (data: CreateCustomFieldDefinitionRequest): Promise<CustomFieldDefinition> => {
    const response = await apiClient.post('/custom-fields/definitions', data);
    return response.data.data;
  },

  /**
   * Get custom field definition by ID
   */
  getDefinition: async (id: number): Promise<CustomFieldDefinition> => {
    const response = await apiClient.get(`/custom-fields/definitions/${id}`);
    return response.data.data;
  },

  /**
   * List custom field definitions with filtering
   */
  getDefinitions: async (filter?: CustomFieldDefinitionFilter): Promise<CustomFieldDefinition[]> => {
    const params = new URLSearchParams();
    if (filter) {
      Object.entries(filter).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, value.toString());
        }
      });
    }
    const response = await apiClient.get(`/custom-fields/definitions?${params.toString()}`);
    return response.data.data;
  },

  /**
   * Update a custom field definition
   */
  updateDefinition: async (id: number, data: UpdateCustomFieldDefinitionRequest): Promise<CustomFieldDefinition> => {
    const response = await apiClient.put(`/custom-fields/definitions/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete a custom field definition
   */
  deleteDefinition: async (id: number): Promise<void> => {
    await apiClient.delete(`/custom-fields/definitions/${id}`);
  },

  /**
   * Set a custom field value for an entity
   */
  setValue: async (entityType: CustomFieldTargetEntity, entityId: number, data: SetCustomFieldValueRequest): Promise<CustomFieldValue> => {
    const response = await apiClient.post(`/custom-fields/${entityType}/${entityId}/values`, data);
    return response.data.data;
  },

  /**
   * Bulk set custom field values
   */
  bulkSetValues: async (data: BulkSetCustomFieldValuesRequest): Promise<CustomFieldValue[]> => {
    const response = await apiClient.post('/custom-fields/values/bulk', data);
    return response.data.data;
  },

  /**
   * Get all custom fields with their values for an entity
   */
  getFieldsWithValues: async (entityType: CustomFieldTargetEntity, entityId: number, phase?: CustomFieldPhase): Promise<CustomFieldWithValue[]> => {
    const params = new URLSearchParams();
    if (phase) {
      params.append('phase', phase);
    }
    const response = await apiClient.get(`/custom-fields/${entityType}/${entityId}?${params.toString()}`);
    return response.data.data;
  },
};

