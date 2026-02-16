/**
 * Staff Invitation Modal
 * Modal for viewing and responding to staff invitations
 * This is shown when clicking on a staff invitation notification
 * 
 * Responsive: Mobile-first design with touch-friendly interactions
 */

'use client';

import { useState } from 'react';
import { X, Briefcase, MapPin, CheckCircle, XCircle, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface StaffInvitation {
  id: number;
  business: {
    id: number;
    name: string;
    business_name?: string;
  };
  role: {
    id: number;
    role_name: string;
  };
  branch_ids: number[];
  branches?: Array<{ id: number; name: string; branch_name?: string }>;
  permissions: Record<string, boolean>;
  message?: string;
  invited_at: string;
  expires_at: string;
  invited_by_user?: {
    name: string;
  };
}

interface StaffInvitationModalProps {
  isOpen: boolean;
  onClose: () => void;
  invitation: StaffInvitation;
  onAccept: (_invitationId: number) => Promise<void>;
  onDecline: (_invitationId: number) => Promise<void>;
}

export function StaffInvitationModal({
  isOpen,
  onClose,
  invitation,
  onAccept,
  onDecline,
}: StaffInvitationModalProps) {
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const isExpired = new Date(invitation.expires_at) < new Date();

  const handleAccept = async () => {
    if (!confirm('Accept this invitation? You will be added as staff to this business.')) return;
    
    try {
      setLoading(true);
      await onAccept(invitation.id);
      alert('Invitation accepted! You are now part of the team.');
      onClose();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to accept invitation');
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = async () => {
    if (!confirm('Decline this invitation? This action cannot be undone.')) return;
    
    try {
      setLoading(true);
      await onDecline(invitation.id);
      alert('Invitation declined.');
      onClose();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to decline invitation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 pointer-events-none">
        <div 
          className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-full">
                <Briefcase className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Staff Invitation</h2>
                <p className="text-sm text-gray-500">
                  {invitation.business.business_name || invitation.business.name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 sm:p-6 space-y-6">
            {/* Expiry Warning */}
            {isExpired && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800 font-medium flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  This invitation has expired
                </p>
              </div>
            )}

            {/* Role */}
            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-2">Role</h3>
              <p className="text-base font-semibold capitalize">
                {invitation.role.role_name.replace('_', ' ')}
              </p>
            </div>

            {/* Branches */}
            {invitation.branches && invitation.branches.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Assigned Branches
                </h3>
                <div className="flex flex-wrap gap-2">
                  {invitation.branches.map((branch) => (
                    <span
                      key={branch.id}
                      className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm"
                    >
                      {branch.branch_name || branch.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Permissions */}
            {invitation.permissions && Object.keys(invitation.permissions).length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Permissions</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(invitation.permissions).map(([key, value]) => (
                    <div
                      key={key}
                      className="flex items-center gap-2 text-sm"
                    >
                      {value ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-gray-300" />
                      )}
                      <span className={value ? 'text-gray-900' : 'text-gray-400'}>
                        {key.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Message */}
            {invitation.message && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Message</h3>
                <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-4">
                  {invitation.message}
                </p>
              </div>
            )}

            {/* Metadata */}
            <div className="text-xs text-gray-500 space-y-1">
              {invitation.invited_by_user && (
                <p>Invited by: {invitation.invited_by_user.name}</p>
              )}
              <p>
                Invited {formatDistanceToNow(new Date(invitation.invited_at), { addSuffix: true })}
              </p>
              <p>
                Expires {formatDistanceToNow(new Date(invitation.expires_at), { addSuffix: true })}
              </p>
            </div>
          </div>

          {/* Actions */}
          {!isExpired && (
            <div className="flex flex-col-reverse sm:flex-row gap-3 p-4 sm:p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={handleDecline}
                disabled={loading}
                className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium min-h-[48px]"
              >
                Decline
              </button>
              <button
                onClick={handleAccept}
                disabled={loading}
                className="flex-1 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium min-h-[48px]"
              >
                {loading ? 'Processing...' : 'Accept Invitation'}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

