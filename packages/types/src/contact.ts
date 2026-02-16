/**
 * Contact Card Types
 * Type definitions for contact cards and related entities
 */

export type ContactableEntityType = 'customer' | 'branch' | 'business_user' | 'business';

export interface ContactCard {
  id: number;
  type: ContactableEntityType;
  displayName: string;
  primaryPhone?: string;
  secondaryPhone?: string;
  email?: string;
  avatarUrl?: string;
  address?: ContactAddress;
  metadata?: Record<string, unknown>;
}

export interface ContactAddress {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface ContactCardProps {
  contact: ContactCard;
  showCallButton?: boolean;
  showEmailButton?: boolean;
  showHistoryButton?: boolean;
  onCall?: (phone: string) => void;
  onEmail?: (email: string) => void;
  onViewHistory?: (contactId: number, contactType: ContactableEntityType) => void;
  compact?: boolean;
}

