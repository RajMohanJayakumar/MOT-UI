'use client';

import { useAuth } from '@mot/auth';
import { Building2, MapPin, User } from 'lucide-react';

/**
 * BusinessContextSelector Component
 *
 * Displays current business, branch, and role context in a compact, read-only format.
 * Shows:
 * - Business name
 * - Branch name (if available)
 * - Role name
 *
 * This is a simplified selector that just displays the current context.
 * For switching contexts, users should use the context switcher in the navigation header.
 */
export function BusinessContextSelector() {
  const { activeRole } = useAuth();

  if (!activeRole) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-muted/50 border border-border/60">
      {/* Business */}
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border/60">
        <Building2 className="w-4 h-4 text-primary-500" />
        <span className="text-sm font-medium text-text">
          {activeRole.business_name || 'No Business'}
        </span>
      </div>

      {/* Branch (if available) */}
      {activeRole.branch_name && (
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border/60">
          <MapPin className="w-4 h-4 text-secondary-500" />
          <span className="text-sm text-text-muted">
            {activeRole.branch_name}
          </span>
        </div>
      )}

      {/* Role */}
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border/60">
        <User className="w-4 h-4 text-accent-500" />
        <span className="text-sm text-text-muted capitalize">
          {activeRole.role_name.replace(/_/g, ' ')}
        </span>
      </div>
    </div>
  );
}

