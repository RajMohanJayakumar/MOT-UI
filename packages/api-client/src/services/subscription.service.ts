/**
 * Subscription Service - MOT Phase 4
 * Handles subscription, referral, and billing operations
 */

import { apiClient } from '../core/http-client';
import type { PaginatedResponse } from './business.service';

// ============================================================================
// Types
// ============================================================================

export interface SubscriptionPlan {
  id: number;
  code: string;
  name: string;
  description: string;
  price_monthly: number;
  price_yearly: number;
  currency: string;
  trial_days: number;
  max_branches: number;
  max_staff_per_branch: number;
  max_items: number;
  max_orders_per_month: number;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  features?: PlanFeature[];
  created_at: string;
  updated_at?: string;
}

export interface PlanFeature {
  id: number;
  plan_id: number;
  feature_code: string;
  feature_name: string;
  feature_type: 'boolean' | 'limit' | 'quota';
  is_enabled: boolean;
  limit_value?: number;
  quota_value?: number;
  quota_period?: string;
}

export interface BusinessSubscription {
  id: number;
  business_id: number;
  business_name?: string;
  plan_id: number;
  plan_code: string;
  plan_name?: string;
  status: 'active' | 'trial' | 'past_due' | 'cancelled' | 'suspended';
  billing_cycle: 'monthly' | 'yearly';
  current_period_start: string;
  current_period_end: string;
  trial_ends_at?: string;
  cancelled_at?: string;
  auto_renew: boolean;
  created_at: string;
}

export interface ReferralCode {
  id: number;
  code: string;
  code_type: 'referral' | 'promo' | 'partner' | 'affiliate';
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  discount_currency?: string;
  usage_limit?: number;
  usage_count: number;
  per_user_limit: number;
  referrer_reward_points?: number;
  referee_reward_points?: number;
  valid_from: string;
  valid_until?: string;
  is_active: boolean;
  is_public: boolean;
  first_payment_only: boolean;
  owner_type?: string;
  owner_id?: number;
  created_at: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  business_id: number;
  business_name?: string;
  subscription_id?: number;
  invoice_type: 'subscription' | 'addon' | 'usage' | 'refund';
  status: 'draft' | 'issued' | 'paid' | 'cancelled' | 'refunded';
  subtotal: number;
  tax_amount: number;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  total_amount: number;
  currency: string;
  issued_at: string;
  due_date: string;
  paid_at?: string;
  items?: InvoiceItem[];
}

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  tax_rate?: number;
  tax_amount?: number;
}

export interface RewardPointsBalance {
  account_type: string;
  account_id: number;
  total_points: number;
  available_points: number;
  pending_points: number;
  lifetime_earned: number;
  lifetime_redeemed: number;
}

export interface RewardPointsLedger {
  id: number;
  account_type: string;
  account_id: number;
  transaction_type: 'earn' | 'redeem' | 'expire' | 'adjust';
  points: number;
  balance_after: number;
  description: string;
  reference_type?: string;
  reference_id?: number;
  expires_at?: string;
  created_at: string;
}

// ============================================================================
// Service Class
// ============================================================================

class SubscriptionService {
  // Business Subscription APIs
  async getStatus(): Promise<BusinessSubscription> {
    return apiClient.get('/subscription/status');
  }

  async getPlans(): Promise<SubscriptionPlan[]> {
    return apiClient.get('/subscription/plans');
  }

  async getPlanByCode(code: string): Promise<SubscriptionPlan> {
    return apiClient.get(`/subscription/plans/${code}`);
  }

  async subscribe(data: {
    plan_code: string;
    billing_cycle: 'monthly' | 'yearly';
    referral_code?: string;
  }): Promise<any> {
    return apiClient.post('/subscription/subscribe', data);
  }

  async upgrade(data: {
    new_plan_code: string;
    billing_cycle: 'monthly' | 'yearly';
  }): Promise<any> {
    return apiClient.post('/subscription/upgrade', data);
  }

