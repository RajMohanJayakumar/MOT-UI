/**
 * Call Log Types
 * Type definitions for call logging and tracking
 */

export type CallDirection = 'outbound' | 'inbound';

export type CallType = 'customer_call' | 'follow_up' | 'reminder' | 'support' | 'other';

export type CallOutcome = 'answered' | 'no_answer' | 'busy' | 'voicemail' | 'wrong_number' | 'callback_requested' | 'completed' | 'other';

export interface CallLog {
  id: number;
  businessId: number;
  branchId?: number;
  customerId?: number;
  customerIdentifier?: string;
  phoneNumber: string;
  callDirection: CallDirection;
  callType: CallType;
  callOutcome?: CallOutcome;
  durationSeconds?: number;
  notes?: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
  initiatedBy: number;
  initiatedAt: string;
  endedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CallLogFilter {
  businessId: number;
  branchId?: number;
  customerId?: number;
  phoneNumber?: string;
  callDirection?: CallDirection;
  callType?: CallType;
  callOutcome?: CallOutcome;
  relatedEntityType?: string;
  relatedEntityId?: number;
  initiatedBy?: number;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface CallLogResponse {
  calls: CallLog[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateCallLogRequest {
  businessId: number;
  branchId?: number;
  customerId?: number;
  customerIdentifier?: string;
  phoneNumber: string;
  callDirection: CallDirection;
  callType: CallType;
  callOutcome?: CallOutcome;
  durationSeconds?: number;
  notes?: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
  initiatedAt?: string;
}

export interface UpdateCallLogRequest {
  callOutcome?: CallOutcome;
  durationSeconds?: number;
  notes?: string;
  endedAt?: string;
}

export interface InitiateCallRequest {
  phoneNumber: string;
  customerId?: number;
  customerIdentifier?: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
  callType?: CallType;
}

