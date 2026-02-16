/**
 * Enhanced Inventory Service - MOT Phase 4
 * Handles inventory management
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

export interface InventoryItem {
  id: number;
  business_id: number;
  branch_id?: number;
  product_id?: number;
  name: string;
  sku: string;
  quantity: number;
  unit: string;
  reorder_level: number;
  reorder_quantity: number;
  cost_per_unit: number;
  supplier?: string;
  last_restocked?: string;
  created_at: string;
  updated_at: string;
}

export interface InventoryTransaction {
  id: number;
  inventory_item_id: number;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  reason: string;
  reference_id?: string;
  created_by: number;
  created_at: string;
}

export interface CreateInventoryItemRequest {
  business_id: number;
  branch_id?: number;
  product_id?: number;
  name: string;
  sku: string;
  quantity: number;
  unit: string;
  reorder_level: number;
  reorder_quantity: number;
  cost_per_unit: number;
  supplier?: string;
}

export interface UpdateInventoryItemRequest {
  name?: string;
  sku?: string;
  quantity?: number;
  unit?: string;
  reorder_level?: number;
  reorder_quantity?: number;
  cost_per_unit?: number;
  supplier?: string;
}

export interface CreateTransactionRequest {
  inventory_item_id: number;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  reason: string;
  reference_id?: string;
}


class EnhancedInventoryService {
  private baseUrl = '/order-inventory';

  async getInventoryItems(params?: {
    business_id?: number;
    branch_id?: number;
    low_stock?: boolean;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<InventoryItem>> {
    return apiClient.get(`${this.baseUrl}`, { params });
  }

  async getInventoryItemById(itemId: number): Promise<InventoryItem> {
    return apiClient.get(`${this.baseUrl}/${itemId}`);
  }

  async createInventoryItem(data: CreateInventoryItemRequest): Promise<InventoryItem> {
    return apiClient.post(`${this.baseUrl}`, data);
  }

  async updateInventoryItem(itemId: number, data: UpdateInventoryItemRequest): Promise<InventoryItem> {
    return apiClient.put(`${this.baseUrl}/${itemId}`, data);
  }

  async deleteInventoryItem(itemId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/${itemId}`);
  }

  async getTransactions(params?: {
    inventory_item_id?: number;
    type?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<InventoryTransaction>> {
    return apiClient.get(`${this.baseUrl}/transactions`, { params });
  }

  async createTransaction(data: CreateTransactionRequest): Promise<InventoryTransaction> {
    return apiClient.post(`${this.baseUrl}/transactions`, data);
  }

  async getLowStockItems(params?: {
    business_id?: number;
    branch_id?: number;
  }): Promise<InventoryItem[]> {
    return apiClient.get(`${this.baseUrl}/low-stock`, { params });
  }

  async getInventoryStats(params?: {
    business_id?: number;
    branch_id?: number;
  }): Promise<any> {
    return apiClient.get(`${this.baseUrl}/stats`, { params });
  }

  async bulkUpdateQuantity(updates: Array<{ item_id: number; quantity: number }>): Promise<void> {
    await apiClient.post(`${this.baseUrl}/bulk-update`, { updates });
  }
}

export const enhancedInventoryService = new EnhancedInventoryService();

