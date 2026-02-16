/**
 * Payment Service - Razorpay Integration
 * Handles payment processing for orders and subscriptions
 */

import { apiClient } from '../core/http-client';

// ============================================
// REQUEST TYPES
// ============================================

export interface CreateOrderPaymentRequest {
  order_id: number;
  payment_method: 'card' | 'upi' | 'wallet' | 'netbanking';
  customer_email?: string;
  customer_phone?: string;
}

export interface CreateSubscriptionPaymentRequest {
  subscription_id: number;
  payment_method: 'card' | 'upi' | 'wallet' | 'netbanking';
}

export interface VerifyPaymentRequest {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RefundPaymentRequest {
  amount?: number;
  reason: string;
  refunded_by: number;
}

export interface SavePaymentMethodRequest {
  type: 'card' | 'upi' | 'netbanking' | 'wallet';
  provider?: string;
  last_four?: string;
  card_brand?: string;
  card_network?: string;
  expiry_month?: number;
  expiry_year?: number;
  upi_id?: string;
  wallet_provider?: string;
  razorpay_token?: string;
  is_default?: boolean;
}

// ============================================
// RESPONSE TYPES
// ============================================

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
  notes?: Record<string, string>;
}

export interface Payment {
  id: number;
  order_id?: number;
  amount: number;
  currency: string;
  payment_method: string;
  payment_status: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  payment_captured: boolean;
  refund_status: string;
  refunded_amount: number;
  customer_email?: string;
  customer_phone?: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentMethod {
  id: number;
  customer_id: number;
  type: 'card' | 'upi' | 'netbanking' | 'wallet';
  provider?: string;
  last_four?: string;
  card_brand?: string;
  card_network?: string;
  expiry_month?: number;
  expiry_year?: number;
  upi_id?: string;
  wallet_provider?: string;
  is_default: boolean;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionPayment {
  id: number;
  subscription_id: number;
  amount: number;
  currency: string;
  payment_status: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  billing_period_start: string;
  billing_period_end: string;
  created_at: string;
  updated_at: string;
}

export interface Refund {
  id: number;
  payment_id: number;
  amount: number;
  reason: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  created_at: string;
  updated_at: string;
}

// ============================================
// PAYMENT ROUTING & PAYOUT TYPES
// ============================================

export type PaymentRecipientType = 'business' | 'branch_owner' | 'community_owner';
export type PayoutSchedule = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'manual';
export type AccountHolderType = 'business' | 'branch_owner' | 'community_owner' | 'individual';
export type BankAccountType = 'savings' | 'current' | 'nre' | 'nro';
export type VerificationStatus = 'pending' | 'verified' | 'failed' | 'expired';
export type PayoutStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'on_hold' | 'reversed';
export type SplitStatus = 'calculated' | 'pending_payout' | 'in_payout' | 'settled' | 'disputed' | 'refunded';
export type CommissionLedgerStatus = 'pending' | 'included_in_payout' | 'paid' | 'cancelled';
export type CommissionRecipientType = 'business_owner' | 'community_owner' | 'platform';

export interface PaymentRoutingConfig {
  id: number;
  business_id: number;
  branch_id?: number;
  payment_recipient: PaymentRecipientType;
  business_commission_percent: number;
  community_commission_percent: number;
  platform_fee_percent: number;
  settlement_period_days: number;
  min_payout_amount: number;
  auto_payout_enabled: boolean;
  payout_schedule: PayoutSchedule;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreatePaymentRoutingConfigRequest {
  business_id: number;
  branch_id?: number;
  payment_recipient: PaymentRecipientType;
  business_commission_percent?: number;
  community_commission_percent?: number;
  platform_fee_percent?: number;
  settlement_period_days?: number;
  min_payout_amount?: number;
  auto_payout_enabled?: boolean;
  payout_schedule?: PayoutSchedule;
}

export interface UpdatePaymentRoutingConfigRequest {
  payment_recipient?: PaymentRecipientType;
  business_commission_percent?: number;
  community_commission_percent?: number;
  platform_fee_percent?: number;
  settlement_period_days?: number;
  min_payout_amount?: number;
  auto_payout_enabled?: boolean;
  payout_schedule?: PayoutSchedule;
  is_active?: boolean;
}

export interface BankAccount {
  id: number;
  account_holder_type: AccountHolderType;
  account_holder_id: number;
  account_holder_name: string;
  bank_name: string;
  bank_branch?: string;
  account_number_masked: string;
  account_type: BankAccountType;
  ifsc_code: string;
  swift_code?: string;
  currency: string;
  upi_id?: string;
  is_verified: boolean;
  verified_at?: string;
  verification_status: VerificationStatus;
  is_primary: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateBankAccountRequest {
  account_holder_type: AccountHolderType;
  account_holder_id: number;
  account_holder_name: string;
  bank_name: string;
  bank_branch?: string;
  account_number: string;
  account_type: BankAccountType;
  ifsc_code: string;
  swift_code?: string;
  currency?: string;
  upi_id?: string;
  is_primary?: boolean;
}

export interface UpdateBankAccountRequest {
  account_holder_name?: string;
  bank_name?: string;
  bank_branch?: string;
  account_number?: string;
  account_type?: BankAccountType;
  ifsc_code?: string;
  swift_code?: string;
  currency?: string;
  upi_id?: string;
  is_primary?: boolean;
  is_active?: boolean;
}

export interface PaymentSplit {
  id: number;
  payment_id: number;
  order_id?: number;
  business_id: number;
  branch_id?: number;
  total_amount: number;
  currency: string;
  recipient_type: PaymentRecipientType;
  recipient_id?: number;
  recipient_amount: number;
  business_commission_amount: number;
  business_commission_percent: number;
  community_commission_amount: number;
  community_commission_percent: number;
  platform_fee_amount: number;
  platform_fee_percent: number;
  tax_amount: number;
  net_recipient_amount: number;
  split_status: SplitStatus;
  calculated_at?: string;
  settled_at?: string;
  created_at: string;
}

export interface Payout {
  id: number;
  payout_reference: string;
  recipient_type: PaymentRecipientType;
  recipient_id: number;
  recipient_name: string;
  bank_account_id: number;
  amount: number;
  currency: string;
  period_start: string;
  period_end: string;
  total_transactions: number;
  status: PayoutStatus;
  razorpay_payout_id?: string;
  razorpay_utr?: string;
  initiated_by?: number;
  approved_by?: number;
  approved_at?: string;
  processed_at?: string;
  completed_at?: string;
  failed_at?: string;
  failure_reason?: string;
  retry_count: number;
  created_at: string;
  updated_at: string;
}

export interface CreatePayoutRequest {
  recipient_type: PaymentRecipientType;
  recipient_id: number;
  bank_account_id: number;
  period_start: string;
  period_end: string;
}

export interface PayoutApprovalRequest {
  action: 'approve' | 'reject' | 'hold';
  reason?: string;
}

export interface PayoutRetryRequest {
  bank_account_id?: number;
}

export interface PayoutTransaction {
  id: number;
  payout_id: number;
  payment_split_id: number;
  payment_id: number;
  order_id?: number;
  gross_amount: number;
  commission_amount: number;
  net_amount: number;
  status: string;
  transaction_date: string;
}

export interface CommissionLedger {
  id: number;
  recipient_type: CommissionRecipientType;
  recipient_id?: number;
  business_id: number;
  branch_id?: number;
  payment_id: number;
  payment_split_id: number;
  order_id?: number;
  commission_amount: number;
  commission_percent: number;
  base_amount: number;
  currency: string;
  status: CommissionLedgerStatus;
  payout_id?: number;
  paid_at?: string;
  created_at: string;
}

export interface SettlementSummary {
  id: number;
  recipient_type: PaymentRecipientType;
  recipient_id: number;
  period_type: 'daily' | 'weekly' | 'monthly';
  period_start: string;
  period_end: string;
  total_transactions: number;
  gross_amount: number;
  commission_amount: number;
  platform_fee_amount: number;
  tax_amount: number;
  net_amount: number;
  currency: string;
  payout_id?: number;
  is_settled: boolean;
  settled_at?: string;
  created_at: string;
}

export interface PayoutListRequest {
  recipient_type: PaymentRecipientType;
  recipient_id: number;
  status?: PayoutStatus;
  page?: number;
  page_size?: number;
}

export interface PaginatedPayouts {
  payouts: Payout[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaginatedCommissions {
  ledgers: CommissionLedger[];
  total: number;
  page: number;
  page_size: number;
}

// ============================================
// SERVICE
// ============================================

class PaymentService {
  // Order Payments
  async createOrderPayment(data: CreateOrderPaymentRequest): Promise<{ razorpay_order: RazorpayOrder; payment: Payment }> {
    return apiClient.post('/payments/orders', data);
  }

  async verifyOrderPayment(paymentId: number, data: VerifyPaymentRequest): Promise<Payment> {
    return apiClient.post(`/payments/orders/${paymentId}/verify`, data);
  }

  async getOrderPayment(paymentId: number): Promise<Payment> {
    return apiClient.get(`/payments/orders/${paymentId}`);
  }

  async refundOrderPayment(paymentId: number, data: RefundPaymentRequest): Promise<Payment> {
    return apiClient.post(`/payments/orders/${paymentId}/refund`, data);
  }

  // Subscription Payments
  async createSubscriptionPayment(data: CreateSubscriptionPaymentRequest): Promise<{ razorpay_order: RazorpayOrder; payment: SubscriptionPayment }> {
    return apiClient.post('/payments/subscriptions', data);
  }

  async verifySubscriptionPayment(data: VerifyPaymentRequest): Promise<SubscriptionPayment> {
    return apiClient.post('/payments/subscriptions/verify', data);
  }

  async getSubscriptionPayments(subscriptionId: number): Promise<SubscriptionPayment[]> {
    return apiClient.get(`/payments/subscriptions/${subscriptionId}`);
  }

  // Payment Methods
  async savePaymentMethod(data: SavePaymentMethodRequest): Promise<PaymentMethod> {
    return apiClient.post('/payment-methods', data);
  }

  async getPaymentMethods(): Promise<PaymentMethod[]> {
    return apiClient.get('/payment-methods');
  }

  async deletePaymentMethod(methodId: number): Promise<void> {
    await apiClient.delete(`/payment-methods/${methodId}`);
  }

  async setDefaultPaymentMethod(methodId: number): Promise<PaymentMethod> {
    return apiClient.put(`/payment-methods/${methodId}/default`);
  }

  // Payment Routing Config
  async createPaymentRoutingConfig(data: CreatePaymentRoutingConfigRequest): Promise<PaymentRoutingConfig> {
    return apiClient.post('/payment-routing-config', data);
  }

  async getPaymentRoutingConfig(businessId: number, branchId?: number): Promise<PaymentRoutingConfig> {
    const params = branchId ? { branch_id: branchId } : {};
    return apiClient.get(`/payment-routing-config/business/${businessId}`, { params });
  }

  async updatePaymentRoutingConfig(id: number, data: UpdatePaymentRoutingConfigRequest): Promise<void> {
    await apiClient.put(`/payment-routing-config/${id}`, data);
  }

  async getPaymentRoutingConfigsByBusiness(businessId: number): Promise<PaymentRoutingConfig[]> {
    return apiClient.get(`/payment-routing-config/business/${businessId}/all`);
  }

  // Bank Accounts
  async createBankAccount(data: CreateBankAccountRequest): Promise<BankAccount> {
    return apiClient.post('/bank-accounts', data);
  }

  async getBankAccount(id: number): Promise<BankAccount> {
    return apiClient.get(`/bank-accounts/${id}`);
  }

  async getBankAccountsByHolder(holderType: AccountHolderType, holderId: number): Promise<BankAccount[]> {
    return apiClient.get('/bank-accounts', {
      params: { holder_type: holderType, holder_id: holderId }
    });
  }

  async updateBankAccount(id: number, data: UpdateBankAccountRequest): Promise<void> {
    await apiClient.put(`/bank-accounts/${id}`, data);
  }

  async deleteBankAccount(id: number): Promise<void> {
    await apiClient.delete(`/bank-accounts/${id}`);
  }

  async setPrimaryBankAccount(id: number): Promise<void> {
    await apiClient.put(`/bank-accounts/${id}/primary`);
  }

  async verifyBankAccount(id: number): Promise<void> {
    await apiClient.post(`/bank-accounts/${id}/verify`);
  }

  // Payment Splits
  async getPaymentSplits(paymentId: number): Promise<PaymentSplit[]> {
    return apiClient.get(`/payments/${paymentId}/splits`);
  }

  async calculatePaymentSplit(paymentId: number): Promise<PaymentSplit> {
    return apiClient.post(`/payments/${paymentId}/calculate-split`);
  }

  // Payouts
  async createPayout(data: CreatePayoutRequest): Promise<Payout> {
    return apiClient.post('/payouts', data);
  }

  async getPayout(id: number): Promise<Payout> {
    return apiClient.get(`/payouts/${id}`);
  }

  async getPayouts(params: PayoutListRequest): Promise<PaginatedPayouts> {
    return apiClient.get('/payouts', { params });
  }

  async approvePayout(id: number, data: PayoutApprovalRequest): Promise<void> {
    await apiClient.post(`/payouts/${id}/approve`, data);
  }

  async processPayout(id: number): Promise<void> {
    await apiClient.post(`/payouts/${id}/process`);
  }

  async retryPayout(id: number, data?: PayoutRetryRequest): Promise<void> {
    await apiClient.post(`/payouts/${id}/retry`, data || {});
  }

  async getPayoutTransactions(payoutId: number): Promise<PayoutTransaction[]> {
    return apiClient.get(`/payouts/${payoutId}/transactions`);
  }

  // Commission Ledger
  async getCommissionLedger(
    recipientType: CommissionRecipientType,
    recipientId: number,
    status?: CommissionLedgerStatus,
    page = 1,
    pageSize = 20
  ): Promise<PaginatedCommissions> {
    return apiClient.get('/commissions', {
      params: {
        recipient_type: recipientType,
        recipient_id: recipientId,
        status,
        page,
        page_size: pageSize
      }
    });
  }

  // Settlement Summary
  async getSettlementSummaries(
    recipientType: PaymentRecipientType,
    recipientId: number,
    startDate?: string,
    endDate?: string
  ): Promise<SettlementSummary[]> {
    return apiClient.get('/settlements', {
      params: {
        recipient_type: recipientType,
        recipient_id: recipientId,
        start_date: startDate,
        end_date: endDate
      }
    });
  }
}

export const paymentService = new PaymentService();

