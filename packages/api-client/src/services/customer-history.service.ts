import { apiClient } from '../core/http-client';
import type {
  CustomerHistoryEvent,
  CustomerHistoryFilter,
  CustomerHistoryResponse,
  CreateCustomerHistoryEventRequest,
  CustomerTimeline,
} from '@mot/types';

// ============================================
// Types (re-export from @mot/types)
// ============================================

export type {
  CustomerHistoryEvent,
  CustomerHistoryFilter,
  CustomerHistoryResponse,
  CreateCustomerHistoryEventRequest,
  CustomerTimeline,
};

// ============================================
// API Service
// ============================================

export const customerHistoryService = {
  /**
   * Create a new customer history event
   */
  createEvent: async (data: CreateCustomerHistoryEventRequest): Promise<CustomerHistoryEvent> => {
    const response = await apiClient.post('/customer-history/events', data);
    return response.data.data;
  },

  /**
   * Get customer history events with filtering
   */
  getEvents: async (filter: CustomerHistoryFilter): Promise<CustomerHistoryResponse> => {
    const params = new URLSearchParams();
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach(v => params.append(key, v.toString()));
        } else {
          params.append(key, value.toString());
        }
      }
    });
    const response = await apiClient.get(`/customer-history/events?${params.toString()}`);
    return response.data.data;
  },

  /**
   * Get customer timeline (aggregated history with summary)
   */
  getTimeline: async (
    businessId: number,
    options: {
      customerId?: number;
      tempUserRef?: string;
      customerIdentifier?: string;
      branchId?: number;
    }
  ): Promise<CustomerTimeline> => {
    const params = new URLSearchParams();
    params.append('business_id', businessId.toString());
    if (options.customerId) params.append('customer_id', options.customerId.toString());
    if (options.tempUserRef) params.append('temp_user_ref', options.tempUserRef);
    if (options.customerIdentifier) params.append('customer_identifier', options.customerIdentifier);
    if (options.branchId) params.append('branch_id', options.branchId.toString());
    
    const response = await apiClient.get(`/customer-history/timeline?${params.toString()}`);
    return response.data.data;
  },

  /**
   * Get events for a specific entity (order, service, etc.)
   */
  getEventsByEntity: async (
    businessId: number,
    entityType: string,
    entityId: number
  ): Promise<CustomerHistoryEvent[]> => {
    const params = new URLSearchParams();
    params.append('business_id', businessId.toString());
    params.append('related_entity_type', entityType);
    params.append('related_entity_id', entityId.toString());
    
    const response = await apiClient.get(`/customer-history/events?${params.toString()}`);
    return response.data.data.events || response.data.data;
  },
};

