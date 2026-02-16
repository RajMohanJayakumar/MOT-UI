'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { Store, MapPin, ShoppingCart, Plus, Minus, ArrowLeft, Loader2, AlertCircle, CheckCircle, User, Phone, Mail, X } from 'lucide-react';
import { cn } from '@mot/ui';
import { selfOrderTokenService, menuService, type MenuItem, enhancedOrderService } from '@mot/api-client';
import { useQuery, useMutation } from '@tanstack/react-query';
import Link from 'next/link';

/**
 * Self-Order Flow Page
 *
 * Shows after code validation:
 * 1. Displays business info and menu
 * 2. Allows adding items to cart
 * 3. Optionally collects customer info
 * 4. Places order and shows confirmation
 */
export default function SelfOrderFlowPage() {
  const params = useParams();
  const tokenId = params.tokenId as string;

  const [cart, setCart] = useState<Map<number, { item: MenuItem; quantity: number }>>(new Map());
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [showCustomerInfoModal, setShowCustomerInfoModal] = useState(false);
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    phone: '',
    email: '',
  });

  // Fetch token details
  const { data: token, isLoading: tokenLoading, error: tokenError } = useQuery({
    queryKey: ['self-order-token', tokenId],
    queryFn: async () => {
      const response = await selfOrderTokenService.getById(Number(tokenId));
      return response;
    },
    enabled: !!tokenId,
  });

  // Fetch menu items for the business
  const { data: menuItems, isLoading: menuLoading } = useQuery({
    queryKey: ['menu-items', token?.business_id, token?.branch_id],
    queryFn: async () => {
      if (!token?.business_id) return [];
      const response = await menuService.getMenuItems(token.business_id, token.branch_id);
      return response.data || [];
    },
    enabled: !!token?.business_id,
  });

  // Place order mutation
  const placeOrderMutation = useMutation({
    mutationFn: async () => {
      if (!token) throw new Error('Token not found');

      const items = Array.from(cart.values()).map(({ item, quantity }) => ({
        item_id: item.id,
        item_name: item.name,
        quantity,
        unit_price: item.price,
      }));

      const order = await enhancedOrderService.createOrder({
        business_id: token.business_id,
        branch_id: token.branch_id,
        order_type: token.table_number ? 'dine_in' : 'takeaway',
        items,
        table_number: token.table_number || undefined,
        // Include optional customer info
        customer_name: customerInfo.name || undefined,
        customer_phone: customerInfo.phone || undefined,
        customer_email: customerInfo.email || undefined,
      });

      // Mark token as used
      await selfOrderTokenService.markAsUsed(token.id);

      return order;
    },
    onSuccess: (order) => {
      setOrderPlaced(true);
      setOrderNumber(order.order_number);
      setShowCustomerInfoModal(false);
    },
  });

  // Handle place order button click - show customer info modal
  const handlePlaceOrderClick = () => {
    setShowCustomerInfoModal(true);
  };

  // Submit order (from modal)
  const handleSubmitOrder = () => {
    placeOrderMutation.mutate();
  };

  // Skip customer info and place order directly
  const handleSkipAndOrder = () => {
    setCustomerInfo({ name: '', phone: '', email: '' });
    placeOrderMutation.mutate();
  };

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const newCart = new Map(prev);
      const existing = newCart.get(item.id);
      if (existing) {
        newCart.set(item.id, { item, quantity: existing.quantity + 1 });
      } else {
        newCart.set(item.id, { item, quantity: 1 });
      }
      return newCart;
    });
  };

  const removeFromCart = (itemId: number) => {
    setCart((prev) => {
      const newCart = new Map(prev);
      const existing = newCart.get(itemId);
      if (existing && existing.quantity > 1) {
        newCart.set(itemId, { ...existing, quantity: existing.quantity - 1 });
      } else {
        newCart.delete(itemId);
      }
      return newCart;
    });
  };

  const cartTotal = Array.from(cart.values()).reduce(
    (sum, { item, quantity }) => sum + item.price * quantity,
    0
  );

  const cartItemCount = Array.from(cart.values()).reduce(
    (sum, { quantity }) => sum + quantity,
    0
  );

  // Loading state
  if (tokenLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (tokenError || !token) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <AlertCircle className="w-16 h-16 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Invalid or Expired Code</h2>
          <p className="text-muted-foreground mb-6">
            This code is no longer valid. Please scan a new QR code or enter a different code.
          </p>
          <Link
            href="/self-order"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium"
          >
            <ArrowLeft className="w-5 h-5" />
            Try Again
          </Link>
        </div>
      </div>
    );
  }

  // Order placed success state
  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Order Placed!</h2>
          <p className="text-muted-foreground mb-4">
            Your order has been sent to the kitchen
          </p>
          {orderNumber && (
            <div className="bg-muted rounded-xl p-4 mb-6">
              <p className="text-sm text-muted-foreground">Order Number</p>
              <p className="text-3xl font-bold font-mono">{orderNumber}</p>
            </div>
          )}
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium"
          >
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-background border-b border-border sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <Link href="/self-order" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <div className="flex items-start gap-3">
            <Store className="w-8 h-8 text-primary flex-shrink-0 mt-1" />
            <div>
              <h1 className="text-xl font-bold">{token.business_name}</h1>
              {token.branch_name && (
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {token.branch_name}
                </p>
              )}
              {token.table_number && (
                <p className="text-sm text-muted-foreground">Table: {token.table_number}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Menu Items */}
	          <div className="container mx-auto px-4 py-6">
        <h2 className="text-lg font-semibold mb-4">Menu</h2>

        {menuLoading ? (
          <div className="text-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
            <p className="mt-2 text-muted-foreground">Loading menu...</p>
          </div>
        ) : menuItems && menuItems.length > 0 ? (
          <div className="grid gap-4">
            {menuItems.map((item: MenuItem) => {
              const cartItem = cart.get(item.id);
              return (
	                <div
	                  key={item.id}
	                  className="bg-card border border-border rounded-xl p-4 flex items-center gap-4"
	                >
	                  {item.image_url && (
	                    <Image
	                      src={item.image_url}
	                      alt={item.name}
	                      width={80}
	                      height={80}
	                      className="object-cover rounded-lg flex-shrink-0"
	                    />
	                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{item.name}</h3>
                    {item.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
                    )}
                    <p className="text-primary font-semibold mt-1">${item.price.toFixed(2)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {cartItem ? (
                      <>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center font-medium">{cartItem.quantity}</span>
                        <button
                          onClick={() => addToCart(item)}
                          className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => addToCart(item)}
                        className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90"
                      >
                        Add
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No menu items available</p>
          </div>
        )}
      </div>

      {/* Cart Footer */}
      {cartItemCount > 0 && !showCustomerInfoModal && (
        <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border p-4 shadow-lg">
          <div className="container mx-auto max-w-md">
            <button
              onClick={handlePlaceOrderClick}
              disabled={placeOrderMutation.isPending}
              className={cn(
                'w-full flex items-center justify-between py-4 px-6 rounded-xl font-medium',
                'bg-primary text-primary-foreground',
                'hover:bg-primary/90',
                'disabled:opacity-50 disabled:cursor-not-allowed'
              )}
            >
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                <span>{cartItemCount} items</span>
              </div>
              <span>${cartTotal.toFixed(2)}</span>
            </button>
          </div>
        </div>
      )}

      {/* Customer Info Modal */}
      {showCustomerInfoModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50">
          <div className="bg-background w-full max-w-md rounded-t-2xl sm:rounded-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Your Details (Optional)</h3>
              <button
                onClick={() => setShowCustomerInfoModal(false)}
                className="p-2 hover:bg-muted rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-muted-foreground mb-6">
              Add your details to receive order updates and make pickup easier. You can skip this step if you prefer.
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={customerInfo.name}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                    placeholder="Your name"
                    className="w-full pl-10 pr-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Phone</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="tel"
                    value={customerInfo.phone}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                    placeholder="Phone number"
                    className="w-full pl-10 pr-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="email"
                    value={customerInfo.email}
                    onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                    placeholder="Email address"
                    className="w-full pl-10 pr-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleSubmitOrder}
                disabled={placeOrderMutation.isPending}
                className={cn(
                  'w-full flex items-center justify-center gap-2 py-4 px-6 rounded-xl font-medium',
                  'bg-primary text-primary-foreground',
                  'hover:bg-primary/90',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {placeOrderMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <ShoppingCart className="w-5 h-5" />
                    <span>Place Order - ${cartTotal.toFixed(2)}</span>
                  </>
                )}
              </button>

              <button
                onClick={handleSkipAndOrder}
                disabled={placeOrderMutation.isPending}
                className={cn(
                  'w-full py-3 px-6 rounded-xl font-medium',
                  'text-muted-foreground hover:text-foreground hover:bg-muted',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                Skip & Place Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

