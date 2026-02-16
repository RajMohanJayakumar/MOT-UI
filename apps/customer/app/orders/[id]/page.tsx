'use client';

/**
 * Order Details Page
 * Mobile-first design showing order status, items, and tracking
 * With real-time WebSocket updates and sound notifications
 */

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, MapPin, Phone, Clock, Package, CheckCircle, Star, X, MessageSquare, Volume2, VolumeX } from 'lucide-react';
import { useOrderById } from '@/hooks/useOrders';
import { Button, cn } from '@mot/ui';
import { CustomerGuard, CompletionPinDisplay } from '@/components';
import { feedbackService, getWebSocketSubscriptions, soundNotificationService, browserNotificationService } from '@mot/api-client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

// Extended Order type for customer-facing order details
// These fields may be returned by the API but not in the base Order type
interface ExtendedOrderFields {
  business_name?: string;
  business_phone?: string;
  completion_pin?: string;
  completion_qr_code?: string;
  pin_verified_at?: string;
  delivery_time?: string;
  items?: Array<{
    id?: number;
    item_name?: string;
    quantity?: number;
    unit_price?: number;
    total_price?: number;
    special_instructions?: string;
  }>;
}

const statusSteps = [
  { key: 'pending', label: 'Order Placed', icon: CheckCircle },
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle },
  { key: 'preparing', label: 'Preparing', icon: Package },
  { key: 'ready', label: 'Ready', icon: CheckCircle },
  { key: 'completed', label: 'Completed', icon: CheckCircle },
];

const statusColors = {
  pending: 'bg-amber-500/10 text-amber-500',
  confirmed: 'bg-primary/10 text-primary',
  preparing: 'bg-purple-500/10 text-purple-500',
  ready: 'bg-emerald-500/10 text-emerald-500',
  completed: 'bg-muted text-text-muted',
  cancelled: 'bg-red-500/10 text-red-500',
};

