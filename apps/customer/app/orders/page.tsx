'use client';

/**
 * Orders Page
 * Mobile-first design showing active and past orders
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Clock, MapPin, ChevronRight, RefreshCw } from 'lucide-react';
import { useOrders } from '@/hooks/useOrders';
import { Button } from '@mot/ui';
import { CustomerGuard } from '@/components/CustomerGuard';

type TabType = 'active' | 'history';

const statusColors = {
  pending: 'bg-amber-500/10 text-amber-500',
  confirmed: 'bg-primary/10 text-primary',
  preparing: 'bg-purple-500/10 text-purple-500',
  ready: 'bg-emerald-500/10 text-emerald-500',
  completed: 'bg-muted text-text-muted',
  cancelled: 'bg-red-500/10 text-red-500',
};

export default function OrdersPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('active');

  // Fetch orders based on active tab
  const { data: ordersData, isLoading, error, refetch } = useOrders({
    status: activeTab === 'active' ? 'active' : 'completed',
  });

  const orders = ordersData?.data || [];

  const handleOrderClick = (orderId: number) => {
    router.push(`/customer/orders/${orderId}`);
  };

  const handleRefresh = () => {
    refetch();
  };

  return (
    <CustomerGuard>
      <div className="min-h-screen bg-background">
        {/* Header - Responsive for all devices */}
        <div className="sticky top-0 z-10 bg-background border-b border-border shadow-sm">
          <div className="container mx-auto px-4 lg:px-8 py-4 lg:py-6">
            <div className="flex items-center justify-between mb-4 lg:mb-6">
              <div>
                <h1 className="text-2xl lg:text-3xl xl:text-4xl font-bold">My Orders</h1>
                <p className="hidden md:block text-sm text-muted-foreground mt-1">
                  Track and manage your orders
                </p>
              </div>
              <button
                onClick={handleRefresh}
                className="p-2 lg:p-3 hover:bg-muted rounded-full transition-colors touch-manipulation"
                aria-label="Refresh orders"
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                <RefreshCw className={`h-5 w-5 lg:h-6 lg:w-6 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Tabs - Responsive layout */}
            <div className="flex gap-2 lg:gap-4">
              <button
                onClick={() => setActiveTab('active')}
                className={`flex-1 md:flex-none md:min-w-[160px] py-2.5 lg:py-3 px-4 lg:px-6 rounded-lg font-medium transition-all ${
                  activeTab === 'active'
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
                style={{ minHeight: '44px' }}
              >
                <span className="md:hidden">Active</span>
                <span className="hidden md:inline">Active Orders</span>
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`flex-1 md:flex-none md:min-w-[160px] py-2.5 lg:py-3 px-4 lg:px-6 rounded-lg font-medium transition-all ${
                  activeTab === 'history'
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
                style={{ minHeight: '44px' }}
              >
                <span className="md:hidden">History</span>
                <span className="hidden md:inline">Order History</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content - Responsive container */}
        <div className="container mx-auto px-4 lg:px-8 py-6 lg:py-8">
          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-16 lg:py-24">
              <div className="animate-spin rounded-full h-12 w-12 lg:h-16 lg:w-16 border-b-2 border-primary"></div>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="text-center py-16 lg:py-24">
              <p className="text-destructive text-lg lg:text-xl mb-6">Failed to load orders</p>
              <Button onClick={handleRefresh} variant="outline" className="min-h-[44px] px-6">
                Try Again
              </Button>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !error && orders.length === 0 && (
            <div className="text-center py-16 lg:py-24 max-w-md mx-auto">
              <ShoppingBag className="h-16 w-16 lg:h-20 lg:w-20 mx-auto text-muted-foreground mb-6" />
              <h2 className="text-xl lg:text-2xl font-semibold mb-3">No orders yet</h2>
              <p className="text-muted-foreground text-base lg:text-lg mb-8">
                {activeTab === 'active'
                  ? 'You don\'t have any active orders'
                  : 'You haven\'t placed any orders yet'}
              </p>
              <Button
                onClick={() => router.push('/customer/discover')}
                className="min-h-[44px] px-8"
              >
                Discover Businesses
              </Button>
            </div>
          )}

          {/* Orders List - Responsive Grid */}
          {!isLoading && !error && orders.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
              {orders.map((order: any) => (
                <div
                  key={order.id}
                  data-testid="order-card"
                  onClick={() => handleOrderClick(order.id)}
                  className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6 cursor-pointer hover:shadow-lg hover:border-primary/50 transition-all touch-manipulation"
                  style={{ minHeight: '44px' }}
                >
                  {/* Order Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-base lg:text-lg mb-1 truncate">{order.business_name}</h3>
                      <p className="text-sm text-muted-foreground">
                        Order #{order.id}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 lg:h-6 lg:w-6 text-muted-foreground flex-shrink-0 mt-1" />
                  </div>

                  {/* Status Badge */}
                  <div className="mb-4">
                    <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs lg:text-sm font-medium ${
                      statusColors[order.status as keyof typeof statusColors] || statusColors.pending
                    }`}>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                  </div>

                  {/* Order Details */}
                  <div className="space-y-2.5 text-sm lg:text-base">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="h-4 w-4 lg:h-5 lg:w-5 flex-shrink-0" />
                      <span className="truncate">
                        {new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    {order.delivery_address && (
                      <div className="flex items-start gap-2 text-muted-foreground">
                        <MapPin className="h-4 w-4 lg:h-5 lg:w-5 mt-0.5 flex-shrink-0" />
                        <span className="line-clamp-2">{order.delivery_address}</span>
                      </div>
                    )}
                  </div>

                  {/* Total Amount */}
                  <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
                    <span className="text-sm lg:text-base text-muted-foreground">Total</span>
                    <span className="font-semibold text-lg lg:text-xl">${order.total_amount?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </CustomerGuard>
  );
}

