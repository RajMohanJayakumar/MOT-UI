'use client';

import { AlertCircle, XCircle } from 'lucide-react';

interface PendingApprovalBannerProps {
  status: 'pending' | 'approved' | 'disabled';
  rejectionReason?: string | null;
}

/**
 * Pending Approval Banner
 * 
 * Shows a banner on the business dashboard when business is pending approval
 * Informs owner they can still manage everything but business won't be visible to customers yet
 */
export function PendingApprovalBanner({ status, rejectionReason }: PendingApprovalBannerProps) {
  if (status === 'approved') {
    // Don't show banner for approved businesses
    return null;
  }

  if (status === 'disabled') {
    return (
      <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <div className="flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-red-900 dark:text-red-100 mb-1">
              Business Disabled
            </h3>
            <p className="text-sm text-red-800 dark:text-red-200">
              Your business has been disabled by our team.
              {rejectionReason && (
                <>
                  <br />
                  <span className="font-medium">Reason:</span> {rejectionReason}
                </>
              )}
            </p>
            <p className="text-sm text-red-800 dark:text-red-200 mt-2">
              Please contact support for more information.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Pending status
  return (
    <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
            Business Pending Approval
          </h3>
          <p className="text-sm text-blue-800 dark:text-blue-200">
            Your business is currently under review by our team. You can continue to:
          </p>
          <ul className="text-sm text-blue-800 dark:text-blue-200 mt-2 ml-4 list-disc space-y-1">
            <li>Add and manage services</li>
            <li>Invite and manage staff members</li>
            <li>Configure business settings</li>
            <li>Set up your business profile</li>
          </ul>
          <p className="text-sm text-blue-800 dark:text-blue-200 mt-2">
            <span className="font-medium">Note:</span> Your business will be visible to customers once approved by our team.
          </p>
        </div>
      </div>
    </div>
  );
}

