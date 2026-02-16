'use client';

/**
 * Checkout Page with Razorpay Integration
 * Handles order placement and payment processing
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { Button, Card, Input, Textarea, RazorpayCheckout, PaymentMethodSelector } from '@mot/ui';
import { useCartStore, type CartItem } from '@/store/cart.store';
import { useAuth } from '@mot/auth';
import { orderService, paymentService } from '@mot/api-client';
import { toast } from 'sonner';
import { CustomerGuard } from '@/components/CustomerGuard';

function CheckoutPageContent() {
  const router = useRouter();
  const { items, businessId, businessName, getTotal, clearCart } = useCartStore();
  const { user } = useAuth();

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState(user?.phone_number || '');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi' | 'wallet' | 'netbanking'>('upi');
  const [isProcessing, setIsProcessing] = useState(false);
  const [razorpayOrderId, setRazorpayOrderId] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<number | null>(null);

  const total = getTotal();
  const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';

  const handleCreateOrder = async () => {
    if (!businessId) {
      toast.error('Business information is missing');
      return;
    }

    if (!deliveryAddress) {
      toast.error('Please provide a delivery address');
      return;
    }

    if (!deliveryPhone) {
      toast.error('Please provide a phone number');
      return;
    }

    setIsProcessing(true);

    try {
      // Create order first
      // Note: item_name is required by the backend
      const orderItems = items.map((item: CartItem) => ({
        item_id: item.itemId,
        item_name: item.name,
        quantity: item.quantity,
        unit_price: item.price,
        total_price: item.price * item.quantity,
        special_instructions: item.notes,
      }));

      const orderData = {
        business_id: businessId,
        order_type: 'delivery' as const,
        items: orderItems,
        total_amount: total,
        final_amount: total,
        special_instructions: specialInstructions,
      };

      const order = await orderService.createOrder(orderData);
      toast.success('Order created successfully!');

      // Create payment
      const paymentData = {
        order_id: order.id,
        payment_method: paymentMethod,
        customer_email: user?.email,
        customer_phone: deliveryPhone,
      };

      const paymentResponse = await paymentService.createOrderPayment(paymentData);
      setRazorpayOrderId(paymentResponse.razorpay_order.id);
      setPaymentId(paymentResponse.payment.id);

      toast.success('Payment initiated. Please complete the payment.');
    } catch (error: any) {
      console.error('Failed to create order/payment:', error);
      toast.error(error.message || 'Failed to create order');
      setIsProcessing(false);
    }
  };

  const handlePaymentSuccess = async (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => {
    if (!paymentId) {
      toast.error('Payment ID is missing');
      return;
    }

    try {
      await paymentService.verifyOrderPayment(paymentId, {
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });

      toast.success('Payment successful! 🎉');
      clearCart();
      router.push('/customer/orders?success=true');
    } catch (error: any) {
      console.error('Payment verification failed:', error);
      toast.error('Payment verification failed. Please contact support.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePaymentError = (error: any) => {
    console.error('Payment failed:', error);
    toast.error(error.description || 'Payment failed. Please try again.');
    setIsProcessing(false);
    setRazorpayOrderId(null);
    setPaymentId(null);
  };

  const handlePaymentDismiss = () => {
    toast.info('Payment cancelled');
    setIsProcessing(false);
    setRazorpayOrderId(null);
    setPaymentId(null);
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex flex-col items-center justify-center bg-card rounded-lg p-12 text-center shadow-sm">
            <ShoppingBag className="mb-4 h-16 w-16 text-muted-foreground" />
            <h2 className="mb-2 text-xl font-semibold">Your cart is empty</h2>
            <p className="mb-6 text-muted-foreground">
              Add items to your cart before checking out
            </p>
            <Button onClick={() => router.push('/customer/discover')}>
              Browse Businesses
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-card border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-xl font-semibold">Checkout</h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {/* Business Info */}
        <Card className="p-4">
          <h2 className="font-semibold mb-2">Order from</h2>
          <p className="text-muted-foreground">{businessName}</p>
        </Card>

        {/* Order Items */}
        <Card className="p-4">
          <h2 className="font-semibold mb-3">Order Items</h2>
          <div className="space-y-2">
            {items.map((item: CartItem) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>
                  {item.quantity}x {item.name}
                </span>
                <span>₹{(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-border mt-3 pt-3 flex justify-between font-semibold">
            <span>Total</span>
            <span>₹{total.toFixed(2)}</span>
          </div>
        </Card>

        {/* Delivery Details */}
        <Card className="p-4 space-y-4">
          <h2 className="font-semibold">Delivery Details</h2>
          <div>
            <label className="block text-sm font-medium mb-1">Phone Number</label>
            <Input
              type="tel"
              value={deliveryPhone}
              onChange={(e) => setDeliveryPhone(e.target.value)}
              placeholder="Enter phone number"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Delivery Address</label>
            <Textarea
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Enter delivery address"
              rows={3}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Special Instructions (Optional)</label>
            <Textarea
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="Any special requests?"
              rows={2}
            />
          </div>
        </Card>

        {/* Payment Method */}
        <Card className="p-4 space-y-4">
          <h2 className="font-semibold">Payment Method</h2>
          <PaymentMethodSelector
            selectedMethod={paymentMethod}
            onMethodChange={setPaymentMethod}
          />
        </Card>

        {/* Action Buttons */}
        <div className="space-y-3 pb-6">
          {!razorpayOrderId ? (
            <Button
              onClick={handleCreateOrder}
              disabled={isProcessing || !deliveryAddress || !deliveryPhone}
              className="w-full"
              size="lg"
            >
              {isProcessing ? 'Processing...' : `Proceed to Pay ₹${total.toFixed(2)}`}
            </Button>
          ) : (
            <RazorpayCheckout
              orderId={razorpayOrderId}
              amount={total * 100} // Convert to paise
              currency="INR"
              name={businessName || 'MOT'}
              description={`Order from ${businessName}`}
              prefill={{
                name: user?.name,
                email: user?.email,
                contact: deliveryPhone,
              }}
              onSuccess={handlePaymentSuccess}
              onError={handlePaymentError}
              onDismiss={handlePaymentDismiss}
              buttonText={`Pay ₹${total.toFixed(2)}`}
              buttonSize="lg"
              razorpayKeyId={razorpayKeyId}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <CustomerGuard>
      <CheckoutPageContent />
    </CustomerGuard>
  );
}

