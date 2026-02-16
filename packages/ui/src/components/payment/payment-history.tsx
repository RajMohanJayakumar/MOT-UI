'use client';

import { Card } from '../Card';
import { Badge, type BadgeProps } from '../Badge';
import { CheckCircle, XCircle, Clock, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';

export interface PaymentHistoryItem {
  id: number;
  amount: number;
  currency: string;
  payment_method: string;
  payment_status: string;
  razorpay_payment_id?: string;
  refund_status: string;
  refunded_amount: number;
  created_at: string;
  order_id?: number;
}

export interface PaymentHistoryProps {
  payments: PaymentHistoryItem[];
  onPaymentClick?: (_payment: PaymentHistoryItem) => void;
}

export function PaymentHistory({ payments, onPaymentClick }: PaymentHistoryProps) {
  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
      case 'captured':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'refunded':
        return <RefreshCw className="h-4 w-4 text-blue-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusLower = status.toLowerCase();
    const variant: BadgeProps['variant'] =
      statusLower === 'completed' || statusLower === 'captured'
        ? 'success'
        : statusLower === 'failed'
        ? 'error'
        : statusLower === 'pending'
        ? 'warning'
        : 'info';

    return <Badge variant={variant}>{status}</Badge>;
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatPaymentMethod = (method: string) => {
    return method
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  if (payments.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-muted-foreground">No payment history available</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {payments.map((payment) => (
        <Card
          key={payment.id}
          className={`p-4 transition-all ${
            onPaymentClick ? 'cursor-pointer hover:shadow-md' : ''
          }`}
          onClick={() => onPaymentClick?.(payment)}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                {getStatusIcon(payment.payment_status)}
                <span className="font-medium">
                  {formatAmount(payment.amount, payment.currency)}
                </span>
                {getStatusBadge(payment.payment_status)}
              </div>
              <div className="text-sm text-muted-foreground space-y-1">
                <p>Method: {formatPaymentMethod(payment.payment_method)}</p>
                {payment.razorpay_payment_id && (
                  <p className="font-mono text-xs">
                    ID: {payment.razorpay_payment_id}
                  </p>
                )}
                {payment.order_id && <p>Order #{payment.order_id}</p>}
                {payment.refunded_amount > 0 && (
                  <p className="text-blue-600">
                    Refunded: {formatAmount(payment.refunded_amount, payment.currency)}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right text-sm text-muted-foreground">
              <p>{format(new Date(payment.created_at), 'MMM dd, yyyy')}</p>
              <p>{format(new Date(payment.created_at), 'hh:mm a')}</p>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export interface PaymentSummaryProps {
  totalAmount: number;
  currency: string;
  successfulPayments: number;
  failedPayments: number;
  refundedAmount: number;
}

export function PaymentSummary({
  totalAmount,
  currency,
  successfulPayments,
  failedPayments,
  refundedAmount,
}: PaymentSummaryProps) {
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Payment Summary</h3>
      <div className="space-y-3">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Total Payments</span>
          <span className="font-semibold">{formatAmount(totalAmount)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Successful</span>
          <span className="text-green-600">{successfulPayments}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Failed</span>
          <span className="text-red-600">{failedPayments}</span>
        </div>
        {refundedAmount > 0 && (
          <div className="flex justify-between pt-3 border-t">
            <span className="text-muted-foreground">Refunded</span>
            <span className="text-blue-600">{formatAmount(refundedAmount)}</span>
          </div>
        )}
      </div>
    </Card>
  );
}

