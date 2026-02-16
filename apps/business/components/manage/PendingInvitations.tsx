'use client';

import { usePendingInvitations, useAcceptInvitation, useDeclineInvitation } from '../../hooks/useStaff';
import { Building2, Clock, CheckCircle, XCircle, Mail, Calendar } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

/**
 * PendingInvitations Component
 * 
 * Displays pending staff invitations for the current user
 * Allows accepting or declining invitations
 * Mobile-first responsive design
 */
export function PendingInvitations() {
  const { data: invitations, isLoading } = usePendingInvitations();
  const acceptInvitation = useAcceptInvitation();
  const declineInvitation = useDeclineInvitation();

  const handleAccept = async (invitationId: number) => {
    if (!confirm('Accept this invitation? You will be added as staff to this business.')) return;

    try {
      await acceptInvitation.mutateAsync(invitationId);
      alert('Invitation accepted! You are now part of the team.');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to accept invitation');
    }
  };

  const handleDecline = async (invitationId: number) => {
    if (!confirm('Decline this invitation? This action cannot be undone.')) return;

    try {
      await declineInvitation.mutateAsync(invitationId);
      alert('Invitation declined.');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to decline invitation');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!invitations || invitations.length === 0) {
    return (
      <div className="text-center py-12">
        <Mail className="w-12 h-12 text-gray-400 mx-auto" />
        <p className="mt-4 text-gray-600">No pending invitations</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Pending Invitations</h3>
      
      <div className="grid grid-cols-1 gap-4">
        {invitations.map((invitation) => {
          const isExpired = new Date(invitation.expires_at) < new Date();
          
          return (
            <div
              key={invitation.id}
              className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6 hover:shadow-md transition-shadow"
            >
              {/* Business Info */}
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-6 h-6 text-primary-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-gray-900 truncate">
                    {invitation.business?.name || 'Business'}
                  </h4>
                  <p className="text-sm text-gray-600 mt-1">
                    Role: <span className="font-medium">{invitation.role?.role_name || 'Staff'}</span>
                  </p>
                  {invitation.message && (
                    <p className="text-sm text-gray-600 mt-2 italic">&quot;{invitation.message}&quot;</p>
                  )}
                </div>
              </div>

              {/* Details */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">
                    Invited {formatDistanceToNow(new Date(invitation.invited_at), { addSuffix: true })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Calendar className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">
                    Expires {formatDistanceToNow(new Date(invitation.expires_at), { addSuffix: true })}
                  </span>
                </div>
              </div>

              {/* Branches */}
              {invitation.branch_ids && invitation.branch_ids.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-gray-500 mb-2">Assigned Branches:</p>
                  <div className="flex flex-wrap gap-2">
                    {invitation.branch_ids.map((branchId) => (
                      <span
                        key={branchId}
                        className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                      >
                        Branch #{branchId}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="mt-4 flex flex-col sm:flex-row gap-2 sm:gap-3">
                {isExpired ? (
                  <div className="flex items-center gap-2 text-red-600 text-sm">
                    <XCircle className="w-4 h-4" />
                    <span>This invitation has expired</span>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => handleAccept(invitation.id)}
                      disabled={acceptInvitation.isPending}
                      className="flex-1 sm:flex-none px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 touch-manipulation min-h-[44px]"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>{acceptInvitation.isPending ? 'Accepting...' : 'Accept'}</span>
                    </button>
                    <button
                      onClick={() => handleDecline(invitation.id)}
                      disabled={declineInvitation.isPending}
                      className="flex-1 sm:flex-none px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 touch-manipulation min-h-[44px]"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{declineInvitation.isPending ? 'Declining...' : 'Decline'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

