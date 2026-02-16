import { apiClient } from '../core/http-client';
import type {
  CallLog,
  CallLogFilter,
  CallLogResponse,
  CreateCallLogRequest,
  UpdateCallLogRequest,
  InitiateCallRequest,
  CallDirection,
  CallType,
  CallOutcome,
} from '@mot/types';

// ============================================
// Types (re-export from @mot/types)
// ============================================

export type {
  CallLog,
  CallLogFilter,
  CallLogResponse,
  CreateCallLogRequest,
  UpdateCallLogRequest,
  InitiateCallRequest,
  CallDirection,
  CallType,
  CallOutcome,
};

// ============================================
// API Service
// ============================================

export const callLogService = {
  /**
   * Log a new call
   */
  logCall: async (data: CreateCallLogRequest): Promise<CallLog> => {
    const response = await apiClient.post('/call-logs', data);
    return response.data.data;
  },

  /**
   * Get call log by ID
   */
  getCall: async (id: number): Promise<CallLog> => {
    const response = await apiClient.get(`/call-logs/${id}`);
    return response.data.data;
  },

  /**
   * Get call logs with filtering
   */
  getCalls: async (filter: CallLogFilter): Promise<CallLogResponse> => {
    const params = new URLSearchParams();
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value.toString());
      }
    });
    const response = await apiClient.get(`/call-logs?${params.toString()}`);
    return response.data.data;
  },

  /**
   * Update a call log
   */
  updateCall: async (id: number, data: UpdateCallLogRequest): Promise<CallLog> => {
    const response = await apiClient.put(`/call-logs/${id}`, data);
    return response.data.data;
  },

  /**
   * Initiate a call (opens tel: link and logs the call)
   */
  initiateCall: async (
    businessId: number,
    branchId: number | undefined,
    request: InitiateCallRequest
  ): Promise<{ callLog: CallLog; telUrl: string }> => {
    // Create the call log
    const callLog = await callLogService.logCall({
      businessId,
      branchId,
      phoneNumber: request.phoneNumber,
      customerId: request.customerId,
      customerIdentifier: request.customerIdentifier,
      callDirection: 'outbound',
      callType: request.callType || 'customer_call',
      relatedEntityType: request.relatedEntityType,
      relatedEntityId: request.relatedEntityId,
    });

    // Generate tel: URL
    const telUrl = `tel:${request.phoneNumber}`;

    return { callLog, telUrl };
  },

  /**
   * Open phone dialer with the given number
   */
  openDialer: (phoneNumber: string): void => {
    window.location.href = `tel:${phoneNumber}`;
  },
};

