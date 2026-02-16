/**
 * Review Badges System
 * Badge types and criteria for reviewers
 */

export type BadgeType = 
  | 'verified_buyer'
  | 'top_reviewer'
  | 'early_adopter'
  | 'helpful_reviewer'
  | 'photo_contributor'
  | 'detailed_reviewer'
  | 'loyal_customer';

export interface ReviewBadge {
  type: BadgeType;
  label: string;
  icon: string;
  color: string;
  bgColor: string;
  borderColor: string;
  description: string;
  criteria: string;
}

export const badgeDefinitions: Record<BadgeType, ReviewBadge> = {
  verified_buyer: {
    type: 'verified_buyer',
    label: 'Verified Buyer',
    icon: '✓',
    color: 'text-green-700',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    description: 'Purchased this product',
    criteria: 'Review from confirmed purchase',
  },
  top_reviewer: {
    type: 'top_reviewer',
    label: 'Top Reviewer',
    icon: '⭐',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
    description: 'Highly rated reviewer',
    criteria: '10+ reviews with average 4+ stars',
  },
  early_adopter: {
    type: 'early_adopter',
    label: 'Early Adopter',
    icon: '🚀',
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    description: 'Among first reviewers',
    criteria: 'Among first 10 reviewers of a product',
  },
  helpful_reviewer: {
    type: 'helpful_reviewer',
    label: 'Helpful Reviewer',
    icon: '👍',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    description: 'Writes helpful reviews',
    criteria: '50+ helpful votes received',
  },
  photo_contributor: {
    type: 'photo_contributor',
    label: 'Photo Contributor',
    icon: '📸',
    color: 'text-pink-700',
    bgColor: 'bg-pink-50',
    borderColor: 'border-pink-200',
    description: 'Shares photos in reviews',
    criteria: '5+ reviews with photos',
  },
  detailed_reviewer: {
    type: 'detailed_reviewer',
    label: 'Detailed Reviewer',
    icon: '📝',
    color: 'text-indigo-700',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
    description: 'Writes detailed reviews',
    criteria: '10+ reviews with 200+ characters',
  },
  loyal_customer: {
    type: 'loyal_customer',
    label: 'Loyal Customer',
    icon: '💎',
    color: 'text-cyan-700',
    bgColor: 'bg-cyan-50',
    borderColor: 'border-cyan-200',
    description: 'Frequent customer',
    criteria: '20+ purchases from this business',
  },
};

/**
 * Customer review statistics for badge calculation
 */
export interface CustomerReviewStats {
  totalReviews: number;
  averageRating: number;
  totalHelpfulVotes: number;
  reviewsWithPhotos: number;
  detailedReviews: number; // Reviews with 200+ characters
  totalPurchases: number;
  isVerifiedPurchase?: boolean;
  reviewPosition?: number; // Position among all reviews for a product (1 = first)
}

/**
 * Calculate which badges a customer has earned
 */
export function calculateBadges(stats: CustomerReviewStats): BadgeType[] {
  const badges: BadgeType[] = [];

  // Verified Buyer
  if (stats.isVerifiedPurchase) {
    badges.push('verified_buyer');
  }

  // Top Reviewer
  if (stats.totalReviews >= 10 && stats.averageRating >= 4) {
    badges.push('top_reviewer');
  }

  // Early Adopter
  if (stats.reviewPosition && stats.reviewPosition <= 10) {
    badges.push('early_adopter');
  }

  // Helpful Reviewer
  if (stats.totalHelpfulVotes >= 50) {
    badges.push('helpful_reviewer');
  }

  // Photo Contributor
  if (stats.reviewsWithPhotos >= 5) {
    badges.push('photo_contributor');
  }

  // Detailed Reviewer
  if (stats.detailedReviews >= 10) {
    badges.push('detailed_reviewer');
  }

  // Loyal Customer
  if (stats.totalPurchases >= 20) {
    badges.push('loyal_customer');
  }

  return badges;
}

