'use client';

/**
 * Verify Completion PIN Modal
 * Modal for staff to verify customer's PIN or scan QR code to complete an order or booking
 */

import { useState } from 'react';
import { X, ShieldCheck, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { Button, cn } from '@mot/ui';
import { enhancedOrderService, bookingApi, type CompletionVerificationResponse } from '@mot/api-client';
import { toast } from 'sonner';

export type ItemType = 'order' | 'booking';

interface VerifyCompletionPinModalProps {
  itemId: number;
  itemNumber: string;
  itemType?: ItemType;
  businessId?: number; // Required for bookings
  customerName?: string;
  onClose: () => void;
  onSuccess: (_response: CompletionVerificationResponse | { verified: boolean; booking_id: number; status: string }) => void;
}

export function VerifyCompletionPinModal({
  itemId,
  itemNumber,
  itemType = 'order',
  businessId,
  customerName,
  onClose,
  onSuccess,
}: VerifyCompletionPinModalProps) {
  const [pin, setPin] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<CompletionVerificationResponse | { verified: boolean; booking_id?: number } | null>(null);

  const itemLabel = itemType === 'booking' ? 'Service' : 'Order';

  const handlePinChange = (value: string) => {
    // Only allow digits and max 6 characters
    const sanitized = value.replace(/\D/g, '').slice(0, 6);
    setPin(sanitized);
    setError(null);
  };

  const handleVerifyPin = async () => {
    if (pin.length !== 6) {
      setError('Please enter a 6-digit PIN');
      return;
    }

    setIsVerifying(true);
    setError(null);

    try {
      let response;
      if (itemType === 'booking') {
        if (!businessId) {
          throw new Error('Business ID is required for booking verification');
        }
        response = await bookingApi.verifyCompletionPin(businessId, itemId, pin);
      } else {
        response = await enhancedOrderService.verifyCompletionPin(itemId, pin);
      }
      setVerificationResult(response);
      toast.success(`${itemLabel} verified and completed successfully!`);
      onSuccess(response);
    } catch (err: any) {
      setError(err.message || 'Invalid PIN. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && pin.length === 6) {
      handleVerifyPin();
    }
  };

  // Success state
  if (verificationResult?.verified) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <div className="bg-background rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-100 flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-emerald-600" />
            </div>
            <h2 className="text-xl font-semibold mb-2">{itemLabel} Completed!</h2>
            <p className="text-muted-foreground mb-6">
              {itemLabel} #{itemNumber} has been verified and marked as completed.
            </p>
            <Button onClick={onClose} className="w-full">
              Done
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-background rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Verify PIN to Complete</h2>
              <p className="text-sm text-muted-foreground">{itemLabel} #{itemNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-full transition-colors"
            disabled={isVerifying}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Customer Info */}
        {customerName && (
          <div className="mb-4 p-3 rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">Customer</p>
            <p className="font-medium">{customerName}</p>
          </div>
        )}

        {/* PIN Input */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">
            Enter 6-digit PIN from customer
          </label>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={pin}
            onChange={(e) => handlePinChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="••••••"
            className={cn(
              'w-full text-center text-3xl font-mono tracking-[0.5em] py-4 px-6 border rounded-xl',
              'focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary',
              error ? 'border-red-500' : 'border-border'
            )}
            disabled={isVerifying}
            autoFocus
          />
          {error && (
            <div className="flex items-center gap-2 mt-2 text-red-600 text-sm">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} disabled={isVerifying} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={handleVerifyPin}
            disabled={pin.length !== 6 || isVerifying}
            className="flex-1"
          >
            {isVerifying ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              'Verify & Complete'
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default VerifyCompletionPinModal;

