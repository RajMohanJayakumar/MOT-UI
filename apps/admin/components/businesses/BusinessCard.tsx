/**
 * BusinessCard Component
 * Mobile-friendly card view for business list
 */

import { Building2, MapPin, Calendar, CheckCircle, Clock, XCircle, Eye } from 'lucide-react';
import { format } from '@mot/utils';
import type { AdminBusiness } from '@mot/api-client';

interface BusinessCardProps {
  business: AdminBusiness;
	  onViewDetails: (_business: AdminBusiness) => void;
	  onApprove?: (_business: AdminBusiness) => void;
	  onReject?: (_business: AdminBusiness) => void;
}

export function BusinessCard({ business, onViewDetails, onApprove, onReject }: BusinessCardProps) {
  const getStatusBadge = () => {
    switch (business.status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-100 text-amber-800 text-xs font-medium rounded">
            <Clock className="w-3 h-3" />
            Pending
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">
            <CheckCircle className="w-3 h-3" />
            Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded">
            <XCircle className="w-3 h-3" />
            Rejected
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow" data-testid="business-card">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="p-2 bg-primary-100 rounded-lg flex-shrink-0">
            <Building2 className="w-5 h-5 text-primary-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 truncate">{business.name}</h3>
            <p className="text-sm text-gray-600">{business.category}</p>
          </div>
        </div>
        {getStatusBadge()}
      </div>

      {/* Details */}
      <div className="space-y-2 mb-4">
        <div className="flex items-start gap-2 text-sm text-gray-600">
          <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="truncate">{business.owner_email}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Calendar className="w-4 h-4 flex-shrink-0" />
          <span>Submitted: {format(new Date(business.created_at), 'MMM dd, yyyy')}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2">
        <button
          onClick={() => onViewDetails(business)}
          className="w-full px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors min-h-[44px] flex items-center justify-center gap-2 touch-manipulation"
        >
          <Eye className="w-4 h-4" />
          View Details
        </button>

        {business.status === 'pending' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onApprove?.(business)}
              className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors min-h-[44px] touch-manipulation"
            >
              Approve
            </button>
            <button
              onClick={() => onReject?.(business)}
              className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors min-h-[44px] touch-manipulation"
            >
              Reject
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

