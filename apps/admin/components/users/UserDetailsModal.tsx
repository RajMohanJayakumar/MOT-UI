/**
 * User Details Modal Component
 * 
 * Displays detailed user information with management actions
 */

'use client';

import { useState } from 'react';
import { format } from '@mot/utils';
import { X, User, Mail, Phone, Calendar, Shield, CheckCircle, XCircle, Building2, GitBranch, Users, UserCheck } from 'lucide-react';
import { useAdminUser, useActivateUser, useDeactivateUser } from '@mot/api-client/hooks';
import { useLogAction } from '@mot/audit-log';
import { useAuth } from '@mot/auth';
import { DeactivateUserModal } from './DeactivateUserModal';

interface UserDetailsModalProps {
  userId: number;
  onClose: () => void;
}

export function UserDetailsModal({ userId, onClose }: UserDetailsModalProps) {
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [isImpersonating, setIsImpersonating] = useState(false);
  const [impersonateError, setImpersonateError] = useState<string | null>(null);

  const { data: user, isLoading } = useAdminUser(userId);
  const activateMutation = useActivateUser();
  const deactivateMutation = useDeactivateUser();
  const logAction = useLogAction();
  const { impersonateUser } = useAuth();

  const handleActivate = async () => {
    try {
      await activateMutation.mutateAsync(userId);
      
      // Log the action
      logAction({
        event_type: 'user.activate',
        severity: 'info',
        action: `Activated user: ${user?.name || user?.email}`,
        target_type: 'user',
        target_id: userId,
        target_name: user?.name || user?.email,
      });

      onClose();
    } catch (error) {
      console.error('Failed to activate user:', error);
    }
  };

  const handleDeactivate = async (reason: string) => {
    try {
      await deactivateMutation.mutateAsync({ userId, reason });
      
      // Log the action
      logAction({
        event_type: 'user.deactivate',
        severity: 'warning',
        action: `Deactivated user: ${user?.name || user?.email}`,
        description: `Reason: ${reason}`,
        target_type: 'user',
        target_id: userId,
        target_name: user?.name || user?.email,
        metadata: { reason },
      });

      setShowDeactivateModal(false);
      onClose();
    } catch (error) {
      console.error('Failed to deactivate user:', error);
    }
  };

  const handleImpersonate = async () => {
    try {
      setIsImpersonating(true);
      setImpersonateError(null);

      await impersonateUser(userId);

      // Log the action
      logAction({
        event_type: 'user.impersonate',
        severity: 'warning',
        action: `Started impersonating user: ${user?.name || user?.email}`,
        target_type: 'user',
        target_id: userId,
        target_name: user?.name || user?.email,
      });

      // The impersonateUser function handles redirect
    } catch (error) {
      console.error('Failed to impersonate user:', error);
      setImpersonateError(error instanceof Error ? error.message : 'Failed to impersonate user');
      setIsImpersonating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg p-8 max-w-2xl w-full">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div
          className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
          data-testid="user-details-modal"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">User Details</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Status Badge */}
            <div className="flex items-center justify-center">
              <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                user.is_active
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}>
                {user.is_active ? (
                  <span className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Active User
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <XCircle className="w-4 h-4" />
                    Inactive User
                  </span>
                )}
              </span>
            </div>

            {/* User Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Name
                </label>
                <p className="text-gray-900">{user.name}</p>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email
                </label>
                <p className="text-gray-900">{user.email}</p>
              </div>

              {user.phone_number && (
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Phone
                  </label>
                  <p className="text-gray-900">{user.phone_number}</p>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Roles
                </label>
                <p className="text-gray-900 capitalize">{user.roles?.join(', ') || 'No roles'}</p>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Joined
                </label>
                <p className="text-gray-900">{format(new Date(user.created_at), 'MMMM d, yyyy')}</p>
              </div>

              {user.last_login_at && (
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Last Login
                  </label>
                  <p className="text-gray-900">{format(new Date(user.last_login_at), 'MMMM d, yyyy HH:mm')}</p>
                </div>
              )}
            </div>

            {/* Ownership Contexts */}
            {(user.business_contexts?.length || user.branch_contexts?.length || user.staff_assignments?.length) ? (
              <div className="space-y-4 pt-4 border-t border-gray-200">
                <h3 className="text-sm font-semibold text-gray-700">Ownership & Assignments</h3>

                {/* Business Ownership */}
                {user.business_contexts && user.business_contexts.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      Business Owner
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {user.business_contexts.map((ctx) => (
                        <span
                          key={ctx.business_id}
                          className={`px-3 py-1 rounded-full text-sm ${
                            ctx.is_primary
                              ? 'bg-primary-100 text-primary-800 font-medium'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {ctx.business_name}
                          {ctx.is_primary && ' (Primary)'}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Branch Ownership */}
                {user.branch_contexts && user.branch_contexts.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                      <GitBranch className="w-4 h-4" />
                      Branch Owner
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {user.branch_contexts.map((ctx) => (
                        <span
                          key={ctx.branch_id}
                          className={`px-3 py-1 rounded-full text-sm ${
                            ctx.is_primary
                              ? 'bg-blue-100 text-blue-800 font-medium'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {ctx.branch_name}
                          {ctx.is_primary && ' (Primary)'}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Staff Assignments */}
                {user.staff_assignments && user.staff_assignments.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Staff Assignments
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {user.staff_assignments.map((assignment, idx) => (
                        <span
                          key={`${assignment.branch_id}-${idx}`}
                          className="px-3 py-1 rounded-full text-sm bg-amber-100 text-amber-800"
                        >
                          {assignment.branch_name} ({assignment.role_name})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Impersonation Error */}
          {impersonateError && (
            <div className="mx-6 mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {impersonateError}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-3 p-6 border-t border-gray-200 bg-gray-50">
            <button
              onClick={onClose}
              className="flex-1 min-w-[120px] px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-medium"
            >
              Close
            </button>

            {/* Impersonate Button - only for active users */}
            {user.is_active && (
              <button
                onClick={handleImpersonate}
                disabled={isImpersonating}
                className="flex-1 min-w-[120px] px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                title="Login as this user"
              >
                <UserCheck className="w-4 h-4" />
                {isImpersonating ? 'Impersonating...' : 'Impersonate'}
              </button>
            )}

            {user.is_active ? (
              <button
                onClick={() => setShowDeactivateModal(true)}
                disabled={deactivateMutation.isPending}
                className="flex-1 min-w-[120px] px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deactivateMutation.isPending ? 'Deactivating...' : 'Deactivate User'}
              </button>
            ) : (
              <button
                onClick={handleActivate}
                disabled={activateMutation.isPending}
                className="flex-1 min-w-[120px] px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {activateMutation.isPending ? 'Activating...' : 'Activate User'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Deactivate Modal */}
      {showDeactivateModal && (
        <DeactivateUserModal
          userName={user.name}
          onConfirm={handleDeactivate}
          onCancel={() => setShowDeactivateModal(false)}
          isLoading={deactivateMutation.isPending}
        />
      )}
    </>
  );
}

