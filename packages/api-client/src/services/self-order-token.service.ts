/**
 * Self-Order Token Service
 * Handles self-order QR codes and access tokens for customer self-ordering
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

// ============================================
// Types
// ============================================

export type SelfOrderTokenType = 'branch_self_order' | 'handover_ticket' | 'table_order';
export type SelfOrderTokenStatus = 'active' | 'used' | 'expired' | 'cancelled';

export interface SelfOrderToken {
  id: number;
  business_id: number;
  branch_id?: number;
  code: string;
  qr_data: string;
  token_type: SelfOrderTokenType;
  table_number?: string;
  service_category_id?: number;
  order_category_id?: number;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  status: SelfOrderTokenStatus;
  is_single_use: boolean;
  use_count: number;
  expires_at?: string;
  created_at: string;
  has_pin: boolean;
  pin?: string; // Only returned when generating a new token with require_pin=true
  business_name?: string;
  branch_name?: string;
}

export interface GenerateBranchTokenRequest {
  business_id: number;
  branch_id?: number;
}

export interface GenerateHandoverTicketRequest {
  business_id: number;
  branch_id?: number;
  service_category_id?: number;
  order_category_id?: number;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  require_pin?: boolean;
  expiry_minutes?: number;
}

export interface GenerateTableTokenRequest {
  business_id: number;
  branch_id?: number;
  table_number: string;
}

export interface ValidateCodeRequest {
  code: string;
  pin?: string;
}

export interface ValidateQRRequest {
  qr_data: string;
}

export interface ResolveTokenRequest {
  code?: string;
  qr_data?: string;
  pin?: string;
}

export interface TokenValidationResponse {
  is_error: boolean;
  message: string;
  data?: SelfOrderToken | { pin_required: boolean; code?: string };
}

export interface TokenListParams {
  business_id: number;
  token_type?: SelfOrderTokenType;
  page?: number;
  page_size?: number;
}

// ============================================
// Service
// ============================================

export const selfOrderTokenService = {
  // ============================================
  // Token Generation (Business Staff)
  // ============================================

  /**
   * Generate a static branch self-order token
   * Note: http-client interceptor already unwraps the {is_error, message, data} response
   */
  async generateBranchToken(data: GenerateBranchTokenRequest): Promise<SelfOrderToken> {
    const response = await apiClient.post<SelfOrderToken>('/self-order-tokens/branch', data);
    // Response is already unwrapped by interceptor, return directly
    return response;
  },

  /**
   * Generate a one-time handover ticket
   */
  async generateHandoverTicket(data: GenerateHandoverTicketRequest): Promise<SelfOrderToken> {
    const response = await apiClient.post<SelfOrderToken>('/self-order-tokens/handover', data);
    return response;
  },

  /**
   * Generate a table-specific self-order token
   */
  async generateTableToken(data: GenerateTableTokenRequest): Promise<SelfOrderToken> {
    const response = await apiClient.post<SelfOrderToken>('/self-order-tokens/table', data);
    return response;
  },

  // ============================================
  // Token Validation (Customer)
  // ============================================

  /**
   * Validate a short code (and optional PIN)
   */
  async validateCode(code: string, pin?: string): Promise<TokenValidationResponse> {
    return apiClient.post<TokenValidationResponse>('/self-order-tokens/validate-code', { code, pin });
  },

  /**
   * Validate a QR code data string
   */
  async validateQR(qrData: string): Promise<TokenValidationResponse> {
    return apiClient.post<TokenValidationResponse>('/self-order-tokens/validate-qr', { qr_data: qrData });
  },

  /**
   * Resolve a token (code or QR) and get full context for ordering
   */
  async resolveToken(data: ResolveTokenRequest): Promise<TokenValidationResponse> {
    return apiClient.post<TokenValidationResponse>('/self-order-tokens/resolve', data);
  },

  // ============================================
  // Token Management (Business Staff)
  // ============================================

  /**
   * Get token by ID
   */
  async getById(id: number): Promise<SelfOrderToken> {
    const response = await apiClient.get<SelfOrderToken>(`/self-order-tokens/${id}`);
    return response;
  },

  /**
   * List tokens for a business
   * Note: This returns paginated response which is already unwrapped
   */
  async list(params: TokenListParams): Promise<PaginatedResponse<SelfOrderToken>> {
    const response = await apiClient.get<PaginatedResponse<SelfOrderToken>>('/self-order-tokens', { params });
    return response;
  },

  /**
   * Cancel a token
   */
  async cancel(id: number): Promise<void> {
    await apiClient.post(`/self-order-tokens/${id}/cancel`);
  },

  /**
   * Mark a token as used
   */
  async markAsUsed(id: number): Promise<void> {
    await apiClient.post(`/self-order-tokens/${id}/use`);
  },
};

export default selfOrderTokenService;

