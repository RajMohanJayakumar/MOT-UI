'use client';

import { useState, useMemo } from 'react';
import { X, Search, User, Phone, Mail, Plus, Minus, ShoppingCart, Loader2, Trash2 } from 'lucide-react';
import { Button, cn } from '@mot/ui';
import { useCreateOrder, type CreateOrderRequest, type CreateOrderItemRequest } from '../hooks/useBusinessOrders';
import { useOrderItems } from '../hooks/useOrderItems';
import { StationPicker, type StationPickerValue } from './manage/StationPicker';

interface CreateOrderModalProps {
  businessId: number;
  branchId?: number;
  onClose: () => void;
  onSuccess?: () => void;
}

interface CartItem {
  item_id: number;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
}

export function CreateOrderModal({ businessId, branchId, onClose, onSuccess }: CreateOrderModalProps) {
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [stationValue, setStationValue] = useState<StationPickerValue>({
    stationId: undefined,
    assignmentMode: 'unassigned',
  });
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    order_type: 'dine_in' as 'dine_in' | 'takeaway' | 'delivery' | 'pickup',
    notes: '',
  });

  const { data: items, isLoading: itemsLoading } = useOrderItems(businessId, { branchId });
  const createOrder = useCreateOrder();

  // Filter items based on search
  const filteredItems = useMemo(() => {
    if (!items) return [];
    if (!itemSearchQuery.trim()) return items;
    const query = itemSearchQuery.toLowerCase();
    return items.filter((item: any) =>
      item.name?.toLowerCase().includes(query) ||
      item.sku?.toLowerCase().includes(query)
    );
  }, [items, itemSearchQuery]);

  // Calculate totals
  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  const addToCart = (item: any) => {
    setCart(prev => {
      const existing = prev.find(c => c.item_id === item.id);
      if (existing) {
        return prev.map(c => c.item_id === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { item_id: item.id, name: item.name, price: item.base_price || item.price || 0, quantity: 1 }];
    });
  };

  const updateQuantity = (itemId: number, delta: number) => {
    setCart(prev => prev.map(c => {
      if (c.item_id === itemId) {
        const newQty = c.quantity + delta;
        return newQty > 0 ? { ...c, quantity: newQty } : c;
      }
      return c;
    }).filter(c => c.quantity > 0));
  };

  const removeFromCart = (itemId: number) => {
    setCart(prev => prev.filter(c => c.item_id !== itemId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('Please add at least one item to the order');
      return;
    }

    const orderItems: CreateOrderItemRequest[] = cart.map(c => ({
      item_id: c.item_id,
      item_name: c.name,
      quantity: c.quantity,
      unit_price: c.price,
      special_instructions: c.notes,
    }));

    const data: CreateOrderRequest = {
      business_id: businessId,
      branch_id: branchId,
      order_type: formData.order_type,
      notes: formData.notes || undefined,
      items: orderItems,
      // Station assignment
      station_id: stationValue.stationId,
      station_assignment_mode: stationValue.assignmentMode,
      // Optional customer info
      customer_name: formData.customer_name || undefined,
      customer_phone: formData.customer_phone || undefined,
      customer_email: formData.customer_email || undefined,
    };

    try {
      await createOrder.mutateAsync(data);
      onSuccess?.();
      onClose();
    } catch (err: any) {
      console.error('Failed to create order:', err);
      alert(`Failed to create order: ${err.message || 'Unknown error'}`);
    }
  };

  // Only require items in cart - customer info is optional
  const isValid = cart.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-background rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold">Create Order</h2>
            <p className="text-sm text-text-muted">Create an order on behalf of a customer</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col lg:flex-row">
          {/* Left Panel - Items & Order Details */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 border-b lg:border-b-0 lg:border-r border-border">
            {/* Order Type */}
            <div>
              <label className="block text-sm font-medium text-text mb-2">Order Type</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['dine_in', 'takeaway', 'delivery', 'pickup'] as const).map((type) => (
                  <button key={type} type="button" onClick={() => setFormData({ ...formData, order_type: type })}
                    className={cn("py-2 px-3 rounded-lg text-sm font-medium transition-colors capitalize",
                      formData.order_type === type ? "bg-primary text-white" : "bg-muted hover:bg-muted/80 text-text")}>
                    {type.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Station Assignment */}
            {formData.order_type === 'dine_in' && branchId && (
              <div>
                <label className="block text-sm font-medium text-text mb-2">Station Assignment</label>
                <StationPicker
                  value={stationValue}
                  onChange={setStationValue}
                  branchId={branchId}
                />
              </div>
            )}

            {/* Items Selection */}
            <div>
              <label className="block text-sm font-medium text-text mb-2">Add Items</label>
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input type="text" placeholder="Search items..." value={itemSearchQuery}
                  onChange={(e) => setItemSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  data-testid="item-search-input" />
              </div>
              <div className="max-h-48 overflow-y-auto space-y-2 rounded-xl border border-border p-2">
                {itemsLoading ? (
                  <div className="flex items-center justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-text-muted" /></div>
                ) : filteredItems.length === 0 ? (
                  <p className="text-center py-4 text-sm text-text-muted">No items found</p>
                ) : (
                  filteredItems.slice(0, 20).map((item: any) => (
                    <div key={item.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted transition-colors">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{item.name}</p>
                        <p className="text-xs text-text-muted">${(item.base_price || item.price || 0).toFixed(2)}</p>
                      </div>
                      <Button type="button" variant="ghost" size="sm" onClick={() => addToCart(item)} data-testid={`add-item-${item.id}`}>
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Optional Customer Info */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-text">Customer Info (optional)</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input type="text" value={formData.customer_name}
                  onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                  placeholder="Customer name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  data-testid="order-customer-name" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                  <input type="tel" value={formData.customer_phone}
                    onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                    placeholder="Phone"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    data-testid="order-customer-phone" />
                </div>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                  <input type="email" value={formData.customer_email}
                    onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
                    placeholder="Email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    data-testid="order-customer-email" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Cart */}
          <div className="w-full lg:w-80 flex flex-col shrink-0">
            <div className="p-4 sm:p-6 flex-1 overflow-y-auto">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <ShoppingCart className="w-4 h-4" /> Cart ({cart.length})
              </h3>
              {cart.length === 0 ? (
                <p className="text-sm text-text-muted text-center py-8">No items in cart</p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.item_id} className="p-3 rounded-xl bg-muted/50">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{item.name}</p>
                          <p className="text-xs text-text-muted">${item.price.toFixed(2)} each</p>
                        </div>
                        <button type="button" onClick={() => removeFromCart(item.item_id)} className="p-1 text-red-500 hover:bg-red-50 rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => updateQuantity(item.item_id, -1)}
                            className="w-7 h-7 rounded-lg bg-background border border-border flex items-center justify-center hover:bg-muted">
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center font-medium text-sm">{item.quantity}</span>
                          <button type="button" onClick={() => updateQuantity(item.item_id, 1)}
                            className="w-7 h-7 rounded-lg bg-background border border-border flex items-center justify-center hover:bg-muted">
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <p className="font-semibold text-sm">${(item.price * item.quantity).toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cart Footer */}
            <div className="p-4 sm:p-6 border-t border-border bg-muted/30">
              <div className="flex justify-between mb-4">
                <span className="font-medium">Subtotal</span>
                <span className="font-bold text-lg">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
                <Button type="submit" disabled={!isValid || createOrder.isPending} className="flex-1" data-testid="create-order-submit">
                  {createOrder.isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating...</> : 'Create Order'}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

