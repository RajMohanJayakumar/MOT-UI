/**
 * Enhanced Product Service for MOT Phase 4
 * Handles all product/menu management API calls
 */

import { apiClient } from '../core/http-client';

// ============================================
// Types
// ============================================

export interface Product {
  id: number;
  business_id: number;
  branch_id?: number;
  category_id: number;
  name: string;
  description: string;
  price: number;
  image_url?: string;
  is_available: boolean;
  is_featured: boolean;
  preparation_time?: number;
  calories?: number;
  allergens?: string[];
  tags?: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductCategory {
  id: number;
  business_id: number;
  branch_id?: number;
  name: string;
  description?: string;
  image_url?: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductModifier {
  id: number;
  product_id: number;
  name: string;
  type: 'single' | 'multiple';
  is_required: boolean;
  min_selections?: number;
  max_selections?: number;
  sort_order: number;
}

export interface ModifierOption {
  id: number;
  modifier_id: number;
  name: string;
  price: number;
  is_available: boolean;
  sort_order: number;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  name: string;
  price: number;
  is_available: boolean;
  sort_order: number;
}

export interface CreateProductRequest {
  business_id: number;
  branch_id?: number;
  category_id: number;
  name: string;
  description: string;
  price: number;
  image_url?: string;
  is_available?: boolean;
  is_featured?: boolean;
  preparation_time?: number;
  calories?: number;
  allergens?: string[];
  tags?: string[];
}

export interface UpdateProductRequest extends Partial<Omit<CreateProductRequest, 'business_id'>> {}

export interface CreateCategoryRequest {
  business_id: number;
  branch_id?: number;
  name: string;
  description?: string;
  image_url?: string;
  sort_order?: number;
}

export interface UpdateCategoryRequest extends Partial<Omit<CreateCategoryRequest, 'business_id'>> {}

export interface ProductListParams {
  page?: number;
  page_size?: number;
  category_id?: number;
  is_available?: boolean;
  is_featured?: boolean;
  search?: string;
  tags?: string[];
  sort_by?: 'name' | 'price' | 'sort_order' | 'created_at';
  sort_order?: 'asc' | 'desc';
}

// ============================================
// Service
// ============================================

export const enhancedProductService = {
  // ============================================
  // Product CRUD
  // ============================================

  /**
   * Get products for business/branch
   */
  async getProducts(
    businessId: number,
    branchId?: number,
    params?: ProductListParams
  ): Promise<PaginatedResponse<Product>> {
    const url = branchId
      ? `/businesses/${businessId}/branches/${branchId}/products`
      : `/businesses/${businessId}/products`;

    return apiClient.get<PaginatedResponse<Product>>(url, {
      params,
    });
  },

  /**
   * Get product by ID
   */
  async getProductById(productId: number): Promise<Product> {
    return apiClient.get<Product>(`/products/${productId}`);
  },

  /**
   * Create product
   */
  async createProduct(data: CreateProductRequest): Promise<Product> {
    const { business_id, branch_id, ...productData } = data;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/products`
      : `/businesses/${business_id}/products`;

    return apiClient.post<Product>(url, productData);
  },

  /**
   * Update product
   */
  async updateProduct(productId: number, data: UpdateProductRequest): Promise<Product> {
    return apiClient.put<Product>(`/products/${productId}`, data);
  },

  /**
   * Delete product
   */
  async deleteProduct(productId: number): Promise<void> {
    await apiClient.delete(`/products/${productId}`)
  },

  /**
   * Update product availability
   */
  async updateAvailability(productId: number, isAvailable: boolean): Promise<Product> {
    return apiClient.put<Product>(
      `/products/${productId}/availability`,
      { is_available: isAvailable }
    );
  },

  /**
   * Bulk update availability
   */
  async bulkUpdateAvailability(
    productIds: number[],
    isAvailable: boolean
  ): Promise<{ updated_count: number }> {
    return apiClient.put('/products/bulk/availability', {
      product_ids: productIds,
      is_available: isAvailable,
    });
  },

  // ============================================
  // Category Management
  // ============================================

  /**
   * Get product categories
   */
  async getCategories(businessId: number, branchId?: number): Promise<ProductCategory[]> {
    const url = branchId
      ? `/businesses/${businessId}/branches/${branchId}/product-categories`
      : `/businesses/${businessId}/product-categories`;

    return apiClient.get<ProductCategory[]>(url);
  },

  /**
   * Create category
   */
  async createCategory(data: CreateCategoryRequest): Promise<ProductCategory> {
    const { business_id, branch_id, ...categoryData } = data;
    const url = branch_id
      ? `/businesses/${business_id}/branches/${branch_id}/product-categories`
      : `/businesses/${business_id}/product-categories`;

    return apiClient.post<ProductCategory>(url, categoryData);
  },

  /**
   * Update category
   */
  async updateCategory(
    categoryId: number,
    data: UpdateCategoryRequest
  ): Promise<ProductCategory> {
    return apiClient.put<ProductCategory>(
      `/product-categories/${categoryId}`,
      data
    );
  },

  /**
   * Delete category
   */
  async deleteCategory(categoryId: number): Promise<void> {
    await apiClient.delete(`/product-categories/${categoryId}`)
  },

  /**
   * Reorder categories
   */
  async reorderCategories(categoryIds: number[]): Promise<void> {
    await apiClient.put('/product-categories/reorder', {
      category_ids: categoryIds,
    })
  },

  // ============================================
  // Modifiers & Variants
  // ============================================

  /**
   * Get product modifiers
   */
  async getModifiers(productId: number): Promise<ProductModifier[]> {
    return apiClient.get<ProductModifier[]>(
      `/products/${productId}/modifiers`
    );
  },

  /**
   * Get modifier options
   */
  async getModifierOptions(modifierId: number): Promise<ModifierOption[]> {
    return apiClient.get<ModifierOption[]>(
      `/modifiers/${modifierId}/options`
    );
  },

  /**
   * Get product variants
   */
  async getVariants(productId: number): Promise<ProductVariant[]> {
    return apiClient.get<ProductVariant[]>(
      `/products/${productId}/variants`
    );
  },
};

export default enhancedProductService;

