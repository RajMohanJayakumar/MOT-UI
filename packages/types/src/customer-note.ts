/**
 * Customer Note Types
 * Type definitions for customer notes
 */

export type CustomerNoteType = 'general' | 'preference' | 'warning' | 'medical' | 'allergy' | 'vip' | 'other';

export interface CustomerNote {
  id: number;
  businessId: number;
  branchId?: number;
  customerId?: number;
  tempUserRef?: string;
  customerIdentifier?: string;
  note: string;
  noteType: CustomerNoteType;
  isPinned: boolean;
  isInternal: boolean;
  createdBy: number;
  updatedBy?: number;
  createdAt: string;
  updatedAt: string;
  creator?: {
    id: number;
    name: string;
  };
}

export interface CustomerNoteFilter {
  businessId: number;
  branchId?: number;
  customerId?: number;
  tempUserRef?: string;
  customerIdentifier?: string;
  noteTypes?: CustomerNoteType[];
  isPinned?: boolean;
  isInternal?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CustomerNoteResponse {
  notes: CustomerNote[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateCustomerNoteRequest {
  businessId: number;
  branchId?: number;
  customerId?: number;
  tempUserRef?: string;
  customerIdentifier?: string;
  note: string;
  noteType?: CustomerNoteType;
  isPinned?: boolean;
  isInternal?: boolean;
}

export interface UpdateCustomerNoteRequest {
  note?: string;
  noteType?: CustomerNoteType;
  isPinned?: boolean;
  isInternal?: boolean;
}

