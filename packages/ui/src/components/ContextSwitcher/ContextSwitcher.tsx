'use client';

/**
 * Context Switcher Component
 * Allows users to switch between their owned businesses, branches, and communities
 */

import React, { useState, useRef, useEffect } from 'react';
import { clsx } from 'clsx';

export interface BusinessContext {
  business_id: number;
  business_name: string;
  is_primary: boolean;
  role: 'owner';
}

export interface BranchContext {
  branch_id: number;
  branch_name: string;
  business_id?: number;
  is_primary?: boolean;
  role: 'owner' | 'manager' | 'staff';
}

export interface CommunityContext {
  community_id: number;
  community_name: string;
  is_primary?: boolean;
}

export interface ContextSwitcherProps {
  businessContexts: BusinessContext[];
  branchContexts: BranchContext[];
  communityContexts?: CommunityContext[];
  currentBusinessId?: number;
  currentBranchId?: number;
  currentCommunityId?: number;
	  onBusinessChange?: (_businessId: number) => void;
	  onBranchChange?: (_branchId: number) => void;
	  onCommunityChange?: (_communityId: number) => void;
  showBranches?: boolean;
  showCommunities?: boolean;
  className?: string;
}

export const ContextSwitcher: React.FC<ContextSwitcherProps> = ({
  businessContexts,
  branchContexts,
  communityContexts: _communityContexts = [],
  currentBusinessId,
  currentBranchId,
  currentCommunityId: _currentCommunityId,
  onBusinessChange,
  onBranchChange,
  onCommunityChange: _onCommunityChange,
  showBranches = true,
  showCommunities: _showCommunities = false,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  const currentBusiness = businessContexts.find(b => b.business_id === currentBusinessId);
  const currentBranch = branchContexts.find(b => b.branch_id === currentBranchId);

  const displayText = currentBusiness?.business_name || 'Select Business';
  const subText = currentBranch?.branch_name;

  return (
    <div ref={dropdownRef} className={clsx('relative', className)}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left shadow-sm transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
      >
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{displayText}</p>
          {subText && (
            <p className="text-xs text-gray-500 truncate">{subText}</p>
          )}
        </div>
        <svg
          className={clsx('h-4 w-4 text-gray-400 transition-transform', isOpen && 'rotate-180')}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-1 w-64 rounded-lg border border-gray-200 bg-white shadow-lg">
          {/* Businesses Section */}
          {businessContexts.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1 text-xs font-semibold uppercase text-gray-500">Businesses</p>
              {businessContexts.map((business) => (
                <button
                  key={business.business_id}
                  type="button"
                  onClick={() => {
                    onBusinessChange?.(business.business_id);
                    setIsOpen(false);
                  }}
                  className={clsx(
                    'flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors',
                    business.business_id === currentBusinessId
                      ? 'bg-primary/10 text-primary'
                      : 'text-gray-700 hover:bg-gray-100'
                  )}
                >
                  <span className="flex-1 truncate">{business.business_name}</span>
                  {business.is_primary && (
                    <span className="text-xs text-gray-400">Primary</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Branches Section */}
          {showBranches && branchContexts.length > 0 && (
            <>
              <div className="border-t border-gray-100" />
              <div className="p-2">
                <p className="px-2 py-1 text-xs font-semibold uppercase text-gray-500">Branches</p>
                {branchContexts.map((branch) => (
                  <button
                    key={branch.branch_id}
                    type="button"
                    onClick={() => {
                      onBranchChange?.(branch.branch_id);
                      setIsOpen(false);
                    }}
                    className={clsx(
                      'flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors',
                      branch.branch_id === currentBranchId
                        ? 'bg-primary/10 text-primary'
                        : 'text-gray-700 hover:bg-gray-100'
                    )}
                  >
                    <span className="flex-1 truncate">{branch.branch_name}</span>
                    <span className="text-xs capitalize text-gray-400">{branch.role}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

ContextSwitcher.displayName = 'ContextSwitcher';

