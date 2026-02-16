// Common types used across the application

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'customer' | 'business_owner' | 'admin';
  createdAt: string;
  updatedAt: string;
}

export interface Business {
  id: string;
  name: string;
  category: string;
  description?: string;
  ownerId: string;
  operationMode: 'product_listing' | 'queue_management' | 'both';
  isSetupComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: unknown;
}

// Re-export operations types (vNext)
export * from './operations';

// Re-export constants
export * from './constants';

// Re-export ownership and roles types
export * from './ownership';

// Re-export user types
export * from './user';

// Re-export contact card types
export * from './contact';

// Re-export custom field types
export * from './custom-field';

// Re-export customer history types
export * from './customer-history';

// Re-export call log types
export * from './call-log';

// Re-export customer note types
export * from './customer-note';

// Re-export station types
export * from './station';

// Re-export task types
export * from './task';

// Re-export restaurant and label types
export * from './restaurant';
