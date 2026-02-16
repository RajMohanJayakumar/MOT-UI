/**
 * Tax Service - MOT Phase 4
 * Handles tax groups, tax tags, and tax calculations
 */

import { apiClient } from '../core/http-client';

// ============================================
// TAX GROUP TYPES
// ============================================

export interface TaxComponent {
  name: string;
  rate: number;
  type?: string;
}

export interface TaxGroup {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  tax_type: 'inclusive' | 'exclusive';
  total_rate: number;
  components?: TaxComponent[];
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateTaxGroupRequest {
  name: string;
  description?: string;
  tax_type: 'inclusive' | 'exclusive';
  total_rate: number;
  components?: TaxComponent[];
  is_default?: boolean;
}

export interface UpdateTaxGroupRequest {
  name?: string;
  description?: string;
  tax_type?: 'inclusive' | 'exclusive';
  total_rate?: number;
  components?: TaxComponent[];
  is_default?: boolean;
  is_active?: boolean;
}

// ============================================
// TAX CALCULATION TYPES
// ============================================

export interface TaxCalculationItem {
  item_id?: number;
  item_type: 'service' | 'order_item';
  base_price: number;
  quantity: number;
  tax_group_id?: number;
  category_id?: number;
}

export interface TaxCalculationResult {
  items: Array<{
    item_id?: number;
    item_type: string;
    base_price: number;
    quantity: number;
    subtotal: number;
    tax_amount: number;
    total: number;
    tax_group?: TaxGroup;
    tax_breakdown?: Array<{
      name: string;
      rate: number;
      amount: number;
    }>;
  }>;
  summary: {
    subtotal: number;
    total_tax: number;
    grand_total: number;
    tax_by_group: Array<{
      group_id: number;
      group_name: string;
      tax_type: string;
      taxable_amount: number;
      tax_amount: number;
      components?: Array<{
        name: string;
        rate: number;
        amount: number;
      }>;
    }>;
  };
}

// ============================================
// TAX SERVICE
// ============================================

class TaxService {
  private baseUrl = '/businesses';

  // ============================================
  // TAX GROUP METHODS
  // ============================================

  async getTaxGroups(businessId: number): Promise<TaxGroup[]> {
    const response = await apiClient.get(`${this.baseUrl}/${businessId}/tax-groups`);
    return response.data;
  }

  async createTaxGroup(businessId: number, data: CreateTaxGroupRequest): Promise<TaxGroup> {
    const response = await apiClient.post(`${this.baseUrl}/${businessId}/tax-groups`, data);
    return response.data;
  }

  async getTaxGroup(businessId: number, groupId: number): Promise<TaxGroup> {
    const response = await apiClient.get(`${this.baseUrl}/${businessId}/tax-groups/${groupId}`);
    return response.data;
  }

  async updateTaxGroup(businessId: number, groupId: number, data: UpdateTaxGroupRequest): Promise<void> {
    await apiClient.put(`${this.baseUrl}/${businessId}/tax-groups/${groupId}`, data);
  }

  async deleteTaxGroup(businessId: number, groupId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/${businessId}/tax-groups/${groupId}`);
  }

  // ============================================
  // TAX CALCULATION METHODS
  // ============================================

  async calculateTax(businessId: number, items: TaxCalculationItem[]): Promise<TaxCalculationResult> {
    const response = await apiClient.post(`${this.baseUrl}/${businessId}/calculate-tax`, { items });
    return response.data;
  }

  async resolveTaxForItem(
    businessId: number,
    itemType: 'service' | 'order_item',
    itemId: number
  ): Promise<TaxGroup | null> {
    const response = await apiClient.get(`${this.baseUrl}/${businessId}/calculate-tax/resolve`, {
      params: { item_type: itemType, item_id: itemId },
    });
    return response.data;
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  formatTaxRate(rate: number): string {
    return `${rate.toFixed(2)}%`;
  }

  formatTaxAmount(amount: number, currency = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  }

  getTaxTypeLabel(taxType: 'inclusive' | 'exclusive'): string {
    return taxType === 'inclusive' ? 'Included in price' : 'Added to price';
  }

  getTaxTypeBadgeColor(taxType: 'inclusive' | 'exclusive'): string {
    return taxType === 'inclusive' ? 'green' : 'blue';
  }
}

export const taxService = new TaxService();

