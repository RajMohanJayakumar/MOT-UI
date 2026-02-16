'use client';

import { useEffect } from 'react';
import { Button } from '../Button';
import { Card } from '../Card';
import { CreditCard, Smartphone, Wallet, Building2 } from 'lucide-react';

// Razorpay types
interface RazorpayInstance {
  on: (event: string, callback: (response: any) => void) => void;
  open: () => void;
}

interface RazorpayConstructor {
  new (options: any): RazorpayInstance;
}

declare global {
  // eslint-disable-next-line no-unused-vars
  interface Window {
    Razorpay: RazorpayConstructor;
  }
}

export interface RazorpayCheckoutProps {
  orderId: string;
  amount: number;
  currency?: string;
  name: string;
  description?: string;
  image?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  onSuccess: (_response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  onError?: (_error: unknown) => void;
  onDismiss?: () => void;
  buttonText?: string;
  buttonVariant?: 'default' | 'outline' | 'ghost';
  buttonSize?: 'sm' | 'default' | 'lg';
  disabled?: boolean;
  razorpayKeyId: string;
}

export function RazorpayCheckout({
  orderId,
  amount,
  currency = 'INR',
  name,
  description,
  image,
  prefill,
  notes,
  theme = { color: '#3b82f6' },
  onSuccess,
  onError,
  onDismiss,
  buttonText = 'Pay Now',
  buttonVariant = 'default',
  buttonSize = 'default',
  disabled = false,
  razorpayKeyId,
}: RazorpayCheckoutProps) {
  useEffect(() => {
    // Load Razorpay script
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handlePayment = () => {
    if (!window.Razorpay) {
      console.error('Razorpay SDK not loaded');
      onError?.({ message: 'Payment gateway not available' });
      return;
    }

    const options = {
      key: razorpayKeyId,
      amount: amount,
      currency: currency,
      name: name,
      description: description,
      image: image,
      order_id: orderId,
      handler: function (response: any) {
        onSuccess(response);
      },
      prefill: prefill,
      notes: notes,
      theme: theme,
      modal: {
        ondismiss: function () {
          onDismiss?.();
        },
      },
    };

    const razorpay = new window.Razorpay(options);
    razorpay.on('payment.failed', function (response: any) {
      onError?.(response.error);
    });
    razorpay.open();
  };

  return (
    <Button
      onClick={handlePayment}
      variant={buttonVariant}
      size={buttonSize}
      disabled={disabled}
      className="w-full"
    >
      <CreditCard className="mr-2 h-4 w-4" />
      {buttonText}
    </Button>
  );
}

export interface PaymentMethodSelectorProps {
  selectedMethod: 'card' | 'upi' | 'wallet' | 'netbanking';
  onMethodChange: (_method: 'card' | 'upi' | 'wallet' | 'netbanking') => void;
}

export function PaymentMethodSelector({
  selectedMethod,
  onMethodChange,
}: PaymentMethodSelectorProps) {
  const methods = [
    { id: 'card' as const, label: 'Card', icon: CreditCard },
    { id: 'upi' as const, label: 'UPI', icon: Smartphone },
    { id: 'wallet' as const, label: 'Wallet', icon: Wallet },
    { id: 'netbanking' as const, label: 'Net Banking', icon: Building2 },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {methods.map((method) => {
        const Icon = method.icon;
        return (
          <Card
            key={method.id}
            className={`cursor-pointer p-4 transition-all hover:shadow-md ${
              selectedMethod === method.id
                ? 'border-primary bg-primary/5'
                : 'border-gray-200'
            }`}
            onClick={() => onMethodChange(method.id)}
          >
            <div className="flex flex-col items-center gap-2">
              <Icon className="h-6 w-6" />
              <span className="text-sm font-medium">{method.label}</span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

