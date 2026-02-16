/**
 * Order Types
 * Type definitions for orders
 */

import { CartItem } from './cart';
import { Address } from './restaurant';

export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PREPARING = 'preparing',
  READY = 'ready',
  OUT_FOR_DELIVERY = 'out_for_delivery',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

export enum PaymentMethod {
  CASH = 'cash',
  CARD = 'card',
  WALLET = 'wallet',
}

export enum DeliveryType {
  DELIVERY = 'delivery',
  PICKUP = 'pickup',
}

export interface Order {
  id: string;
  orderNumber?: string; // Optional - may not be present in all responses
  customerId?: string; // Optional
  restaurantId?: string; // Optional
  restaurantName?: string; // Optional
  restaurant?: { // Optional - full restaurant object
    name?: string;
    address?: Address;
    phone?: string;
  };
  items?: CartItem[]; // Optional - may not be present in all responses
  status: OrderStatus | string; // Allow string for unknown statuses
  deliveryType?: DeliveryType; // Optional
  deliveryAddress?: Address;
  paymentMethod?: PaymentMethod; // Optional
  subtotal?: number; // Optional
  deliveryFee?: number; // Optional
  tax?: number; // Optional
  discount?: number; // Optional
  total?: number; // Optional
  specialInstructions?: string;
  estimatedDeliveryTime?: string;
  actualDeliveryTime?: string;
  createdAt: string;
  updatedAt?: string; // Optional
  timeline?: OrderTimelineEvent[]; // Optional

  // Customer info (for staff-created orders)
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;

  // PIN to Complete fields (for staff-created orders)
  completionPin?: string; // 6-digit PIN for order completion verification
  completionQrCode?: string; // QR code data for order completion verification
  pinVerifiedAt?: string; // Timestamp when PIN was verified
  pinVerifiedBy?: number; // Staff user who verified the PIN

  // Creator info
  createdBy?: number;
  createdByRole?: 'customer' | 'staff' | 'admin';
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  timestamp: string;
  message: string;
}

export interface CreateOrderRequest {
  restaurantId: string;
  items: CartItem[];
  deliveryType: DeliveryType;
  deliveryAddress?: Address;
  paymentMethod: PaymentMethod;
  specialInstructions?: string;
  couponCode?: string;

  // Station assignment (new creation mode system)
  creationModeCode?: string; // NO_STATION, ASSIGN_STATION_NOW, CREATE_BOOKING_AND_ASSIGN, ATTACH_TO_EXISTING_ASSIGNMENT, AUTO_ASSIGN_STATION
  stationRequest?: {
    stationId?: number;
    existingAssignmentId?: number;
    existingSessionId?: number;
    startTime?: string;
    endTime?: string;
    partySize?: number;
    notes?: string;
    preferredStationKind?: string;
    preferredAreaId?: number;
    preferredMinCapacity?: number;
  };
}

export interface OrderListResponse {
  orders: Order[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

