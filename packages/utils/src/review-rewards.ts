/**
 * Review Rewards System
 * Points and rewards for writing reviews
 */

export interface RewardRule {
  id: string;
  name: string;
  description: string;
  points: number;
  icon: string;
  condition: (_review: ReviewSubmission) => boolean;
}

export interface ReviewSubmission {
  rating: number;
  title?: string;
  comment: string;
  images?: string[];
  isVerifiedPurchase?: boolean;
}

export interface RewardEarned {
  rule: RewardRule;
  points: number;
}

/**
 * Reward rules for review submissions
 */
export const rewardRules: RewardRule[] = [
  {
    id: 'base_review',
    name: 'Review Submitted',
    description: 'Base points for writing a review',
    points: 10,
    icon: '⭐',
    condition: () => true, // Always awarded
  },
  {
    id: 'verified_purchase',
    name: 'Verified Purchase',
    description: 'Bonus for reviewing a verified purchase',
    points: 5,
    icon: '✓',
    condition: (review) => review.isVerifiedPurchase === true,
  },
  {
    id: 'with_title',
    name: 'Titled Review',
    description: 'Bonus for adding a title to your review',
    points: 3,
    icon: '📝',
    condition: (review) => !!review.title && review.title.trim().length > 0,
  },
  {
    id: 'detailed_review',
    name: 'Detailed Review',
    description: 'Bonus for writing a detailed review (200+ characters)',
    points: 10,
    icon: '📖',
    condition: (review) => review.comment.length >= 200,
  },
  {
    id: 'with_photo',
    name: 'Photo Included',
    description: 'Bonus for including photos (per photo, max 3)',
    points: 5,
    icon: '📸',
    condition: (review) => !!review.images && review.images.length > 0,
  },
  {
    id: 'high_rating',
    name: 'Positive Feedback',
    description: 'Bonus for giving 5-star rating',
    points: 5,
    icon: '🌟',
    condition: (review) => review.rating === 5,
  },
];

/**
 * Calculate rewards earned for a review submission
 */
export function calculateRewards(review: ReviewSubmission): RewardEarned[] {
  const earned: RewardEarned[] = [];

  for (const rule of rewardRules) {
    if (rule.condition(review)) {
      let points = rule.points;

      // Special handling for photo bonus (multiply by number of photos, max 3)
      if (rule.id === 'with_photo' && review.images) {
        const photoCount = Math.min(review.images.length, 3);
        points = rule.points * photoCount;
      }

      earned.push({ rule, points });
    }
  }

  return earned;
}

/**
 * Calculate total points earned
 */
export function calculateTotalPoints(rewards: RewardEarned[]): number {
  return rewards.reduce((total, reward) => total + reward.points, 0);
}

/**
 * Get reward summary message
 */
export function getRewardSummary(rewards: RewardEarned[]): string {
  const total = calculateTotalPoints(rewards);
  const bonuses = rewards.filter(r => r.rule.id !== 'base_review');

  if (bonuses.length === 0) {
    return `You earned ${total} points for your review!`;
  }

  const bonusNames = bonuses.map(r => r.rule.name).join(', ');
  return `You earned ${total} points! (Base: 10 + Bonuses: ${bonusNames})`;
}

/**
 * Reward tier system
 */
export interface RewardTier {
  id: string;
  name: string;
  minPoints: number;
  maxPoints: number | null;
  benefits: string[];
  icon: string;
  color: string;
  bgColor: string;
}

export const rewardTiers: RewardTier[] = [
  {
    id: 'bronze',
    name: 'Bronze Reviewer',
    minPoints: 0,
    maxPoints: 99,
    benefits: ['10% off next order', 'Early access to new products'],
    icon: '🥉',
    color: 'text-orange-700',
    bgColor: 'bg-orange-50',
  },
  {
    id: 'silver',
    name: 'Silver Reviewer',
    minPoints: 100,
    maxPoints: 499,
    benefits: ['15% off next order', 'Free delivery', 'Priority support'],
    icon: '🥈',
    color: 'text-gray-700',
    bgColor: 'bg-gray-50',
  },
  {
    id: 'gold',
    name: 'Gold Reviewer',
    minPoints: 500,
    maxPoints: 999,
    benefits: ['20% off next order', 'Free delivery', 'VIP support', 'Exclusive events'],
    icon: '🥇',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-50',
  },
  {
    id: 'platinum',
    name: 'Platinum Reviewer',
    minPoints: 1000,
    maxPoints: null,
    benefits: ['25% off all orders', 'Free delivery', 'VIP support', 'Exclusive events', 'Beta access'],
    icon: '💎',
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
  },
];

/**
 * Get current tier based on points
 */
export function getCurrentTier(points: number): RewardTier {
  for (let i = rewardTiers.length - 1; i >= 0; i--) {
    const tier = rewardTiers[i];
    if (points >= tier.minPoints) {
      return tier;
    }
  }
  return rewardTiers[0];
}

/**
 * Get next tier and progress
 */
export function getNextTierProgress(points: number): {
  currentTier: RewardTier;
  nextTier: RewardTier | null;
  progress: number; // 0-100
  pointsNeeded: number;
} {
  const currentTier = getCurrentTier(points);
  const currentIndex = rewardTiers.findIndex(t => t.id === currentTier.id);
  const nextTier = currentIndex < rewardTiers.length - 1 ? rewardTiers[currentIndex + 1] : null;

  if (!nextTier) {
    return {
      currentTier,
      nextTier: null,
      progress: 100,
      pointsNeeded: 0,
    };
  }

  const pointsInCurrentTier = points - currentTier.minPoints;
  const pointsNeededForNextTier = nextTier.minPoints - currentTier.minPoints;
  const progress = Math.min(100, (pointsInCurrentTier / pointsNeededForNextTier) * 100);
  const pointsNeeded = nextTier.minPoints - points;

  return {
    currentTier,
    nextTier,
    progress,
    pointsNeeded,
  };
}

/**
 * Redeem points for discount
 */
export interface RedemptionOption {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  icon: string;
}

export const redemptionOptions: RedemptionOption[] = [
  {
    id: 'discount_5',
    name: '5% Off',
    description: '5% discount on your next order',
    pointsCost: 50,
    discountType: 'percentage',
    discountValue: 5,
    icon: '🎟️',
  },
  {
    id: 'discount_10',
    name: '10% Off',
    description: '10% discount on your next order',
    pointsCost: 100,
    discountType: 'percentage',
    discountValue: 10,
    icon: '🎫',
  },
  {
    id: 'discount_15',
    name: '15% Off',
    description: '15% discount on your next order',
    pointsCost: 150,
    discountType: 'percentage',
    discountValue: 15,
    icon: '🎁',
  },
  {
    id: 'free_delivery',
    name: 'Free Delivery',
    description: 'Free delivery on your next order',
    pointsCost: 75,
    discountType: 'fixed',
    discountValue: 0,
    icon: '🚚',
  },
  {
    id: 'discount_20',
    name: '20% Off',
    description: '20% discount on your next order',
    pointsCost: 200,
    discountType: 'percentage',
    discountValue: 20,
    icon: '🏆',
  },
];

/**
 * Check if user can redeem an option
 */
export function canRedeem(points: number, option: RedemptionOption): boolean {
  return points >= option.pointsCost;
}

