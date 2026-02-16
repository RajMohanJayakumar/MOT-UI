/**
 * Products API Service
 * Handles all product, variant, modifier, category, and inventory operations
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

// Types
export interface Product {
  id: number;
  business_id: number;
  category_id?: number;
  name: string;
  description: string;
  base_price: number;
  images: string[]; // JSON array
  sku?: string;
  track_inventory?: boolean;
  is_available: boolean;
  is_active: boolean;
  preparation_time: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  name: string;
  sku?: string;
  price_adjustment: number;
  is_available: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ModifierGroup {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  selection_type: 'single' | 'multiple';
  min_selections: number;
  max_selections: number;
  is_required: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ModifierItem {
  id: number;
  group_id: number;
  name: string;
  price: number;
  price_adjustment: number;
  is_available: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductCategory {
  id: number;
  business_id: number;
  name: string;
  description?: string;
  image_url?: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Inventory {
  id: number;
  product_id: number;
  variant_id?: number;
  quantity: number;
  low_stock_threshold: number;
  unit: string;
  last_restocked_at?: string;
  created_at: string;
  updated_at: string;
}

export interface InventoryHistory {
  id: number;
  inventory_id: number;
  adjustment_type: 'restock' | 'sale' | 'waste' | 'manual';
  quantity_change: number;
  quantity_before: number;
  quantity_after: number;
  reason?: string;
  adjusted_by: number;
  created_at: string;
}

// API Functions

export const productsApi = {
  // Products
  getProducts: async (): Promise<Product[]> => {
    const response = await fetch(`${API_BASE_URL}/products`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch products');
    const data = await response.json();
    return data.data;
  },

  getProduct: async (productId: number): Promise<Product> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch product');
    const data = await response.json();
    return data.data;
  },

  createProduct: async (product: Partial<Product>): Promise<Product> => {
    const response = await fetch(`${API_BASE_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(product),
    });
    if (!response.ok) throw new Error('Failed to create product');
    const data = await response.json();
    return data.data;
  },

  updateProduct: async (productId: number, product: Partial<Product>): Promise<Product> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(product),
    });
    if (!response.ok) throw new Error('Failed to update product');
    const data = await response.json();
    return data.data;
  },

  deleteProduct: async (productId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete product');
  },

  // Variants
  getVariants: async (productId: number): Promise<ProductVariant[]> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}/variants`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch variants');
    const data = await response.json();
    return data.data;
  },

  createVariant: async (productId: number, variant: Partial<ProductVariant>): Promise<ProductVariant> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}/variants`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(variant),
    });
    if (!response.ok) throw new Error('Failed to create variant');
    const data = await response.json();
    return data.data;
  },

  updateVariant: async (variantId: number, variant: Partial<ProductVariant>): Promise<ProductVariant> => {
    const response = await fetch(`${API_BASE_URL}/variants/${variantId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(variant),
    });
    if (!response.ok) throw new Error('Failed to update variant');
    const data = await response.json();
    return data.data;
  },

  deleteVariant: async (variantId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/variants/${variantId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete variant');
  },

  // Modifier Groups
  getModifierGroups: async (): Promise<ModifierGroup[]> => {
    const response = await fetch(`${API_BASE_URL}/modifier-groups`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch modifier groups');
    const data = await response.json();
    return data.data;
  },

  createModifierGroup: async (group: Partial<ModifierGroup>): Promise<ModifierGroup> => {
    const response = await fetch(`${API_BASE_URL}/modifier-groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(group),
    });
    if (!response.ok) throw new Error('Failed to create modifier group');
    const data = await response.json();
    return data.data;
  },

  updateModifierGroup: async (groupId: number, group: Partial<ModifierGroup>): Promise<ModifierGroup> => {
    const response = await fetch(`${API_BASE_URL}/modifier-groups/${groupId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(group),
    });
    if (!response.ok) throw new Error('Failed to update modifier group');
    const data = await response.json();
    return data.data;
  },

  deleteModifierGroup: async (groupId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/modifier-groups/${groupId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete modifier group');
  },

  // Modifier Items
  getModifierItems: async (groupId: number): Promise<ModifierItem[]> => {
    const response = await fetch(`${API_BASE_URL}/modifier-groups/${groupId}/items`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch modifier items');
    const data = await response.json();
    return data.data;
  },

  createModifierItem: async (groupId: number, item: Partial<ModifierItem>): Promise<ModifierItem> => {
    const response = await fetch(`${API_BASE_URL}/modifier-groups/${groupId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(item),
    });
    if (!response.ok) throw new Error('Failed to create modifier item');
    const data = await response.json();
    return data.data;
  },

  updateModifierItem: async (itemId: number, item: Partial<ModifierItem>): Promise<ModifierItem> => {
    const response = await fetch(`${API_BASE_URL}/modifier-items/${itemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(item),
    });
    if (!response.ok) throw new Error('Failed to update modifier item');
    const data = await response.json();
    return data.data;
  },

  deleteModifierItem: async (itemId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/modifier-items/${itemId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete modifier item');
  },

  // Categories
  getCategories: async (): Promise<ProductCategory[]> => {
    const response = await fetch(`${API_BASE_URL}/product-categories`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch categories');
    const data = await response.json();
    return data.data;
  },

  createCategory: async (category: Partial<ProductCategory>): Promise<ProductCategory> => {
    const response = await fetch(`${API_BASE_URL}/product-categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(category),
    });
    if (!response.ok) throw new Error('Failed to create category');
    const data = await response.json();
    return data.data;
  },

  updateCategory: async (categoryId: number, category: Partial<ProductCategory>): Promise<ProductCategory> => {
    const response = await fetch(`${API_BASE_URL}/product-categories/${categoryId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(category),
    });
    if (!response.ok) throw new Error('Failed to update category');
    const data = await response.json();
    return data.data;
  },

  deleteCategory: async (categoryId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/product-categories/${categoryId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete category');
  },

  // Inventory
  getInventory: async (productId: number): Promise<Inventory> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}/inventory`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch inventory');
    const data = await response.json();
    return data.data;
  },

  updateInventory: async (productId: number, inventory: Partial<Inventory>): Promise<Inventory> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}/inventory`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(inventory),
    });
    if (!response.ok) throw new Error('Failed to update inventory');
    const data = await response.json();
    return data.data;
  },

  adjustInventory: async (productId: number, adjustment: {
    quantity_change: number;
    adjustment_type: 'restock' | 'sale' | 'waste' | 'manual';
    reason?: string;
  }): Promise<Inventory> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}/inventory/adjust`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(adjustment),
    });
    if (!response.ok) throw new Error('Failed to adjust inventory');
    const data = await response.json();
    return data.data;
  },

  getInventoryHistory: async (productId: number): Promise<InventoryHistory[]> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}/inventory/history`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to fetch inventory history');
    const data = await response.json();
    return data.data;
  },

  // Product Images
  uploadProductImage: async (productId: number, file: File): Promise<{ image_url: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(`${API_BASE_URL}/products/${productId}/images`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    if (!response.ok) throw new Error('Failed to upload product image');
    const data = await response.json();
    return data.data;
  },

  deleteProductImage: async (productId: number, imageUrl: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/products/${productId}/images`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ image_url: imageUrl }),
    });
    if (!response.ok) throw new Error('Failed to delete product image');
  },
};

