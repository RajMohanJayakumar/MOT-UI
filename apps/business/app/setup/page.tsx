'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@mot/auth';
import { useQuery } from '@tanstack/react-query';
import { enhancedBusinessService } from '@mot/api-client';
import { BusinessSetupWizard } from '../../components/BusinessSetupWizard';
import { Loader2 } from 'lucide-react';

/**
 * Business Setup Page
 *
 * Allows business owners to create/complete their business profile
 * Redirects to dashboard if business is already properly configured
 * Shows wizard if business is a placeholder (name = 'My Business')
 *
 * Query params:
 * - new=true: Force creation of a new business (for owners adding additional businesses)
 */
export default function SetupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isCreatingNewBusiness = searchParams.get('new') === 'true';
  const { isAuthenticated, isLoading, hasHydrated, businessId } = useAuth();
  const [showWizard, setShowWizard] = useState(false);

  // Fetch business data to check if it needs setup
  const { data: businessesData, isLoading: isLoadingBusinesses } = useQuery({
    queryKey: ['my-businesses-setup'],
    queryFn: () => enhancedBusinessService.getMyBusinesses(),
    enabled: isAuthenticated && hasHydrated,
  });

  // Extract businesses array from API response (handles { data: Business[] } structure)
  interface BusinessData {
    id: number;
    name: string;
    description?: string;
  }
  const businesses: BusinessData[] = useMemo(() => {
    return Array.isArray(businessesData) ? businessesData : (businessesData as unknown as { data?: BusinessData[] })?.data || [];
  }, [businessesData]);

  useEffect(() => {
    // Wait for auth to fully load
    if (isLoading || !hasHydrated) {
      return;
    }

    // Redirect to login if not authenticated
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    // Wait for businesses to load
    if (isLoadingBusinesses) {
      return;
    }

    // If creating a new business (from "Create New Business" button), always show wizard
    if (isCreatingNewBusiness) {
      setShowWizard(true);
      return;
    }

    // Check if user has a business that needs setup
    const currentBusiness = businesses.find((b: any) => b.id === businessId);

    // Business needs setup if:
    // 1. No business exists, OR
    // 2. Business name is placeholder 'My Business', OR
    // 3. Business description is 'Business setup pending'
    const needsSetup = !currentBusiness ||
      currentBusiness.name === 'My Business' ||
      currentBusiness.description === 'Business setup pending';

    if (currentBusiness && !needsSetup) {
      // Business is already configured, redirect to dashboard
      router.push('/dashboard');
      return;
    }

    // All conditions met - show the wizard
    setShowWizard(true);
  }, [isAuthenticated, isLoading, hasHydrated, businessId, businesses, isLoadingBusinesses, router, isCreatingNewBusiness]);

  // Show loading state while checking auth or before wizard is ready
  if (isLoading || !hasHydrated || isLoadingBusinesses || !showWizard) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-background to-orange-100 dark:from-gray-900 dark:via-background dark:to-gray-800 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="bg-card border border-border rounded-2xl shadow-xl p-8 text-center">
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show setup wizard
  // - If creating new business (new=true), don't pass existingBusinessId so it creates a fresh one
  // - Otherwise, pass businessId to update placeholder business
  return <BusinessSetupWizard existingBusinessId={isCreatingNewBusiness ? undefined : (businessId ?? undefined)} />;
}

