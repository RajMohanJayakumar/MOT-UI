'use client';

import { useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useAuthStore } from '@mot/auth';
import { useQuery } from '@tanstack/react-query';
import { enhancedBusinessService } from '@mot/api-client';
import {
  Building2,
  MapPin,
  ArrowRight,
  Plus,
  ExternalLink,
  Briefcase,
  Crown,
  UserCheck,
} from 'lucide-react';
import { cn } from '@mot/ui';
import Link from 'next/link';

interface BusinessItem {
  id: number;
  name: string;
  description?: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  branch_count: number;
  role: 'owner' | 'co_owner' | 'staff';
  is_primary?: boolean;
}

interface BranchItem {
  branch_id: number;
  branch_name: string;
  business_id?: number;
  business_name?: string;
  role: 'owner' | 'manager' | 'staff';
}

/**
 * My Businesses Page
 * Entry point for users with multiple businesses or branch access
 * 
 * Shows:
 * - Businesses the user owns (with Manage action)
 * - Businesses where user is co-owner (with Manage action)
 * - Branches where user works as staff/manager (with Work action)
 */
export default function MyBusinessesPage() {
  const router = useRouter();
  const { user, branchContexts, hasHydrated } = useAuth();
  const { setActiveBusinessId, setActiveBranchId } = useAuthStore();

  // Fetch detailed business list from API
  const { data: businesses = [], isLoading: businessesLoading } = useQuery({
    queryKey: ['my-businesses', user?.id],
    queryFn: async () => {
      const response = await enhancedBusinessService.getMyBusinesses();
      // Response should already be unwrapped by the http-client interceptor
      // If still wrapped, try to extract data
      const data = Array.isArray(response) ? response : (response as unknown as { data?: BusinessItem[] })?.data || [];
      return data as BusinessItem[];
    },
    enabled: !!user?.id && hasHydrated,
  });

  // Combine API data with context data for complete picture
  const ownedBusinesses = useMemo(
    () => businesses.filter(b => b.role === 'owner' || b.role === 'co_owner'),
    [businesses]
  );
  const staffBranches = useMemo(
    () => branchContexts?.filter(b => b.role === 'staff' || b.role === 'manager') || [],
    [branchContexts]
  );

  // Track if redirect has already been performed to prevent infinite loops
  const hasRedirected = useRef(false);

  // If user has exactly one business and no staff branches, redirect to dashboard
  useEffect(() => {
    if (!businessesLoading && hasHydrated && !hasRedirected.current) {
      if (ownedBusinesses.length === 1 && staffBranches.length === 0) {
        hasRedirected.current = true;
        const business = ownedBusinesses[0];
        setActiveBusinessId(business.id);
        router.replace('/dashboard');
      } else if (ownedBusinesses.length === 0 && staffBranches.length === 1) {
        // Staff with single branch - go directly to work
        hasRedirected.current = true;
        const branch = staffBranches[0];
        setActiveBranchId(branch.branch_id);
        router.replace('/live');
      }
    }
  }, [businessesLoading, hasHydrated, ownedBusinesses, staffBranches, router, setActiveBusinessId, setActiveBranchId]);

  // Handle selecting a business to manage
  const handleManageBusiness = (businessId: number) => {
    setActiveBusinessId(businessId);
    router.push('/dashboard');
  };

  // Handle opening business in new tab
  const handleOpenInNewTab = (businessId: number) => {
    setActiveBusinessId(businessId);
    window.open('/dashboard', '_blank');
  };

  // Handle working at a branch
  const handleWorkAtBranch = (branchId: number) => {
    setActiveBranchId(branchId);
    router.push('/live');
  };

  // Loading state
  if (businessesLoading || !hasHydrated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto" />
          <p className="mt-4 text-text-muted">Loading your businesses...</p>
        </div>
      </div>
    );
  }

  // No businesses or branches - show create option
  if (ownedBusinesses.length === 0 && staffBranches.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-6">
            <Building2 className="w-12 h-12 text-primary" />
          </div>
          <h1 className="text-2xl font-semibold text-text mb-2">No Businesses Yet</h1>
          <p className="text-text-muted mb-8">
            Create your first business to start managing orders, services, and staff.
          </p>
          <Link
            href="/setup"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-600 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Create New Business
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold">My Businesses</h1>
          <p className="mt-1 text-text-muted">
            Select a business to manage or a branch to work at
          </p>
        </div>

        {/* Owned Businesses Section */}
        {ownedBusinesses.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Crown className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-semibold">Your Businesses</h2>
            </div>
            <div className="space-y-3">
              {ownedBusinesses.map((business) => (
                <BusinessCard
                  key={business.id}
                  business={business}
                  onManage={() => handleManageBusiness(business.id)}
                  onOpenNewTab={() => handleOpenInNewTab(business.id)}
                />
              ))}
            </div>
            <Link
              href="/setup"
              className="mt-4 inline-flex items-center gap-2 text-sm text-primary hover:text-primary-600 font-medium"
            >
              <Plus className="w-4 h-4" />
              Create new business
            </Link>
          </section>
        )}

        {/* Staff Branches Section */}
        {staffBranches.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Briefcase className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-semibold">Where You Work</h2>
            </div>
            <div className="space-y-3">
              {staffBranches.map((branch) => (
                <BranchCard
                  key={branch.branch_id}
                  branch={branch}
                  onWork={() => handleWorkAtBranch(branch.branch_id)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

// ============================================
// Business Card Component
// ============================================

interface BusinessCardProps {
  business: BusinessItem;
  onManage: () => void;
  onOpenNewTab: () => void;
}

function BusinessCard({ business, onManage, onOpenNewTab }: BusinessCardProps) {
  const statusColors = {
    pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
    approved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    rejected: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
    suspended: 'bg-gray-100 text-gray-700 dark:bg-gray-900/50 dark:text-gray-300',
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 hover:border-primary/50 transition-colors">
      <div className="flex items-start gap-4">
        <div className="p-3 rounded-xl bg-primary/10">
          <Building2 className="w-6 h-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-lg font-semibold text-text">{business.name}</h3>
            <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', statusColors[business.status])}>
              {business.status}
            </span>
            {business.role === 'co_owner' && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300">
                Co-owner
              </span>
            )}
          </div>
          {business.description && (
            <p className="mt-1 text-sm text-text-muted line-clamp-1">{business.description}</p>
          )}
          <div className="mt-2 flex items-center gap-4 text-sm text-text-muted">
            <span className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              {business.branch_count} {business.branch_count === 1 ? 'branch' : 'branches'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenNewTab}
            className="p-2 rounded-lg hover:bg-muted transition-colors text-text-muted hover:text-text"
            title="Open in new tab"
          >
            <ExternalLink className="w-5 h-5" />
          </button>
          <button
            onClick={onManage}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl font-medium hover:bg-primary-600 transition-colors"
          >
            Manage
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// Branch Card Component
// ============================================

interface BranchCardProps {
  branch: BranchItem;
  onWork: () => void;
}

function BranchCard({ branch, onWork }: BranchCardProps) {
  const roleLabels = {
    owner: 'Branch Owner',
    manager: 'Manager',
    staff: 'Staff',
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 hover:border-blue-500/50 transition-colors">
      <div className="flex items-start gap-4">
        <div className="p-3 rounded-xl bg-blue-500/10">
          <MapPin className="w-6 h-6 text-blue-500" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-text">{branch.branch_name}</h3>
          {branch.business_name && (
            <p className="text-sm text-text-muted">{branch.business_name}</p>
          )}
          <div className="mt-2 flex items-center gap-2">
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
              <UserCheck className="w-3 h-3" />
              {roleLabels[branch.role]}
            </span>
          </div>
        </div>
        <button
          onClick={onWork}
          className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors"
        >
          Work
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

