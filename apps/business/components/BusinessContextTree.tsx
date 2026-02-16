'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, GitBranch, Check, ChevronRight, ChevronDown, User, Plus, ExternalLink, MapPin } from 'lucide-react';
import { cn } from '@mot/ui';

interface BusinessContext {
  business_id: number;
  business_name: string;
  is_primary?: boolean;
}

interface BranchContext {
  branch_id: number;
  branch_name: string;
  business_id?: number; // Optional - may not be present in auth store context
  is_primary?: boolean;
}

interface CommunityContext {
  community_id: number;
  community_name: string;
  is_primary?: boolean;
  role: 'owner';
}

interface BusinessContextTreeProps {
  businessContexts: BusinessContext[];
  branchContexts: BranchContext[];
  communityContexts?: CommunityContext[];
  activeBusinessId: number | null;
  activeBranchId: number | null;
  activeBusinessName?: string;
  onBusinessChange: (_businessId: number) => void;
  onBranchChange: (_branchId: number) => void;
  onCommunityChange?: (_communityId: number) => void;
  onSwitchToCustomer: () => void;
  hasCustomerRole?: boolean;
}

export function BusinessContextTree({
  businessContexts,
  branchContexts,
  communityContexts = [],
  activeBusinessId,
  activeBranchId,
  activeBusinessName,
  onBusinessChange,
  onBranchChange,
  onCommunityChange,
  onSwitchToCustomer,
  hasCustomerRole = true,
}: BusinessContextTreeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedBusinesses, setExpandedBusinesses] = useState<Set<number>>(
    new Set(activeBusinessId ? [activeBusinessId] : [])
  );
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const hasCommunities = communityContexts && communityContexts.length > 0;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleExpanded = (businessId: number) => {
    const newExpanded = new Set(expandedBusinesses);
    if (newExpanded.has(businessId)) {
      newExpanded.delete(businessId);
    } else {
      newExpanded.add(businessId);
    }
    setExpandedBusinesses(newExpanded);
  };

  const getBranchesForBusiness = (businessId: number) => {
    return branchContexts.filter(b => b.business_id === businessId);
  };

  const hasBusinesses = businessContexts && businessContexts.length > 0;
  const activeBusiness = businessContexts?.find(b => b.business_id === activeBusinessId);
  const displayName = activeBusiness?.business_name || activeBusinessName || 'Select Business';

  const handleSetupBusiness = () => {
    setIsOpen(false);
    router.push('/setup');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'flex items-center gap-2 px-3 py-2 text-sm text-text bg-surface hover:bg-muted rounded-lg border border-border transition-all',
          'min-h-[44px]',
          isOpen && 'ring-2 ring-primary/30 border-primary/50'
        )}
        data-testid="business-context-switcher"
      >
        <Building2 className="w-4 h-4 text-primary" />
        <span className="font-medium max-w-[160px] truncate">{displayName}</span>
        <ChevronDown className={cn('w-4 h-4 text-text-muted transition-transform', isOpen && 'rotate-180')} />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          className="absolute right-0 mt-2 w-80 bg-surface rounded-xl shadow-xl border border-border overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200"
          data-testid="context-switcher-dropdown"
        >
          {/* Tree View of Businesses & Branches */}
          {hasBusinesses ? (
            <div className="max-h-80 overflow-y-auto">
              <div className="px-3 py-2 bg-muted/50 border-b border-border">
                <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">Your Businesses</p>
              </div>
              <div className="py-1">
                {businessContexts.map((business) => {
                  const branches = getBranchesForBusiness(business.business_id);
                  const hasBranches = branches.length > 0;
                  const isExpanded = expandedBusinesses.has(business.business_id);
                  const isActive = activeBusinessId === business.business_id;

                  return (
                    <div key={business.business_id} data-testid={`business-item-${business.business_id}`}>
                      {/* Business Row */}
                      <div
                        className={cn(
                          'flex items-center gap-1 px-2 py-1.5 mx-1 rounded-lg transition-colors group',
                          isActive ? 'bg-primary/10' : 'hover:bg-muted'
                        )}
                      >
                        {hasBranches && (
                          <button
                            onClick={(e) => { e.stopPropagation(); toggleExpanded(business.business_id); }}
                            className="p-1 rounded hover:bg-muted/80 transition-colors"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-text-muted" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-text-muted" />
                            )}
                          </button>
                        )}
                        {!hasBranches && <div className="w-6" />}

                        <button
                          onClick={() => { onBusinessChange(business.business_id); setIsOpen(false); }}
                          className="flex-1 flex items-center gap-2 py-1 text-left"
                        >
                          <Building2 className={cn('w-4 h-4', isActive ? 'text-primary' : 'text-text-muted')} />
                          <span className={cn('text-sm flex-1 truncate', isActive && 'font-medium text-primary')}>
                            {business.business_name}
                          </span>
                          {business.is_primary && (
                            <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded font-medium">
                              Primary
                            </span>
                          )}
                          {isActive && <Check className="w-4 h-4 text-primary flex-shrink-0" />}
                        </button>

                        {/* Open in New Tab button - shown on hover for non-active businesses */}
                        {!isActive && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              // Open my businesses with business context in new tab
                              window.open(`/my?business_id=${business.business_id}`, '_blank');
                              setIsOpen(false);
                            }}
                            className="p-1.5 rounded hover:bg-primary/20 transition-colors opacity-0 group-hover:opacity-100"
                            title="Open in new tab"
                            data-testid={`open-business-newtab-${business.business_id}`}
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-primary" />
                          </button>
                        )}
                      </div>

                      {/* Branches (if expanded) */}
                      {hasBranches && isExpanded && (
                        <div className="ml-6 border-l-2 border-border/60 pl-2 py-1">
                          {branches.map((branch) => {
                            const isBranchActive = activeBranchId === branch.branch_id;
                            return (
                              <div
                                key={branch.branch_id}
                                className={cn(
                                  'flex items-center gap-1 rounded-lg text-sm transition-colors group',
                                  isBranchActive ? 'bg-blue-50 dark:bg-blue-900/20' : 'hover:bg-muted'
                                )}
                              >
                                <button
                                  onClick={() => { onBranchChange(branch.branch_id); setIsOpen(false); }}
                                  className="flex-1 flex items-center gap-2 px-2 py-1.5 text-left"
                                >
                                  <GitBranch className={cn('w-4 h-4', isBranchActive ? 'text-blue-600' : 'text-text-muted')} />
                                  <span className={cn('flex-1 truncate', isBranchActive && 'font-medium text-blue-700 dark:text-blue-400')}>
                                    {branch.branch_name}
                                  </span>
                                  {branch.is_primary && (
                                    <span className="text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded font-medium">
                                      Main
                                    </span>
                                  )}
                                  {isBranchActive && <Check className="w-4 h-4 text-blue-600 flex-shrink-0" />}
                                </button>

                                {/* Open Branch in New Tab button - shown on hover for non-active branches */}
                                {!isBranchActive && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      // Open my businesses with business and branch context in new tab
                                      window.open(`/my?business_id=${business.business_id}&branch_id=${branch.branch_id}`, '_blank');
                                      setIsOpen(false);
                                    }}
                                    className="p-1.5 mr-1 rounded hover:bg-blue-200 dark:hover:bg-blue-800/40 transition-colors opacity-0 group-hover:opacity-100"
                                    title="Open in new tab"
                                    data-testid={`open-branch-newtab-${branch.branch_id}`}
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* No Business Setup State */
            <div className="p-4 text-center">
              <div className="w-12 h-12 mx-auto mb-3 bg-primary/10 rounded-full flex items-center justify-center">
                <Building2 className="w-6 h-6 text-primary" />
              </div>
              <p className="text-sm font-medium text-text">No business set up yet</p>
              <p className="text-xs text-text-muted mt-1">Create your first business to get started</p>
              <button
                onClick={handleSetupBusiness}
                className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                data-testid="setup-business-button"
              >
                <Plus className="w-4 h-4" />
                Set up your business
              </button>
            </div>
          )}

          {/* Communities Section */}
          {hasCommunities && (
            <div className="border-t border-border">
              <div className="px-3 py-2 bg-muted/50">
                <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">Your Communities</p>
              </div>
              <div className="py-1">
                {communityContexts.map((community) => (
                  <button
                    key={community.community_id}
                    onClick={() => {
                      if (onCommunityChange) {
                        onCommunityChange(community.community_id);
                      }
                      router.push('/community');
                      setIsOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-text hover:bg-muted transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-purple-500" />
                    <span className="flex-1 text-left truncate">{community.community_name}</span>
                    {community.is_primary && (
                      <span className="text-[10px] bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded font-medium">
                        Primary
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="border-t border-border bg-muted/30">
            {/* Create New Business - only show if user already has businesses */}
            {hasBusinesses && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  // Open setup page with 'new' flag to indicate creating additional business
                  router.push('/setup?new=true');
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text hover:bg-muted transition-colors border-b border-border/50"
                data-testid="create-new-business-button"
              >
                <Plus className="w-4 h-4 text-primary" />
                <span className="font-medium text-primary">Create New Business</span>
              </button>
            )}
            {hasCustomerRole && (
              <button
                onClick={() => { onSwitchToCustomer(); setIsOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text hover:bg-muted transition-colors"
                data-testid="switch-to-customer-button"
              >
                <User className="w-4 h-4 text-text-muted" />
                <span>Switch to Customer App</span>
                <ExternalLink className="w-3.5 h-3.5 ml-auto text-text-muted" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