/**
 * Get badge definition by type
 */
export function getBadgeDefinition(type: BadgeType): ReviewBadge {
  return badgeDefinitions[type];
}

/**
 * Get all badge definitions
 */
export function getAllBadgeDefinitions(): ReviewBadge[] {
  return Object.values(badgeDefinitions);
}

/**
 * Sort badges by priority (most important first)
 */
export function sortBadgesByPriority(badges: BadgeType[]): BadgeType[] {
  const priority: BadgeType[] = [
    'verified_buyer',
    'top_reviewer',
    'helpful_reviewer',
    'loyal_customer',
    'photo_contributor',
    'detailed_reviewer',
    'early_adopter',
  ];

  return badges.sort((a, b) => {
    const aIndex = priority.indexOf(a);
    const bIndex = priority.indexOf(b);
    return aIndex - bIndex;
  });
}

/**
 * Get progress towards next badge
 */
export function getBadgeProgress(stats: CustomerReviewStats): Array<{
  badge: ReviewBadge;
  earned: boolean;
  progress: number; // 0-100
  remaining: string;
}> {
  const progress: Array<{
    badge: ReviewBadge;
    earned: boolean;
    progress: number;
    remaining: string;
  }> = [];

  // Top Reviewer
  const topReviewerEarned = stats.totalReviews >= 10 && stats.averageRating >= 4;
  const topReviewerProgress = Math.min(100, (stats.totalReviews / 10) * 100);
  progress.push({
    badge: badgeDefinitions.top_reviewer,
    earned: topReviewerEarned,
    progress: topReviewerProgress,
    remaining: topReviewerEarned 
      ? 'Earned!' 
      : `${10 - stats.totalReviews} more reviews needed`,
  });

  // Helpful Reviewer
  const helpfulReviewerEarned = stats.totalHelpfulVotes >= 50;
  const helpfulReviewerProgress = Math.min(100, (stats.totalHelpfulVotes / 50) * 100);
  progress.push({
    badge: badgeDefinitions.helpful_reviewer,
    earned: helpfulReviewerEarned,
    progress: helpfulReviewerProgress,
    remaining: helpfulReviewerEarned 
      ? 'Earned!' 
      : `${50 - stats.totalHelpfulVotes} more helpful votes needed`,
  });

  // Photo Contributor
  const photoContributorEarned = stats.reviewsWithPhotos >= 5;
  const photoContributorProgress = Math.min(100, (stats.reviewsWithPhotos / 5) * 100);
  progress.push({
    badge: badgeDefinitions.photo_contributor,
    earned: photoContributorEarned,
    progress: photoContributorProgress,
    remaining: photoContributorEarned 
      ? 'Earned!' 
      : `${5 - stats.reviewsWithPhotos} more reviews with photos needed`,
  });

  // Detailed Reviewer
  const detailedReviewerEarned = stats.detailedReviews >= 10;
  const detailedReviewerProgress = Math.min(100, (stats.detailedReviews / 10) * 100);
  progress.push({
    badge: badgeDefinitions.detailed_reviewer,
    earned: detailedReviewerEarned,
    progress: detailedReviewerProgress,
    remaining: detailedReviewerEarned 
      ? 'Earned!' 
      : `${10 - stats.detailedReviews} more detailed reviews needed`,
  });

  // Loyal Customer
  const loyalCustomerEarned = stats.totalPurchases >= 20;
  const loyalCustomerProgress = Math.min(100, (stats.totalPurchases / 20) * 100);
  progress.push({
    badge: badgeDefinitions.loyal_customer,
    earned: loyalCustomerEarned,
    progress: loyalCustomerProgress,
    remaining: loyalCustomerEarned 
      ? 'Earned!' 
      : `${20 - stats.totalPurchases} more purchases needed`,
  });

  return progress;
}

