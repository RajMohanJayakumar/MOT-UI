/**
 * Restaurant Types
 * Type definitions for restaurants, menus, and items
 */

export interface Restaurant {
  id: string;
  name: string;
  description: string;
  cuisine?: string[]; // Optional - may not be present in all responses
  category: string;
  rating?: number; // Optional - may not be present for new restaurants
  reviewCount?: number; // Optional - may not be present for new restaurants
  priceRange?: 1 | 2 | 3 | 4; // Optional - $ to $$$$
  deliveryTime?: string; // Optional - e.g., "30-45 min"
  deliveryFee?: number; // Optional - delivery fee amount
  minimumOrder?: number; // Optional - minimum order amount
  isOpen: boolean;
  isFeatured: boolean;
  images?: string[]; // Optional - may not be present in all responses
  logo: string;
  address?: RestaurantAddress; // Optional - may not be present in all responses
  operatingHours?: OperatingHours; // Optional - may not be present in all responses
  tags?: string[]; // Optional - may not be present in all responses
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  latitude?: number;
  longitude?: number;
}

export interface OperatingHours {
  monday: DayHours;
  tuesday: DayHours;
  wednesday: DayHours;
  thursday: DayHours;
  friday: DayHours;
  saturday: DayHours;
  sunday: DayHours;
}

export interface DayHours {
  isOpen: boolean;
  openTime: string; // e.g., "09:00"
  closeTime: string; // e.g., "22:00"
}

export interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  displayOrder: number;
  items?: MenuItem[]; // Optional - may not be present in all responses
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number; // For discounts
  images: string[];
  category: string;
  categoryId: string;
  isAvailable: boolean;
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  spiceLevel?: 0 | 1 | 2 | 3; // 0 = none, 3 = very spicy
  calories?: number;
  preparationTime?: string;
  tags: string[];
  customizations?: MenuItemCustomization[];
  restaurantId: string;
  rating?: number; // Average rating
  reviewCount?: number; // Number of reviews
  labels?: ItemLabel[]; // Generic labels (diet, allergen, etc.)
}

// ============================================
// GENERIC LABEL SYSTEM TYPES
// ============================================

/** Label attached to an item */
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

/** Label group (e.g., DIET, ALLERGEN, SIZE) */
export interface LabelGroup {
  id: number;
  business_id?: number;
  template_id?: number;
  code: string;
  name: string;
  description?: string;
  icon?: string;
  color: string;
  applies_to: string;
  selection_mode: 'single' | 'multiple';
  is_required: boolean;
  is_visible_to_customer: boolean;
  sort_order: number;
  is_active: boolean;
  labels?: Label[];
  created_at: string;
  updated_at: string;
}

/** Individual label within a group */
export interface Label {
  id: number;
  group_id: number;
  code: string;
  name: string;
  short_name?: string;
  description?: string;
  icon?: string;
  image_url?: string;
  color?: string;
  sort_order: number;
  is_default: boolean;
  is_active: boolean;
  group_code?: string;
  group_name?: string;
  created_at: string;
  updated_at: string;
}

/** Label template for quick setup */
export interface LabelTemplate {
  id: number;
  code: string;
  name: string;
  description?: string;
  business_category_id?: number;
  icon?: string;
  is_active: boolean;
  sort_order: number;
}

/** Template label definition */
export interface TemplateLabel {
  id: number;
  template_id: number;
  group_code: string;
  group_name: string;
  group_icon?: string;
  group_color?: string;
  group_applies_to: string;
  group_selection_mode: 'single' | 'multiple';
  label_code: string;
  label_name: string;
  label_short_name?: string;
  label_icon?: string;
  label_color?: string;
  label_sort_order: number;
}

/** Item with labels response */
export interface ItemWithLabels {
  id: number;
  business_id: number;
  branch_id?: number;
  category_id: number;
  name: string;
  description?: string;
  price: number;
  image_url?: string;
  is_available: boolean;
  is_active: boolean;
  preparation_time: number;
  sort_order: number;
  available_from?: string;
  available_until?: string;
  quantity_limit: number;
  quantity_booked: number;
  default_station_id?: number;
  station_assignment_mode: string;
  created_at: string;
  updated_at: string;
  labels: ItemLabel[];
}

export interface MenuItemCustomization {
  id: string;
  name: string;
  type: 'single' | 'multiple';
  required: boolean;
  options: CustomizationOption[];
}

export interface CustomizationOption {
  id: string;
  name: string;
  price: number;
  isDefault?: boolean;
}

export interface RestaurantFilters {
  search?: string;
  category?: string;
  cuisine?: string[];
  priceRange?: number[];
  rating?: number;
  isOpen?: boolean;
  deliveryFee?: number;
  sortBy?: 'rating' | 'deliveryTime' | 'distance' | 'name';
  sortOrder?: 'asc' | 'desc';
}

export interface RestaurantListResponse {
  restaurants: Restaurant[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

