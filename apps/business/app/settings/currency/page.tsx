'use client';

import { useAuth } from '@mot/auth';
import { useQuery } from '@tanstack/react-query';
import { currencyService } from '@mot/api-client';
import { Coins, Check, ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@mot/ui';

/**
 * Business Currency Settings Page
 * Set currency preferences for pricing and billing
 */
export default function CurrencySettingsPage() {
  const { businessId } = useAuth();
  const router = useRouter();
  const [selectedCurrency, setSelectedCurrency] = useState<number | null>(null);

  // Fetch available currencies
  const { data: currencies, isLoading } = useQuery({
    queryKey: ['currencies'],
    queryFn: () => currencyService.getCurrencies(),
  });

  // Fetch active currencies (for future use)
  useQuery({
    queryKey: ['currencies', 'active'],
    queryFn: () => currencyService.getActiveCurrencies(),
  });

  if (!businessId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-text">
        <p className="text-text-muted">No active business found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Currency Settings</h1>
            <p className="text-sm text-text-muted mt-1">
              Set the primary currency for your business
            </p>
          </div>
        </div>

        {/* Currency Selection */}
        <div className="rounded-2xl border border-border bg-surface/80 p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Coins className="w-5 h-5 text-primary-500" />
            Available Currencies
          </h2>
          {isLoading ? (
            <div className="animate-pulse space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-muted rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {currencies?.currencies?.map((currency) => (
                <button
                  key={currency.id}
                  onClick={() => setSelectedCurrency(currency.id)}
                  className={cn(
                    'flex items-center justify-between p-4 rounded-xl border transition-colors text-left',
                    selectedCurrency === currency.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-background/60 hover:border-primary/50'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-bold text-primary-500">{currency.symbol}</span>
                    <div>
                      <p className="font-medium">{currency.name}</p>
                      <p className="text-xs text-text-muted">{currency.code}</p>
                    </div>
                  </div>
                  {selectedCurrency === currency.id && (
                    <Check className="w-5 h-5 text-primary-500" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Currency Info */}
        <div className="rounded-2xl border border-primary-200/80 bg-primary-500/5 p-6">
          <div className="flex items-start gap-3">
            <Coins className="w-5 h-5 text-primary-500 mt-0.5" />
            <div>
              <h4 className="font-medium">Currency affects pricing display</h4>
              <p className="text-sm text-text-muted mt-1">
                The selected currency will be used for displaying prices on your menu,
                services, and invoices. Make sure to update your prices after changing currency.
              </p>
            </div>
          </div>
        </div>

        {/* Save Button */}
        {selectedCurrency && (
          <div className="flex justify-end">
            <button className="px-6 py-2.5 rounded-xl bg-primary-500 text-white font-medium hover:bg-primary-600 transition-colors">
              Save Currency Settings
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