export default function OrderDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const orderId = parseInt(params.id as string);

  const { data: orderData, isLoading, error } = useOrderById(orderId);
  // Cast to include extended fields that may be returned by the API
  const order = orderData as (typeof orderData & ExtendedOrderFields) | undefined;

  // Sound notification state
  const [soundEnabled, setSoundEnabled] = useState(() => soundNotificationService.isEnabled());
  const previousStatusRef = useRef<string | null>(null);

  // Review modal state
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');

	  // Real-time WebSocket subscription for order updates
	  useEffect(() => {
	    if (!orderId) return;

	    const wsSubscriptions = getWebSocketSubscriptions();

	    const unsubscribe = wsSubscriptions.subscribeToOrderTracking(orderId, (update) => {
	      // Invalidate query to refetch order data
	      queryClient.invalidateQueries({ queryKey: ['order', orderId] });

      // Play sound notification based on event type
      if (soundEnabled && update.eventType) {
        const soundType = update.soundType ||
          (update.eventType === 'called' || update.toStageName === 'ready' ? 'urgent' : 'attention');
        soundNotificationService.playSound(soundType);
      }

      // Show toast notification
      const message = update.message ||
        (update.toStageName ? `Order status: ${update.toStageName}` : 'Order updated');

      if (update.eventType === 'called' || update.toStageName === 'ready') {
        toast.success(`🔔 ${message}`, { duration: 10000 });
        // Also show browser notification
        browserNotificationService.showNotification('Order Ready!', {
          body: message,
          tag: `order-${orderId}`,
          requireInteraction: true,
        });
      } else {
        toast.info(message);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [orderId, soundEnabled, queryClient]);

  // Track status changes and play sound
  useEffect(() => {
    if (order?.status && previousStatusRef.current && order.status !== previousStatusRef.current) {
      // Status changed - play appropriate sound
      if (soundEnabled) {
        if (order.status === 'ready') {
          soundNotificationService.playSound('urgent');
          toast.success('🔔 Your order is ready for pickup!', { duration: 10000 });
        } else if (order.status === 'preparing') {
          soundNotificationService.playSound('attention');
          toast.info('👨‍🍳 Your order is being prepared');
        } else if (order.status === 'confirmed') {
          soundNotificationService.playSound('subtle');
          toast.info('✅ Your order has been confirmed');
        }
      }
    }
    previousStatusRef.current = order?.status || null;
  }, [order?.status, soundEnabled]);

  // Toggle sound notifications
  const toggleSound = () => {
    const newEnabled = !soundEnabled;
    setSoundEnabled(newEnabled);
    soundNotificationService.setEnabled(newEnabled);
    if (newEnabled) {
      // Test sound when enabling
      soundNotificationService.testSound('subtle');
      toast.success('Sound notifications enabled');
    } else {
      toast.info('Sound notifications disabled');
    }
  };

  // Submit review mutation
  const submitReviewMutation = useMutation({
    mutationFn: async () => {
      return feedbackService.createFeedback({
        business_id: order?.business_id,
        feedback_type: 'compliment',
        subject: `Order #${orderId} Review`,
        message: reviewComment || `Rated ${reviewRating} stars`,
        overall_rating: reviewRating,
        is_public: true,
      });
    },
    onSuccess: () => {
      toast.success('Thank you for your review!');
      setIsReviewModalOpen(false);
      setReviewRating(0);
      setReviewComment('');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to submit review');
    },
  });

  const handleBack = () => {
    router.push('/customer/orders');
  };

  const handleContactBusiness = () => {
    if (order?.business_phone) {
      window.location.href = `tel:${order.business_phone}`;
    }
  };

  const handleReorder = () => {
    // Navigate to business page
    if (order?.business_id) {
      router.push(`/customer/business/${order.business_id}`);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Error state
  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <h1 className="text-2xl font-bold mb-4">Order Not Found</h1>
        <Button onClick={handleBack}>Go Back</Button>
      </div>
    );
  }

  const currentStatusIndex = statusSteps.findIndex(step => step.key === order.status);

  return (
    <CustomerGuard>
      <div className="min-h-screen bg-background pb-6 lg:pb-8">
        {/* Header - Responsive */}
        <div className="sticky top-0 z-10 bg-background border-b border-border shadow-sm">
          <div className="container mx-auto px-4 lg:px-8 py-4 lg:py-6">
            <div className="flex items-center gap-3 lg:gap-4">
              <button
                onClick={handleBack}
                className="p-2 lg:p-3 hover:bg-muted rounded-full transition-colors touch-manipulation"
                aria-label="Go back"
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                <ArrowLeft className="h-5 w-5 lg:h-6 lg:w-6" />
              </button>
              <div className="flex-1 min-w-0">
                <h1 className="text-xl lg:text-2xl xl:text-3xl font-bold truncate">Order #{order.id}</h1>
                <p className="text-sm lg:text-base text-muted-foreground truncate">{order.business_name || 'Business'}</p>
              </div>
              {/* Sound Toggle Button */}
              <button
                onClick={toggleSound}
                className={cn(
                  "p-2 lg:p-3 rounded-full transition-colors touch-manipulation",
                  soundEnabled
                    ? "bg-primary/10 text-primary hover:bg-primary/20"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
                aria-label={soundEnabled ? "Disable sound notifications" : "Enable sound notifications"}
                title={soundEnabled ? "Sound notifications on" : "Sound notifications off"}
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                {soundEnabled ? (
                  <Volume2 className="h-5 w-5 lg:h-6 lg:w-6" />
                ) : (
                  <VolumeX className="h-5 w-5 lg:h-6 lg:w-6" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Content - Responsive Layout */}
        <div className="container mx-auto px-4 lg:px-8 py-6 lg:py-8">
          {/* Desktop: Two-column layout, Mobile/Tablet: Single column */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Main Content - Left Column (2/3 on desktop) */}
            <div className="lg:col-span-2 space-y-6">
              {/* Status Badge */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm lg:text-base font-medium ${
                  statusColors[order.status as keyof typeof statusColors] || statusColors.pending
                }`}>
                  {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                </span>
                <span className="text-sm lg:text-base text-muted-foreground">
                  {new Date(order.created_at).toLocaleDateString('en-US', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}
                </span>
              </div>

              {/* PIN to Complete - Show for staff-created orders */}
              {order.completion_pin && (
                <CompletionPinDisplay
                  pin={order.completion_pin}
                  qrCode={order.completion_qr_code}
                  isVerified={!!order.pin_verified_at}
                  verifiedAt={order.pin_verified_at}
                />
              )}

              {/* Order Tracking Timeline */}
              {order.status !== 'cancelled' && (
                <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6 shadow-sm">
                  <h2 className="font-semibold text-lg lg:text-xl mb-4 lg:mb-6">Order Progress</h2>

                  {/* Horizontal Progress Bar */}
                  <div className="mb-6">
                    <div className="relative">
                      {/* Progress Track */}
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-primary to-primary-600 rounded-full transition-all duration-500"
                          style={{ width: `${((currentStatusIndex + 1) / statusSteps.length) * 100}%` }}
                        />
                      </div>

                      {/* Step Indicators */}
                      <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 flex justify-between">
                        {statusSteps.map((step, index) => {
                          const isCompleted = index <= currentStatusIndex;
                          const isCurrent = index === currentStatusIndex;
                          return (
                            <div
                              key={step.key}
                              className={`w-4 h-4 rounded-full border-2 transition-all ${
                                isCompleted
                                  ? 'bg-primary border-primary'
                                  : 'bg-background border-muted-foreground/30'
                              } ${isCurrent ? 'ring-4 ring-primary/20' : ''}`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Step Labels */}
                    <div className="flex justify-between mt-3">
                      {statusSteps.map((step, index) => {
                        const isCompleted = index <= currentStatusIndex;
                        const isCurrent = index === currentStatusIndex;
                        return (
                          <div key={step.key} className="text-center flex-1">
                            <p className={`text-xs lg:text-sm font-medium ${
                              isCurrent ? 'text-primary' : isCompleted ? 'text-foreground' : 'text-muted-foreground'
                            }`}>
                              {step.label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Detailed Steps */}
                  <div className="space-y-4 lg:space-y-5 border-t border-border pt-4 lg:pt-6">
                    {statusSteps.map((step, index) => {
                      const isCompleted = index <= currentStatusIndex;
                      const isCurrent = index === currentStatusIndex;
                      const Icon = step.icon;

                      return (
                        <div key={step.key} className="flex items-center gap-3 lg:gap-4">
                          <div className={`flex-shrink-0 w-10 h-10 lg:w-12 lg:h-12 rounded-full flex items-center justify-center transition-all ${
                            isCompleted ? 'bg-primary text-primary-foreground shadow-md' : 'bg-muted text-muted-foreground'
                          }`}>
                            <Icon className="h-5 w-5 lg:h-6 lg:w-6" />
                          </div>
                          <div className="flex-1">
                            <p className={`font-medium text-base lg:text-lg ${isCurrent ? 'text-primary' : ''}`}>
                              {step.label}
                            </p>
                            {isCurrent && (
                              <p className="text-xs lg:text-sm text-muted-foreground mt-1">In progress...</p>
                            )}
                          </div>
                          {isCompleted && !isCurrent && (
                            <CheckCircle className="h-5 w-5 text-primary" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Order Items */}
              <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6 shadow-sm">
                <h2 className="font-semibold text-lg lg:text-xl mb-4 lg:mb-6">Order Items</h2>
                <div className="space-y-3 lg:space-y-4">
                  {order.items && order.items.length > 0 ? (
                    order.items.map((item: any, index: number) => (
                      <div key={index} className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-medium text-base lg:text-lg">{item.name || item.product_name}</p>
                          <p className="text-sm lg:text-base text-muted-foreground">Qty: {item.quantity}</p>
                        </div>
                        <span className="font-medium text-base lg:text-lg">${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted-foreground">No items found</p>
                  )}
                </div>

                {/* Total */}
                <div className="mt-4 lg:mt-6 pt-4 lg:pt-6 border-t border-border">
                  <div className="flex items-center justify-between text-lg lg:text-xl font-semibold">
                    <span>Total</span>
                    <span>${order.total_amount?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              </div>

              {/* Delivery Information */}
              {order.delivery_address && (
                <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6 shadow-sm">
                  <h2 className="font-semibold text-lg lg:text-xl mb-4 lg:mb-6">Delivery Information</h2>
                  <div className="space-y-3 lg:space-y-4">
                    <div className="flex items-start gap-3 lg:gap-4">
                      <MapPin className="h-5 w-5 lg:h-6 lg:w-6 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-base lg:text-lg">Delivery Address</p>
                        <p className="text-sm lg:text-base text-muted-foreground mt-1">{order.delivery_address}</p>
                      </div>
                    </div>
                    {order.delivery_time && (
                      <div className="flex items-start gap-3 lg:gap-4">
                        <Clock className="h-5 w-5 lg:h-6 lg:w-6 text-muted-foreground mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-medium text-base lg:text-lg">Estimated Delivery</p>
                          <p className="text-sm lg:text-base text-muted-foreground mt-1">
                            {new Date(order.delivery_time).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="space-y-3 lg:space-y-4">
                {order.business_phone && (
                  <Button
                    onClick={handleContactBusiness}
                    variant="outline"
                    className="w-full"
                    style={{ minHeight: '48px' }}
                  >
                    <Phone className="h-4 w-4 lg:h-5 lg:w-5 mr-2" />
                    Contact Business
                  </Button>
                )}
                {order.status === 'completed' && (
                  <>
                    <Button
                      onClick={() => setIsReviewModalOpen(true)}
                      variant="outline"
                      className="w-full"
                      style={{ minHeight: '48px' }}
                    >
                      <Star className="h-4 w-4 lg:h-5 lg:w-5 mr-2" />
                      Leave a Review
                    </Button>
                    <Button onClick={handleReorder} className="w-full" style={{ minHeight: '48px' }}>
                      Reorder
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Review Modal */}
        {isReviewModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-background rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Rate Your Experience</h2>
                <button
                  onClick={() => setIsReviewModalOpen(false)}
                  className="p-2 hover:bg-muted rounded-full transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Star Rating */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-3 text-center">How was your order?</label>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setReviewRating(star)}
                      onMouseEnter={() => setReviewHoverRating(star)}
                      onMouseLeave={() => setReviewHoverRating(0)}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={cn(
                          'h-10 w-10 transition-colors',
                          (reviewHoverRating || reviewRating) >= star
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-muted-foreground'
                        )}
                      />
                    </button>
                  ))}
                </div>
                {reviewRating > 0 && (
                  <p className="text-center text-sm text-muted-foreground mt-2">
                    {reviewRating === 5 ? 'Excellent!' : reviewRating === 4 ? 'Great!' : reviewRating === 3 ? 'Good' : reviewRating === 2 ? 'Fair' : 'Poor'}
                  </p>
                )}
              </div>

              {/* Comment */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">
                  <MessageSquare className="h-4 w-4 inline mr-1" />
                  Share your thoughts (optional)
                </label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Tell us about your experience..."
                  className="w-full p-3 border border-border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                  rows={3}
                />
              </div>

              {/* Submit Button */}
              <Button
                onClick={() => submitReviewMutation.mutate()}
                className="w-full"
                disabled={reviewRating === 0 || submitReviewMutation.isPending}
              >
                {submitReviewMutation.isPending ? 'Submitting...' : 'Submit Review'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </CustomerGuard>
  );
}

