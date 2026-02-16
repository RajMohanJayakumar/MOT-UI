/**
 * Enhanced Item Service - MOT Phase 4
 * Handles items, modifiers, and variants
 */

import { apiClient } from '../core/http-client';
import { PaginatedResponse } from './business.service';

export interface ItemLabel {
  id: number;
  code: string;
  name: string;
  short_name?: string;
  icon?: string;
  color?: string;
  group_code: string;
  group_name: string;
}

export interface Item {
  id: number;
  business_id: number;
  // branch_id removed - items are now created at business level and activated per branch
  name: string;
  description: string;
  category: string;
  price: number;
  image_url?: string;
  is_available: boolean;
  preparation_time?: number;
  calories?: number;
  allergens?: string[];
  labels?: ItemLabel[];
  created_at: string;
  updated_at: string;
}

// Legacy alias for backward compatibility
export type MenuItem = Item;

export interface ItemModifier {
  id: number;
  item_id: number;
  name: string;
  type: 'single' | 'multiple';
  is_required: boolean;
  min_selections?: number;
  max_selections?: number;
  options: ModifierOption[];
}

// Legacy alias for backward compatibility
export type MenuModifier = ItemModifier;

export interface ModifierOption {
  id: number;
  modifier_id: number;
  name: string;
  price_adjustment: number;
  is_available: boolean;
}

export interface ItemVariant {
  id: number;
  item_id: number;
  name: string;
  price: number;
  is_available: boolean;
}

// Legacy alias for backward compatibility
export type MenuVariant = ItemVariant;

export interface CreateItemRequest {
  business_id: number;
  branch_id?: number;
  name: string;
  description: string;
  category: string;
  price: number;
  image_url?: string;
  preparation_time?: number;
  calories?: number;
  allergens?: string[];
}

// Legacy alias for backward compatibility
export type CreateMenuItemRequest = CreateItemRequest;

export interface UpdateItemRequest {
  name?: string;
  description?: string;
  category?: string;
  price?: number;
  image_url?: string;
  is_available?: boolean;
  preparation_time?: number;
  calories?: number;
  allergens?: string[];
}

// Legacy alias for backward compatibility
export type UpdateMenuItemRequest = UpdateItemRequest;


class EnhancedItemService {
  private baseUrl = '/biz';

  async getItems(businessId: number, params?: {
    branch_id?: number;
    category?: string;
    is_available?: boolean;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Item>> {
    return apiClient.get(`${this.baseUrl}/${businessId}/items`, { params });
  }

  async getItemsWithLabels(businessId: number, params?: {
    available_only?: boolean;
    is_available?: boolean;
  }): Promise<Item[]> {
    const queryParams: Record<string, string> = {};
    if (params?.available_only || params?.is_available) {
      queryParams.available_only = 'true';
    }
    return apiClient.get(`${this.baseUrl}/${businessId}/items-with-labels`, { params: queryParams });
  }

  async getItemById(businessId: number, itemId: number): Promise<Item> {
    return apiClient.get(`${this.baseUrl}/${businessId}/items/${itemId}`);
  }

  async createItem(businessId: number, data: CreateItemRequest): Promise<Item> {
    return apiClient.post(`${this.baseUrl}/${businessId}/items`, data);
  }

  async updateItem(businessId: number, itemId: number, data: UpdateItemRequest): Promise<Item> {
    return apiClient.put(`${this.baseUrl}/${businessId}/items/${itemId}`, data);
  }

  async deleteItem(businessId: number, itemId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/${businessId}/items/${itemId}`);
  }

  async getModifiers(businessId: number, itemId: number): Promise<ItemModifier[]> {
    return apiClient.get(`${this.baseUrl}/${businessId}/items/${itemId}/modifiers`);
  }

  async createModifier(businessId: number, itemId: number, data: any): Promise<ItemModifier> {
    return apiClient.post(`${this.baseUrl}/${businessId}/items/${itemId}/modifiers`, data);
  }

  async updateModifier(businessId: number, modifierId: number, data: any): Promise<ItemModifier> {
    return apiClient.put(`${this.baseUrl}/${businessId}/modifiers/${modifierId}`, data);
  }

  async deleteModifier(businessId: number, modifierId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/${businessId}/modifiers/${modifierId}`);
  }

  async getVariants(businessId: number, itemId: number): Promise<ItemVariant[]> {
    return apiClient.get(`${this.baseUrl}/${businessId}/items/${itemId}/variants`);
  }

  async createVariant(businessId: number, itemId: number, data: any): Promise<ItemVariant> {
    return apiClient.post(`${this.baseUrl}/${businessId}/items/${itemId}/variants`, data);
  }

  async updateVariant(businessId: number, variantId: number, data: any): Promise<ItemVariant> {
    return apiClient.put(`${this.baseUrl}/${businessId}/variants/${variantId}`, data);
  }

  async deleteVariant(businessId: number, variantId: number): Promise<void> {
    await apiClient.delete(`${this.baseUrl}/${businessId}/variants/${variantId}`);
  }

  async getCategories(businessId: number): Promise<string[]> {
    return apiClient.get(`${this.baseUrl}/${businessId}/categories`);
  }
}

export const enhancedItemService = new EnhancedItemService();

// Legacy alias for backward compatibility
export const enhancedMenuService = enhancedItemService;

// Legacy menuService for self-order flow compatibility
class MenuService {
  async getMenuItems(businessId: number, branchId?: number): Promise<PaginatedResponse<Item>> {
    return enhancedItemService.getItems(businessId, { branch_id: branchId, is_available: true });
  }
}

export const menuService = new MenuService();