  /**
   * Quick activate a subscription without payment (click to enable)
   * This is a temporary method that will be replaced with proper payment flow
   */
  async quickActivate(data: {
    plan_code: string;
    billing_cycle: 'monthly' | 'yearly';
  }): Promise<{
    success: boolean;
    message: string;
    subscription_id: number;
    plan_code: string;
    plan_name: string;
    status: string;
    billing_cycle: string;
    period_end: string;
  }> {
    return apiClient.post('/subscription/quick-activate', data);
  }

  async downgrade(data: {
    new_plan_code: string;
    billing_cycle: 'monthly' | 'yearly';
  }): Promise<any> {
    return apiClient.post('/subscription/downgrade', data);
  }

  async cancel(reason?: string): Promise<any> {
    return apiClient.post('/subscription/cancel', { reason });
  }

  async reactivate(): Promise<any> {
    return apiClient.post('/subscription/reactivate');
  }

  // Razorpay Payment
  async createRazorpayOrder(data: {
    plan_code: string;
    billing_cycle: 'monthly' | 'yearly';
    referral_code?: string;
  }): Promise<{ order_id: string; amount: number; currency: string; key_id: string }> {
    return apiClient.post('/subscription/razorpay/order', data);
  }

  async verifyRazorpayPayment(data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    plan_code: string;
    billing_cycle: 'monthly' | 'yearly';
    referral_code?: string;
  }): Promise<any> {
    return apiClient.post('/subscription/razorpay/verify', data);
  }

  async getProration(newPlanCode: string, billingCycle: 'monthly' | 'yearly'): Promise<{
    current_plan: string;
    new_plan: string;
    days_remaining: number;
    credit_amount: number;
    new_plan_amount: number;
    amount_due: number;
    currency: string;
  }> {
    return apiClient.get('/subscription/proration', {
      params: { new_plan_code: newPlanCode, billing_cycle: billingCycle },
    });
  }

  // Referral Codes
  async validateReferralCode(code: string): Promise<{
    valid: boolean;
    code?: ReferralCode;
    discount_amount?: number;
    message?: string;
  }> {
    return apiClient.get(`/referral/validate?code=${code}`);
  }

  async getMyReferralCodes(): Promise<ReferralCode[]> {
    return apiClient.get('/referral/my-codes');
  }

  // Reward Points
  async getRewardPointsBalance(): Promise<RewardPointsBalance> {
    return apiClient.get('/rewards/balance');
  }

  async getRewardPointsHistory(params?: {
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<RewardPointsLedger>> {
    return apiClient.get('/rewards/history', { params });
  }

  async redeemRewardPoints(points: number): Promise<{
    redeemed_points: number;
    credit_amount: number;
    remaining_points: number;
  }> {
    return apiClient.post('/rewards/redeem', { points });
  }

  // Invoices
  async getInvoices(params?: {
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Invoice>> {
    return apiClient.get('/invoices', { params });
  }

  async getInvoiceById(id: number): Promise<Invoice> {
    return apiClient.get(`/invoices/${id}`);
  }

  async getInvoiceByNumber(invoiceNumber: string): Promise<Invoice> {
    return apiClient.get(`/invoices/number/${invoiceNumber}`);
  }

  async downloadInvoicePDF(id: number): Promise<Blob> {
    return apiClient.get(`/invoices/${id}/download`, {
      responseType: 'blob',
    });
  }

  // GST Calculator
  async calculateGST(data: {
    amount: number;
    business_state: string;
    customer_state: string;
  }): Promise<{
    subtotal: number;
    cgst_rate: number;
    cgst_amount: number;
    sgst_rate: number;
    sgst_amount: number;
    igst_rate: number;
    igst_amount: number;
    total_tax: number;
    total_amount: number;
    is_inter_state: boolean;
  }> {
    return apiClient.post('/billing/gst-calculate', data);
  }

  // ============================================================================
  // Admin APIs
  // ============================================================================

  // Admin - Plans
  async adminGetAllPlans(params?: {
    include_inactive?: boolean;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }): Promise<PaginatedResponse<SubscriptionPlan>> {
    return apiClient.get('/admin/subscription/plans', { params });
  }

  async adminCreatePlan(data: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    return apiClient.post('/admin/subscription/plans', data);
  }

  async adminUpdatePlan(id: number, data: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    return apiClient.put(`/admin/subscription/plans/${id}`, data);
  }

  async adminDeletePlan(id: number): Promise<void> {
    await apiClient.delete(`/admin/subscription/plans/${id}`);
  }

  // Admin - Subscriptions
  async adminGetAllSubscriptions(params?: {
    status?: string;
    plan_code?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<BusinessSubscription>> {
    return apiClient.get('/admin/subscription/subscriptions', { params });
  }

  async adminGetSubscriptionById(id: number): Promise<BusinessSubscription> {
    return apiClient.get(`/admin/subscription/subscriptions/${id}`);
  }

  async adminCancelSubscription(id: number, reason: string): Promise<void> {
    await apiClient.post(`/admin/subscription/subscriptions/${id}/cancel`, { reason });
  }

  async adminExtendSubscription(id: number, days: number): Promise<void> {
    await apiClient.post(`/admin/subscription/subscriptions/${id}/extend`, { days });
  }

  // Admin - Referral Codes
  async adminGetAllReferralCodes(params?: {
    code_type?: string;
    is_active?: boolean;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<ReferralCode>> {
    return apiClient.get('/admin/referral/codes', { params });
  }

  async adminGetReferralCodeById(id: number): Promise<ReferralCode> {
    return apiClient.get(`/admin/referral/codes/${id}`);
  }

  async adminCreateReferralCode(data: Partial<ReferralCode>): Promise<ReferralCode> {
    return apiClient.post('/admin/referral/codes', data);
  }

  async adminUpdateReferralCode(id: number, data: Partial<ReferralCode>): Promise<ReferralCode> {
    return apiClient.put(`/admin/referral/codes/${id}`, data);
  }

  async adminDeleteReferralCode(id: number): Promise<void> {
    await apiClient.delete(`/admin/referral/codes/${id}`);
  }

  // Admin - Reward Points
  async adminGetRewardPointsBalance(accountType: string, accountId: number): Promise<RewardPointsBalance> {
    return apiClient.get(`/admin/rewards/${accountType}/${accountId}/balance`);
  }

  async adminAdjustRewardPoints(data: {
    account_type: string;
    account_id: number;
    points: number;
    description: string;
  }): Promise<void> {
    await apiClient.post('/admin/rewards/adjust', data);
  }

  // Admin - Invoices
  async adminGetAllInvoices(params?: {
    status?: string;
    business_id?: number;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Invoice>> {
    return apiClient.get('/admin/invoices', { params });
  }

  async adminGetInvoiceById(id: number): Promise<Invoice> {
    return apiClient.get(`/admin/invoices/${id}`);
  }

  // Admin - Payment Gateway Config
  async adminGetPaymentGatewayConfig(): Promise<{
    gateway_name: string;
    is_active: boolean;
    is_test_mode: boolean;
    key_id: string;
  }> {
    return apiClient.get('/admin/payment-gateway/config');
  }

  async adminUpdatePaymentGatewayConfig(data: {
    gateway_name: string;
    key_id: string;
    key_secret: string;
    webhook_secret?: string;
    is_test_mode: boolean;
    is_active: boolean;
  }): Promise<void> {
    await apiClient.put('/admin/payment-gateway/config', data);
  }

  // Admin - State Tax Config
  async adminGetStateTaxConfigs(params?: {
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }): Promise<PaginatedResponse<{
    id: number;
    state_code: string;
    state_name: string;
    cgst_rate: number;
    sgst_rate: number;
    igst_rate: number;
    is_active: boolean;
  }>> {
    return apiClient.get('/admin/tax/states', { params });
  }

  async adminUpdateStateTaxConfig(stateCode: string, data: {
    cgst_rate: number;
    sgst_rate: number;
    igst_rate: number;
    is_active: boolean;
  }): Promise<void> {
    await apiClient.put(`/admin/tax/states/${stateCode}`, data);
  }
}

export const subscriptionService = new SubscriptionService();
export default subscriptionService;

