'use client';

/**
 * Completion PIN/QR Display Component
 * Shows the PIN and QR code for staff-created orders that require verification
 */

import { useState } from 'react';
import { QrCode, Copy, Check, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Button, cn } from '@mot/ui';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';

interface CompletionPinDisplayProps {
  pin?: string;
  qrCode?: string;
  isVerified?: boolean;
  verifiedAt?: string;
  className?: string;
  itemType?: 'order' | 'booking' | 'service'; // Type of item for display text
}

export function CompletionPinDisplay({
  pin,
  qrCode,
  isVerified,
  verifiedAt,
  className,
  itemType = 'order',
}: CompletionPinDisplayProps) {
  const [showPin, setShowPin] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);

  // Get display text based on item type
  const itemLabel = itemType === 'booking' || itemType === 'service' ? 'service' : 'order';

  // Don't render if no PIN is set
  if (!pin) {
    return null;
  }

  const handleCopyPin = async () => {
    try {
      await navigator.clipboard.writeText(pin);
      setCopied(true);
      toast.success('PIN copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy PIN');
    }
  };

  // If already verified, show verified state
  if (isVerified) {
    return (
      <div className={cn('bg-emerald-500/10 border border-emerald-500/30 rounded-lg lg:rounded-xl p-4 lg:p-6', className)}>
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
            <ShieldCheck className="h-5 w-5 lg:h-6 lg:w-6 text-emerald-500" />
          </div>
          <div>
            <h3 className="font-semibold text-emerald-700 dark:text-emerald-400">{itemLabel === 'service' ? 'Service' : 'Order'} Verified</h3>
            <p className="text-sm text-emerald-600 dark:text-emerald-500">
              {verifiedAt ? `Verified on ${new Date(verifiedAt).toLocaleString()}` : `This ${itemLabel} has been verified`}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6 shadow-sm', className)}>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-shrink-0 w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-primary/10 flex items-center justify-center">
          <QrCode className="h-5 w-5 lg:h-6 lg:w-6 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-lg lg:text-xl">PIN to Complete</h3>
          <p className="text-sm text-muted-foreground">Show this to staff when completing your {itemLabel}</p>
        </div>
      </div>

      {/* PIN Display */}
      <div className="bg-muted rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-xs text-muted-foreground mb-1">Your PIN</p>
            <div className="flex items-center gap-2">
              <span className="font-mono text-2xl lg:text-3xl font-bold tracking-widest">
                {showPin ? pin : '••••••'}
              </span>
              <button
                onClick={() => setShowPin(!showPin)}
                className="p-2 hover:bg-background rounded-full transition-colors"
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
              >
                {showPin ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyPin}
            className="flex-shrink-0"
          >
            {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
      </div>

      {/* QR Code Toggle */}
      {qrCode && (
        <div>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setShowQR(!showQR)}
          >
            <QrCode className="h-4 w-4 mr-2" />
            {showQR ? 'Hide QR Code' : 'Show QR Code'}
          </Button>

          {showQR && (
            <div className="mt-4 flex justify-center">
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <QRCodeSVG
                  value={qrCode}
                  size={192}
                  level="M"
                  includeMargin={true}
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-muted-foreground mt-4 text-center">
        Keep this PIN secure. Staff will verify it to complete your {itemLabel}.
      </p>
    </div>
  );
}

export default CompletionPinDisplay;

