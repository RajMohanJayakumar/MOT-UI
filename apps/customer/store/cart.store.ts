/**
 * Cart Store
 * Zustand store for shopping cart management
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  id: string; // Unique cart item ID (generated client-side)
  itemId: number; // Menu item ID from backend
  businessId: number; // Business ID
  name: string;
  description?: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  notes?: string;
}

interface CartState {
  items: CartItem[];
  businessId: number | null;
  businessName: string | null;
  
  // Actions
  addItem: (item: Omit<CartItem, 'id'>) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  updateNotes: (id: string, notes: string) => void;
  clearCart: () => void;
  setBusinessInfo: (businessId: number, businessName: string) => void;
  
  // Computed
  getTotal: () => number;
  getItemCount: () => number;
  getSubtotal: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      businessId: null,
      businessName: null,

      addItem: (item) => {
        const state = get();
        
        // Check if adding from a different business
        if (state.businessId && state.businessId !== item.businessId) {
          // Clear cart if switching businesses
          if (confirm('Adding items from a different business will clear your current cart. Continue?')) {
            set({
              items: [{
                ...item,
                id: `${item.itemId}-${Date.now()}`,
              }],
              businessId: item.businessId,
            });
          }
          return;
        }

        // Check if item already exists in cart
        const existingItem = state.items.find(i => i.itemId === item.itemId);
        
        if (existingItem) {
          // Update quantity
          set({
            items: state.items.map(i =>
              i.id === existingItem.id
                ? { ...i, quantity: i.quantity + item.quantity }
                : i
            ),
          });
        } else {
          // Add new item
          set({
            items: [
              ...state.items,
              {
                ...item,
                id: `${item.itemId}-${Date.now()}`,
              },
            ],
            businessId: item.businessId,
          });
        }
      },

      removeItem: (id) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        }));
      },

      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id);
          return;
        }
        
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, quantity } : item
          ),
        }));
      },

      updateNotes: (id, notes) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, notes } : item
          ),
        }));
      },

      clearCart: () => {
        set({
          items: [],
          businessId: null,
          businessName: null,
        });
      },

      setBusinessInfo: (businessId, businessName) => {
        set({ businessId, businessName });
      },

      getTotal: () => {
        const state = get();
        return state.items.reduce((total, item) => total + item.price * item.quantity, 0);
      },

      getItemCount: () => {
        const state = get();
        return state.items.reduce((count, item) => count + item.quantity, 0);
      },

      getSubtotal: () => {
        return get().getTotal();
      },
    }),
    {
      name: 'mot-cart-storage',
    }
  )
);

