/**
 * BusinessDetailsModal Component
 * Full-screen modal showing complete business details
 */

import { X, Building2, Mail, Phone, Calendar, Star, CheckCircle, Clock, XCircle } from 'lucide-react';
import { format } from '@mot/utils';
import type { AdminBusiness } from '@mot/api-client';

interface BusinessDetailsModalProps {
  business: AdminBusiness | null;
  isOpen: boolean;
  onClose: () => void;
  onApprove?: (_business: AdminBusiness) => void;
  onReject?: (_business: AdminBusiness) => void;
}

export function BusinessDetailsModal({ business, isOpen, onClose, onApprove, onReject }: BusinessDetailsModalProps) {
  if (!isOpen || !business) return null;

  const getStatusBadge = () => {
    switch (business.status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-800 text-sm font-medium rounded-full">
            <Clock className="w-4 h-4" />
            Pending Approval
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 text-sm font-medium rounded-full">
            <CheckCircle className="w-4 h-4" />
            Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-800 text-sm font-medium rounded-full">
            <XCircle className="w-4 h-4" />
            Rejected
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" role="dialog" aria-modal="true">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" data-testid="business-details-modal">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 lg:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="p-3 bg-primary-100 rounded-lg flex-shrink-0">
                <Building2 className="w-6 h-6 text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-bold text-gray-900 mb-1">{business.name}</h2>
                {getStatusBadge()}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation flex-shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 lg:p-6 space-y-6">
          {/* Basic Information */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3">Basic Information</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500">Category</p>
                  <p className="text-sm font-medium text-gray-900">{business.category}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Star className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500">Rating</p>
                  <p className="text-sm font-medium text-gray-900">
                    {business.rating?.toFixed(1) || 'N/A'} ({business.total_reviews || 0} reviews)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Owner Information */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3">Owner Information</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-sm font-medium text-gray-900 break-all">{business.owner_email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="text-sm font-medium text-gray-900">{business.phone_number || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Submission Details */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3">Submission Details</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500">Submitted On</p>
                  <p className="text-sm font-medium text-gray-900">
                    {format(new Date(business.created_at), 'MMMM dd, yyyy \'at\' h:mm a')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        {business.status === 'pending' && (
          <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4 lg:p-6">
            <div className="flex gap-3">
              <button
                onClick={() => {
                  onReject?.(business);
                  onClose();
                }}
                className="flex-1 px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors min-h-[44px] touch-manipulation"
              >
                Reject
              </button>
              <button
                onClick={() => {
                  onApprove?.(business);
                  onClose();
                }}
                className="flex-1 px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors min-h-[44px] touch-manipulation"
              >
                Approve
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

