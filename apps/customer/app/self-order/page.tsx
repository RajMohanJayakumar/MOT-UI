'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { QrCode, Keyboard, ArrowRight, Loader2, AlertCircle, Store, MapPin } from 'lucide-react';
import { cn } from '@mot/ui';
import { selfOrderTokenService, type SelfOrderToken } from '@mot/api-client';

/**
 * Self-Order Page - Scan QR or Enter Code
 * 
 * Allows customers to:
 * 1. Scan a QR code displayed at the business
 * 2. Manually enter a short code
 * 3. Enter optional PIN if required
 * 
 * After validation, redirects to the self-order flow with business context
 */
export default function SelfOrderPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'scan' | 'code'>('code');
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [showPinInput, setShowPinInput] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolvedToken, setResolvedToken] = useState<SelfOrderToken | null>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);

  // Focus code input on mount
  useEffect(() => {
    if (mode === 'code') {
      codeInputRef.current?.focus();
    }
  }, [mode]);

  // Focus PIN input when shown
  useEffect(() => {
    if (showPinInput) {
      pinInputRef.current?.focus();
    }
  }, [showPinInput]);

  const handleCodeSubmit = async () => {
    if (!code.trim()) {
      setError('Please enter a code');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await selfOrderTokenService.validateCode(code.toUpperCase(), pin || undefined);
      
      if (response.is_error) {
        setError(response.message);
        return;
      }

      // Check if PIN is required
      if (response.data && 'pin_required' in response.data && response.data.pin_required) {
        setShowPinInput(true);
        setError(null);
        return;
      }

      // Token validated successfully
      const token = response.data as SelfOrderToken;
      setResolvedToken(token);
      
      // Redirect to the order page with token context
      router.push(`/self-order/${token.id}?code=${token.code}`);
    } catch (err: any) {
      setError(err.message || 'Failed to validate code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-background border-b border-border">
        <div className="container mx-auto px-4 py-6 lg:py-8">
          <h1 className="text-2xl lg:text-3xl font-bold">Self-Order</h1>
          <p className="text-muted-foreground mt-1">Scan QR code or enter code to start ordering</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 container mx-auto px-4 py-8 max-w-md">
        {/* Mode Toggle */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setMode('code')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all',
              mode === 'code'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            )}
          >
            <Keyboard className="w-5 h-5" />
            Enter Code
          </button>
          <button
            onClick={() => setMode('scan')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all',
              mode === 'scan'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            )}
          >
            <QrCode className="w-5 h-5" />
            Scan QR
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Code Input Mode */}
        {mode === 'code' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Enter Code</label>
              <input
                ref={codeInputRef}
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && !showPinInput && handleCodeSubmit()}
                placeholder="e.g., 4A9K"
                maxLength={10}
                className={cn(
                  'w-full px-4 py-4 text-center text-2xl font-mono tracking-widest',
                  'border border-border rounded-xl',
                  'focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent',
                  'bg-background uppercase'
                )}
                disabled={isLoading}
              />
            </div>

            {/* PIN Input (shown when required) */}
            {showPinInput && (
              <div>
                <label className="block text-sm font-medium mb-2">Enter PIN</label>
                <input
                  ref={pinInputRef}
                  type="text"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => e.key === 'Enter' && handleCodeSubmit()}
                  placeholder="••••"
                  maxLength={6}
                  className={cn(
                    'w-full px-4 py-4 text-center text-2xl font-mono tracking-widest',
                    'border border-border rounded-xl',
                    'focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent',
                    'bg-background'
                  )}
                  disabled={isLoading}
                />
              </div>
            )}

            {/* Submit Button */}
            <button
              onClick={handleCodeSubmit}
              disabled={isLoading || !code.trim()}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-4 rounded-xl font-medium transition-all',
                'bg-primary text-primary-foreground',
                'hover:bg-primary/90',
                'disabled:opacity-50 disabled:cursor-not-allowed'
              )}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Validating...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        )}

        {/* QR Scan Mode */}
        {mode === 'scan' && (
          <div className="space-y-4">
            <div className="aspect-square bg-muted rounded-xl flex items-center justify-center border-2 border-dashed border-border">
              <div className="text-center p-8">
                <QrCode className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  Camera access required for QR scanning
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Or switch to &quot;Enter Code&quot; mode
                </p>
              </div>
            </div>
            <p className="text-center text-sm text-muted-foreground">
              Point your camera at the QR code displayed at the business
            </p>
          </div>
        )}

        {/* Resolved Token Preview */}
        {resolvedToken && (
          <div className="mt-6 p-4 bg-primary/5 border border-primary/20 rounded-xl">
            <div className="flex items-start gap-3">
              <Store className="w-6 h-6 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">{resolvedToken.business_name}</p>
                {resolvedToken.branch_name && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                    <MapPin className="w-4 h-4" />
                    {resolvedToken.branch_name}
                  </p>
                )}
                {resolvedToken.table_number && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Table: {resolvedToken.table_number}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Help Text */}
        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">
            Look for the &quot;Scan to Order&quot; display at the business
          </p>
        </div>
      </div>
    </div>
  );
}

