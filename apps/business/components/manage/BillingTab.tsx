'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  Search, Plus, Minus, Trash2, ShoppingCart, Receipt, User,
  CreditCard, Banknote, QrCode, X, Package,
  Briefcase, Loader2,
} from 'lucide-react';
import { Button, cn } from '@mot/ui';
import { useOrderItems, useOrderCategories } from '../../hooks/useOrderItems';
import { useServices, useServiceCategories } from '../../hooks/useServices';
import { useTaxGroups } from '../../hooks/useTax';
import { useCustomerSearch, type CustomerSearchResult } from '../../hooks/useBusiness';
import { billingService, type CreateBillItem } from '@mot/api-client';
import { toast } from 'sonner';

// ============================================================================
// TYPES
// ============================================================================

interface CartItem {
  id: string;
  item_id: number;
  item_type: 'order' | 'service';
  name: string;
  price: number;
  quantity: number;
  tax_group_id?: number;
  tax_rate?: number;
  notes?: string;
}

interface BillingTabProps {
  businessId: number;
  branchId?: number;
}

// ============================================================================
// COMPONENT
// ============================================================================

export function BillingTab({ businessId, branchId }: BillingTabProps) {
  // State
  const [activeTab, setActiveTab] = useState<'orders' | 'services'>('orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSearchResult | null>(null);
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'upi'>('cash');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [, setShowBillPreview] = useState(false);

  // Data fetching
  const { data: orderItems = [], isLoading: orderItemsLoading } = useOrderItems(businessId, { branchId });
  const { data: orderCategories = [] } = useOrderCategories(businessId, { branchId });
  const { data: services = [], isLoading: servicesLoading } = useServices(businessId, { branchId });
  const { data: serviceCategories = [] } = useServiceCategories(businessId, { branchId });
  const { data: taxGroups = [] } = useTaxGroups(businessId);
  const { data: customerResults } = useCustomerSearch(businessId, customerSearch);

  // Get current items and categories based on active tab
  const currentItems = activeTab === 'orders' ? orderItems : services;
  const currentCategories = activeTab === 'orders' ? orderCategories : serviceCategories;
  const isLoading = activeTab === 'orders' ? orderItemsLoading : servicesLoading;

  // Filter items by search and category
  const filteredItems = useMemo(() => {
    let items = currentItems as any[];
    if (selectedCategory) {
      items = items.filter((item: any) => item.category_id === selectedCategory);
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      items = items.filter((item: any) =>
        item.name?.toLowerCase().includes(query) ||
        item.sku?.toLowerCase().includes(query)
      );
    }
    return items;
  }, [currentItems, selectedCategory, searchQuery]);

  // Cart calculations
  const cartCalculations = useMemo(() => {
    let subtotal = 0;
    let totalTax = 0;
    const taxBreakdown: Record<string, { name: string; rate: number; amount: number }> = {};

    cart.forEach((item) => {
      const itemSubtotal = item.price * item.quantity;
      subtotal += itemSubtotal;

      if (item.tax_group_id && item.tax_rate) {
        const taxAmount = (itemSubtotal * item.tax_rate) / 100;
        totalTax += taxAmount;

        const taxGroup = taxGroups.find(g => g.id === item.tax_group_id);
        if (taxGroup) {
          if (taxGroup.components && taxGroup.components.length > 0) {
            taxGroup.components.forEach(comp => {
              const compAmount = (itemSubtotal * comp.rate) / 100;
              const key = comp.name;
              if (!taxBreakdown[key]) {
                taxBreakdown[key] = { name: comp.name, rate: comp.rate, amount: 0 };
              }
              taxBreakdown[key].amount += compAmount;
            });
          } else {
            const key = taxGroup.name;
            if (!taxBreakdown[key]) {
              taxBreakdown[key] = { name: taxGroup.name, rate: taxGroup.total_rate, amount: 0 };
            }
            taxBreakdown[key].amount += taxAmount;
          }
        }
      }
    });

    return {
      subtotal,
      totalTax,
      grandTotal: subtotal + totalTax,
      taxBreakdown: Object.values(taxBreakdown),
      itemCount: cart.reduce((sum, item) => sum + item.quantity, 0),
    };
  }, [cart, taxGroups]);

  // Get default tax group
  const defaultTaxGroup = useMemo(() => {
    return taxGroups.find(g => g.is_default) || null;
  }, [taxGroups]);

  // Add to cart
  const addToCart = useCallback((item: any, type: 'order' | 'service') => {
    // Use item's tax group if set, otherwise fall back to default tax group
    const itemTaxGroupId = item.tax_group_id;
    const taxGroup = itemTaxGroupId
      ? taxGroups.find(g => g.id === itemTaxGroupId)
      : defaultTaxGroup;

    setCart(prev => {
      const existing = prev.find(c => c.item_id === item.id && c.item_type === type);
      if (existing) {
        return prev.map(c =>
          c.item_id === item.id && c.item_type === type
            ? { ...c, quantity: c.quantity + 1 }
            : c
        );
      }
      return [...prev, {
        id: `${type}-${item.id}-${Date.now()}`,
        item_id: item.id,
        item_type: type,
        name: item.name,
        price: item.base_price || item.price || 0,
        quantity: 1,
        tax_group_id: taxGroup?.id,
        tax_rate: taxGroup?.total_rate || 0,
      }];
    });
  }, [taxGroups, defaultTaxGroup]);

  // Update quantity
  const updateQuantity = useCallback((id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : item;
      }
      return item;
    }).filter(item => item.quantity > 0));
  }, []);

  // Remove from cart
  const removeFromCart = useCallback((id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  }, []);

  // Clear cart
  const clearCart = useCallback(() => {
    setCart([]);
    setSelectedCustomer(null);
    setIsGuestMode(false);
    setGuestName('');
    setGuestPhone('');
  }, []);

  // Generate bill
  const handleGenerateBill = async () => {
    if (cart.length === 0) {
      toast.error('Please add items to the cart');
      return;
    }

    if (!branchId) {
      toast.error('Please select a branch first');
      return;
    }

    setIsSubmitting(true);
    try {
      const billItems: CreateBillItem[] = cart.map((item) => ({
        item_type: item.item_type,
        item_id: item.item_id,
        item_name: item.name,
        quantity: item.quantity,
        unit_price: item.price,
        tax_rate: item.tax_rate || 0,
      }));

      const billData = {
        bill_type: 'custom',
        items: billItems,
        customer_id: selectedCustomer?.id,
        customer_name: selectedCustomer?.name || (isGuestMode ? guestName : undefined),
        customer_phone: selectedCustomer?.phone_number || (isGuestMode ? guestPhone : undefined),
        payment_terms: paymentMethod,
      };

      const bill = await billingService.createBill(businessId, branchId, billData);
      toast.success(`Bill #${bill.bill_number} created successfully`);
      clearCart();
      setShowBillPreview(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create bill');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="h-full flex flex-col lg:flex-row gap-4" data-testid="billing-tab">
      {/* Left Panel - Item Selection */}
      <div className="flex-1 flex flex-col min-h-0 bg-surface rounded-xl border border-border overflow-hidden" data-testid="billing-items-panel">
        {/* Tab Switcher */}
        <div className="flex border-b border-border shrink-0">
          <button
            onClick={() => { setActiveTab('orders'); setSelectedCategory(null); }}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors',
              activeTab === 'orders'
                ? 'bg-primary text-white'
                : 'text-text-muted hover:bg-muted'
            )}
            data-testid="billing-products-tab"
          >
            <Package className="h-4 w-4" />
            Products
          </button>
          <button
            onClick={() => { setActiveTab('services'); setSelectedCategory(null); }}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors',
              activeTab === 'services'
                ? 'bg-primary text-white'
                : 'text-text-muted hover:bg-muted'
            )}
            data-testid="billing-services-tab"
          >
            <Briefcase className="h-4 w-4" />
            Services
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-border shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              type="text"
              placeholder="Search items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              data-testid="billing-search-input"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="flex gap-2 p-3 overflow-x-auto border-b border-border shrink-0">
          <button
            onClick={() => setSelectedCategory(null)}
            className={cn(
              'px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
              !selectedCategory
                ? 'bg-primary text-white'
                : 'bg-muted text-text-muted hover:bg-muted/80'
            )}
          >
            All
          </button>
          {currentCategories.map((cat: any) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                'px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
                selectedCategory === cat.id
                  ? 'bg-primary text-white'
                  : 'bg-muted text-text-muted hover:bg-muted/80'
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Items Grid */}
        <div className="flex-1 overflow-y-auto p-3" data-testid="billing-items-container">
          {isLoading ? (
            <div className="flex items-center justify-center h-32" data-testid="billing-items-loading">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-text-muted" data-testid="billing-no-items">
              <Package className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">No items found</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 gap-3" data-testid="billing-items-grid">
              {filteredItems.map((item: any) => (
                <button
                  key={item.id}
                  onClick={() => addToCart(item, activeTab === 'orders' ? 'order' : 'service')}
                  className="flex flex-col p-3 rounded-xl border border-border bg-background hover:border-primary hover:shadow-md transition-all text-left group"
                  data-testid={`billing-item-${item.id}`}
                >
                  {item.image_url ? (
                    <div className="w-full aspect-square rounded-lg bg-muted mb-2 overflow-hidden">
                      <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-full aspect-square rounded-lg bg-muted mb-2 flex items-center justify-center">
                      {activeTab === 'orders' ? (
                        <Package className="h-8 w-8 text-text-muted/50" />
                      ) : (
                        <Briefcase className="h-8 w-8 text-text-muted/50" />
                      )}
                    </div>
                  )}
                  <p className="text-sm font-medium line-clamp-2 mb-1 group-hover:text-primary transition-colors">
                    {item.name}
                  </p>
                  <p className="text-sm font-semibold text-primary">
                    {formatCurrency(item.base_price || item.price || 0)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Cart */}
      <div className="w-full lg:w-96 flex flex-col bg-surface rounded-xl border border-border overflow-hidden" data-testid="billing-cart-panel">
        {/* Cart Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" />
            <span className="font-semibold">Cart</span>
            {cart.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-primary text-white text-xs" data-testid="billing-cart-count">
                {cartCalculations.itemCount}
              </span>
            )}
          </div>
          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="text-sm text-red-500 hover:text-red-600 transition-colors"
              data-testid="billing-clear-cart"
            >
              Clear
            </button>
          )}
        </div>

        {/* Customer Selection */}
        <div className="p-3 border-b border-border shrink-0 space-y-2">
          <div className="flex gap-2">
            <button
              onClick={() => setIsGuestMode(false)}
              className={cn(
                'flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-colors',
                !isGuestMode ? 'bg-primary text-white' : 'bg-muted text-text-muted'
              )}
            >
              Customer
            </button>
            <button
              onClick={() => setIsGuestMode(true)}
              className={cn(
                'flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-colors',
                isGuestMode ? 'bg-primary text-white' : 'bg-muted text-text-muted'
              )}
            >
              Guest
            </button>
          </div>

          {!isGuestMode ? (
            selectedCustomer ? (
              <div className="flex items-center justify-between p-2 rounded-lg bg-primary/10 border border-primary/20">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm font-medium">{selectedCustomer.name}</p>
                    <p className="text-xs text-text-muted">{selectedCustomer.phone_number}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedCustomer(null)} className="p-1 hover:bg-muted rounded">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="text"
                  placeholder="Search customer..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-sm"
                />
                {customerSearch.length >= 2 && customerResults && customerResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border rounded-lg shadow-lg z-10 max-h-32 overflow-y-auto">
                    {customerResults.map((customer: CustomerSearchResult) => (
                      <button
                        key={customer.id}
                        onClick={() => { setSelectedCustomer(customer); setCustomerSearch(''); }}
                        className="w-full p-2 text-left hover:bg-muted text-sm"
                      >
                        <p className="font-medium">{customer.name}</p>
                        <p className="text-xs text-text-muted">{customer.phone_number}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          ) : (
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Guest name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
              <input
                type="tel"
                placeholder="Phone (optional)"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2" data-testid="billing-cart-items">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-text-muted" data-testid="billing-cart-empty">
              <ShoppingCart className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">Cart is empty</p>
              <p className="text-xs">Tap items to add</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50" data-testid={`billing-cart-item-${item.id}`}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" data-testid="billing-cart-item-name">{item.name}</p>
                  <p className="text-xs text-text-muted" data-testid="billing-cart-item-price">
                    {formatCurrency(item.price)} × {item.quantity}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => updateQuantity(item.id, -1)}
                    className="p-1 rounded bg-background border border-border hover:bg-muted"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, 1)}
                    className="p-1 rounded bg-background border border-border hover:bg-muted"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="p-1 rounded text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart Summary */}
        {cart.length > 0 && (
          <div className="border-t border-border p-4 space-y-3 shrink-0" data-testid="billing-cart-summary">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-text-muted">Subtotal</span>
                <span data-testid="billing-subtotal">{formatCurrency(cartCalculations.subtotal)}</span>
              </div>
              {cartCalculations.taxBreakdown.map((tax, idx) => (
                <div key={idx} className="flex justify-between text-xs text-text-muted" data-testid={`billing-tax-${idx}`}>
                  <span data-testid="billing-tax-name">{tax.name} ({tax.rate}%)</span>
                  <span data-testid="billing-tax-amount">{formatCurrency(tax.amount)}</span>
                </div>
              ))}
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-border">
                <span>Total</span>
                <span className="text-primary" data-testid="billing-total">{formatCurrency(cartCalculations.grandTotal)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="flex gap-2" data-testid="billing-payment-methods">
              {(['cash', 'card', 'upi'] as const).map((method) => (
                <button
                  key={method}
                  onClick={() => setPaymentMethod(method)}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-medium transition-colors',
                    paymentMethod === method
                      ? 'bg-primary text-white'
                      : 'bg-muted text-text-muted hover:bg-muted/80'
                  )}
                  data-testid={`billing-payment-${method}`}
                >
                  {method === 'cash' && <Banknote className="h-3 w-3" />}
                  {method === 'card' && <CreditCard className="h-3 w-3" />}
                  {method === 'upi' && <QrCode className="h-3 w-3" />}
                  {method.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Generate Bill Button */}
            <Button
              onClick={handleGenerateBill}
              disabled={isSubmitting || cart.length === 0}
              className="w-full"
              data-testid="billing-generate-bill"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Receipt className="h-4 w-4 mr-2" />
              )}
              Generate Bill
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
