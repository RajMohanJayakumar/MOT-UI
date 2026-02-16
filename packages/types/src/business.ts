/**
 * Business Types
 * Business-related type definitions
 */

export enum BusinessStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  SUSPENDED = 'suspended',
  ACTIVE = 'active',
}


export interface Business {
  id: string;
  name: string;
  description: string;
  logo?: string;
  coverImage?: string;
  category: string;
  subcategory?: string;
  status: BusinessStatus;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessDetails extends Business {
  branches: Branch[];
  stats: BusinessStats;
  settings: BusinessSettings;
}

export type BranchType = 'owned' | 'franchise';

export interface Branch {
  id: string;
  businessId: string;
  communityId?: string;
  name: string;
  branchType: BranchType;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    latitude?: number;
    longitude?: number;
  };
  phone: string;
  email?: string;
  isActive: boolean;
  isMainBranch: boolean;
  hours: OperatingHours[];
  communityName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OperatingHours {
  dayOfWeek: number; // 0 = Sunday, 6 = Saturday
  openTime: string; // HH:mm format
  closeTime: string; // HH:mm format
  isClosed: boolean;
}

export interface BusinessStats {
  totalOrders: number;
  totalRevenue: number;
  averageRating: number;
  totalReviews: number;
  activeQueues: number;
  upcomingAppointments: number;
}

export interface BusinessSettings {
  allowOnlineOrders: boolean;
  allowQueueJoin: boolean;
  allowAppointments: boolean;
  allowTableBooking: boolean;
  allowSlotBooking: boolean;
  autoApproveOrders: boolean;
  requireDeposit: boolean;
  depositAmount?: number;
  cancellationPolicy?: string;
  notificationSettings: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    pushNotifications: boolean;
  };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  parentId?: string;
  order: number;
  isActive: boolean;
}

/**
 * Customer-facing business data for discovery and detail pages
 * Includes computed fields like rating, distance, availability
 */
export interface CustomerBusiness {
  id: string;
  name: string;
  description?: string;
  logo?: string;
  coverImage?: string;
  category: string;
  subcategory?: string;
  rating?: number;
  reviewCount?: number;
  distance?: string;
  address?: string;
  isOpen?: boolean;
  priceRange?: number; // 1-4 ($-$$$$)
  estimatedWaitTime?: string;
  availableSlots?: number;
  enabledModes?: ('orders' | 'appointments' | 'slots' | 'queue')[]; // vNext: enabled operation modes
}

