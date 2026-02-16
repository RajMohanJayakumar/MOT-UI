/**
 * Cart Types
 * Type definitions for shopping cart
 */

import { MenuItem, CustomizationOption } from './restaurant';

export interface CartItem {
  id: string; // Unique cart item ID
  menuItem?: MenuItem; // Optional - may not be present in all responses
  quantity: number;
  customizations?: SelectedCustomization[]; // Optional
  specialInstructions?: string;
  subtotal?: number; // Optional - Price * quantity + customizations
  price?: number; // Optional - individual item price
}

export interface SelectedCustomization {
  customizationId: string;
  customizationName: string;
  options: CustomizationOption[];
}

export interface Cart {
  items: CartItem[];
  restaurantId: string | null;
  restaurantName: string | null;
  subtotal: number;
  deliveryFee: number;
  tax: number;
  discount: number;
  total: number;
  couponCode?: string;
}

export interface CartSummary {
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  tax: number;
  discount: number;
  total: number;
}

