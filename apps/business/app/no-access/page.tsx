'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@mot/auth';
import { AlertCircle, ArrowRight, Building2 } from 'lucide-react';

/**
 * No Business Access Page
 *
 * Shown when a user tries to access the business app but:
 * - Has no business roles assigned, OR
 * - Has been deactivated/removed from all businesses
 *
 * Provides a clear message and navigation to customer app
 */
export default function NoBusinessAccessPage() {
  const router = useRouter();
  const { user, availableRoles, logout, hasHydrated, isLoading, businessId, switchRole } = useAuth();

  // Don't auto-redirect - let user click the button to go to dashboard
  // This prevents redirect loops

  const handleGoToCustomer = () => {
    // Open customer app in new tab
    window.open('http://localhost:3001/discover', '_blank');
  };

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  // Check if user has business_owner role (only after hydration)
  const hasBusinessOwnerRole = hasHydrated && availableRoles?.some(r => r.role_name === 'business_owner');

  // Check if user already has a business
  const hasExistingBusiness = hasHydrated && !!businessId;

  const handleGoToDashboard = async () => {
    // Find the business_owner role
    const businessOwnerRole = availableRoles?.find(r => r.role_name === 'business_owner');

    if (!businessOwnerRole) {
      return;
    }

    // Always switch to business_owner role (even if activeRole is undefined or different)
    await switchRole(businessOwnerRole);

    // Small delay to ensure role switch is complete
    await new Promise(resolve => setTimeout(resolve, 100));

    // Navigate to setup page if no business, otherwise dashboard
    router.push(hasExistingBusiness ? '/dashboard' : '/setup');
  };

  // Show loading state while hydrating
  if (!hasHydrated || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-background to-orange-100 dark:from-gray-900 dark:via-background dark:to-gray-800 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="bg-card border border-border rounded-2xl shadow-xl p-8 text-center">
            <div className="mx-auto w-20 h-20 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center mb-6 animate-pulse">
              <AlertCircle className="w-10 h-10 text-orange-600 dark:text-orange-400" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-3">
              Loading...
            </h1>
            <p className="text-muted-foreground">
              Please wait while we check your access
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-background to-orange-100 dark:from-gray-900 dark:via-background dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Card */}
        <div className="bg-card border border-border rounded-2xl shadow-xl p-8 text-center">
          {/* Icon */}
          <div className="mx-auto w-20 h-20 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center mb-6">
            <AlertCircle className="w-10 h-10 text-orange-600 dark:text-orange-400" />
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-foreground mb-3">
            No Business Access
          </h1>

          {/* Message */}
          <p className="text-muted-foreground mb-6 leading-relaxed">
            You don&apos;t have permission to access the business dashboard. This could be because:
          </p>

          <ul className="text-left text-sm text-muted-foreground mb-8 space-y-2 bg-muted rounded-lg p-4">
            <li className="flex items-start">
              <span className="text-orange-500 mr-2">•</span>
              <span>You haven&apos;t created a business yet</span>
            </li>
            <li className="flex items-start">
              <span className="text-orange-500 mr-2">•</span>
              <span>Your business access has been deactivated</span>
            </li>
            <li className="flex items-start">
              <span className="text-orange-500 mr-2">•</span>
              <span>You were removed from the business</span>
            </li>
          </ul>

          {/* User Info */}
          {user && (
            <div className="mb-6 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <p className="text-sm text-foreground">
                Logged in as: <span className="font-medium">{user.email}</span>
              </p>
              {availableRoles && availableRoles.length > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  Available roles: {availableRoles.map(r => r.role_name).join(', ')}
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3">
            {hasBusinessOwnerRole && (
              <>
                <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <p className="text-sm text-foreground font-medium mb-1">
                    🎉 You have Business Owner access!
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {hasExistingBusiness
                      ? 'Click below to access your business dashboard.'
                      : 'Click below to set up your business and start managing your services.'}
                  </p>
                </div>
                <button
                  onClick={handleGoToDashboard}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-medium py-3 px-6 rounded-lg transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                >
                  <Building2 className="w-5 h-5" />
                  {hasExistingBusiness ? 'Go to Business Dashboard' : 'Create Your Business'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              onClick={handleGoToCustomer}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-3 px-6 rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md"
            >
              Go to Customer App
            </button>

            <button
              onClick={handleLogout}
              className="w-full bg-background hover:bg-muted text-foreground font-medium py-3 px-6 rounded-lg border border-border transition-colors duration-200"
            >
              Logout
            </button>
          </div>

          {/* Help Text */}
          <p className="mt-6 text-xs text-muted-foreground">
            Need help? Contact your business administrator or{' '}
            <a href="mailto:support@mot.com" className="text-green-600 dark:text-green-400 hover:underline">
              support@mot.com
            </a>
          </p>
        </div>

        {/* Additional Info */}
        {!hasBusinessOwnerRole && (
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Want to create a business?{' '}
              <button
                onClick={() => router.push('/auth/register')}
                className="text-green-600 dark:text-green-400 hover:underline font-medium"
              >
                Register as Business Owner
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

