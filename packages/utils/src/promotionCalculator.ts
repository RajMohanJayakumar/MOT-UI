// Local type definitions for promotion calculator
// These are simplified versions of the full types for the calculator's needs

export interface PromotionService {
  id: number;
  name: string;
  base_price: number;
  discounted_price?: number;
  category_id?: number;
}

export interface PromotionRule {
  id: number;
  name: string;
  is_active: boolean;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  valid_from?: string;
  valid_until?: string;
  time_start?: string;
  time_end?: string;
  min_order_value?: number;
  category_id?: number;
  service_id?: number;
}

export interface CartItem {
  service: PromotionService;
  quantity: number;
}

export interface PromotionDiscount {
  promotion: PromotionRule;
  discountAmount: number;
  appliedTo: string; // Description of what the discount applies to
}

export interface CheckoutCalculation {
  subtotal: number;
  discounts: PromotionDiscount[];
  totalDiscount: number;
  finalTotal: number;
}

/**
 * Calculate applicable promotions for a cart
 */
export function calculatePromotions(
  cart: CartItem[],
  promotions: PromotionRule[],
  currentTime?: Date
): CheckoutCalculation {
  const now = currentTime || new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentTimeString = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;

  // Calculate subtotal
  const subtotal = cart.reduce((sum, item) => {
    const price = item.service.discounted_price || item.service.base_price;
    return sum + price * item.quantity;
  }, 0);

  const discounts: PromotionDiscount[] = [];

  // Filter and apply promotions
  for (const promotion of promotions) {
    // Check if promotion is active
    if (!promotion.is_active) continue;

    // Check date validity
    if (promotion.valid_from) {
      const validFrom = new Date(promotion.valid_from);
      if (now < validFrom) continue;
    }
    if (promotion.valid_until) {
      const validUntil = new Date(promotion.valid_until);
      if (now > validUntil) continue;
    }

    // Check time validity (for happy hour promotions)
    if (promotion.time_start && promotion.time_end) {
      if (currentTimeString < promotion.time_start || currentTimeString > promotion.time_end) {
        continue;
      }
    }

    // Check minimum order value
    if (promotion.min_order_value && subtotal < promotion.min_order_value) {
      continue;
    }

    // Apply promotion based on type
    let discountAmount = 0;
    let appliedTo = '';

    if (promotion.category_id) {
      // Category-specific promotion
      const categoryItems = cart.filter(
        (item) => item.service.category_id === promotion.category_id
      );
      if (categoryItems.length === 0) continue;

      const categoryTotal = categoryItems.reduce((sum, item) => {
        const price = item.service.discounted_price || item.service.base_price;
        return sum + price * item.quantity;
      }, 0);

      discountAmount = calculateDiscountAmount(categoryTotal, promotion);
      appliedTo = `Category items`;
    } else if (promotion.service_id) {
      // Service-specific promotion
      const serviceItems = cart.filter((item) => item.service.id === promotion.service_id);
      if (serviceItems.length === 0) continue;

      const serviceTotal = serviceItems.reduce((sum, item) => {
        const price = item.service.discounted_price || item.service.base_price;
        return sum + price * item.quantity;
      }, 0);

      discountAmount = calculateDiscountAmount(serviceTotal, promotion);
      const serviceName = serviceItems[0].service.name;
      appliedTo = serviceName;
    } else {
      // Cart-wide promotion
      discountAmount = calculateDiscountAmount(subtotal, promotion);
      appliedTo = 'Entire order';
    }

    if (discountAmount > 0) {
      discounts.push({
        promotion,
        discountAmount,
        appliedTo,
      });
    }
  }

  // Calculate total discount (don't stack discounts, take the best one)
  const totalDiscount = discounts.length > 0 ? Math.max(...discounts.map((d) => d.discountAmount)) : 0;

  // Get the best discount
  const bestDiscount = discounts.find((d) => d.discountAmount === totalDiscount);

  return {
    subtotal,
    discounts: bestDiscount ? [bestDiscount] : [],
    totalDiscount,
    finalTotal: Math.max(0, subtotal - totalDiscount),
  };
}

/**
 * Calculate discount amount based on promotion type
 */
function calculateDiscountAmount(amount: number, promotion: PromotionRule): number {
  if (promotion.discount_type === 'percentage') {
    return (amount * promotion.discount_value) / 100;
  } else if (promotion.discount_type === 'fixed') {
    return Math.min(promotion.discount_value, amount);
  }
  return 0;
}

/**
 * Format promotion description for display
 */
export function formatPromotionDescription(promotion: PromotionRule): string {
  let description = '';

  if (promotion.discount_type === 'percentage') {
    description = `${promotion.discount_value}% off`;
  } else if (promotion.discount_type === 'fixed') {
    description = `$${promotion.discount_value} off`;
  }

  if (promotion.time_start && promotion.time_end) {
    description += ` (${promotion.time_start} - ${promotion.time_end})`;
  }

  if (promotion.min_order_value) {
    description += ` on orders over $${promotion.min_order_value}`;
  }

  return description;
}

