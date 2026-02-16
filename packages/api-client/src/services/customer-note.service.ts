import { apiClient } from '../core/http-client';
import type {
  CustomerNote,
  CustomerNoteFilter,
  CustomerNoteResponse,
  CreateCustomerNoteRequest,
  UpdateCustomerNoteRequest,
  CustomerNoteType,
} from '@mot/types';

// ============================================
// Types (re-export from @mot/types)
// ============================================

export type {
  CustomerNote,
  CustomerNoteFilter,
  CustomerNoteResponse,
  CreateCustomerNoteRequest,
  UpdateCustomerNoteRequest,
  CustomerNoteType,
};

// ============================================
// API Service
// ============================================

export const customerNoteService = {
  /**
   * Create a new customer note
   */
  createNote: async (data: CreateCustomerNoteRequest): Promise<CustomerNote> => {
    const response = await apiClient.post('/customer-notes', data);
    return response.data.data;
  },

  /**
   * Get customer note by ID
   */
  getNote: async (id: number): Promise<CustomerNote> => {
    const response = await apiClient.get(`/customer-notes/${id}`);
    return response.data.data;
  },

  /**
   * Get customer notes with filtering
   */
  getNotes: async (filter: CustomerNoteFilter): Promise<CustomerNoteResponse> => {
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
    const response = await apiClient.get(`/customer-notes?${params.toString()}`);
    return response.data.data;
  },

  /**
   * Update a customer note
   */
  updateNote: async (id: number, data: UpdateCustomerNoteRequest): Promise<CustomerNote> => {
    const response = await apiClient.put(`/customer-notes/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete a customer note
   */
  deleteNote: async (id: number): Promise<void> => {
    await apiClient.delete(`/customer-notes/${id}`);
  },

  /**
   * Get notes for a specific customer
   */
  getNotesByCustomer: async (
    businessId: number,
    options: {
      customerId?: number;
      tempUserRef?: string;
      customerIdentifier?: string;
      branchId?: number;
      isPinned?: boolean;
    }
  ): Promise<CustomerNote[]> => {
    const params = new URLSearchParams();
    params.append('business_id', businessId.toString());
    if (options.customerId) params.append('customer_id', options.customerId.toString());
    if (options.tempUserRef) params.append('temp_user_ref', options.tempUserRef);
    if (options.customerIdentifier) params.append('customer_identifier', options.customerIdentifier);
    if (options.branchId) params.append('branch_id', options.branchId.toString());
    if (options.isPinned !== undefined) params.append('is_pinned', options.isPinned.toString());
    
    const response = await apiClient.get(`/customer-notes/by-customer?${params.toString()}`);
    return response.data.data;
  },
};

