/**
 * Customer History Types
 * Type definitions for customer history events and timeline
 */

export type CustomerHistoryEventType = 
  | 'order_placed'
  | 'order_completed'
  | 'order_cancelled'
  | 'service_booked'
  | 'service_completed'
  | 'service_cancelled'
  | 'queue_joined'
  | 'queue_served'
  | 'queue_left'
  | 'note_added'
  | 'call_made'
  | 'call_received'
  | 'custom_field_updated'
  | 'feedback_given'
  | 'loyalty_earned'
  | 'loyalty_redeemed'
  | 'other';

export interface CustomerHistoryEvent {
  id: number;
  businessId: number;
  branchId?: number;
  customerId?: number;
  tempUserRef?: string;
  customerIdentifier?: string;
  eventType: CustomerHistoryEventType;
  relatedEntityType?: string;
  relatedEntityId?: number;
  summary: string;
  details?: string;
  metadata?: Record<string, unknown>;
  isCustomerVisible: boolean;
  isStaffVisible: boolean;
  triggeredByUserId?: number;
  createdAt: string;
}

export interface CustomerHistoryFilter {
  businessId: number;
  branchId?: number;
  customerId?: number;
  tempUserRef?: string;
  customerIdentifier?: string;
  eventTypes?: CustomerHistoryEventType[];
  startDate?: string;
  endDate?: string;
  isCustomerVisible?: boolean;
  isStaffVisible?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CustomerHistoryResponse {
  events: CustomerHistoryEvent[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateCustomerHistoryEventRequest {
  businessId: number;
  branchId?: number;
  customerId?: number;
  tempUserRef?: string;
  customerIdentifier?: string;
  eventType: CustomerHistoryEventType;
  relatedEntityType?: string;
  relatedEntityId?: number;
  summary: string;
  details?: string;
  metadata?: Record<string, unknown>;
  isCustomerVisible?: boolean;
  isStaffVisible?: boolean;
}

export interface CustomerTimeline {
  events: CustomerHistoryEvent[];
  customer?: {
    id?: number;
    name?: string;
    email?: string;
    phone?: string;
    identifier?: string;
  };
  summary: {
    totalOrders: number;
    totalServices: number;
    totalQueueVisits: number;
    lastVisit?: string;
    firstVisit?: string;
  };
}

