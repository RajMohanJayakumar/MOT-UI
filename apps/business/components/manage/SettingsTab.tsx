'use client';

import { useState, memo } from 'react';
import { useAuth } from '@mot/auth';
import { useBranch } from '../../hooks/useBusiness';
import { useBusinessOwners, useRemoveBusinessOwner, useBranchOwners, useRemoveBranchOwner, useBranchOwnerInvitations, useTransferBusinessOwnership, useTransferBranchOwnership } from '../../hooks/useStaff';
import { Settings, Users, Crown, Trash2, UserPlus, ArrowRightLeft, MapPin, Phone, Clock, Building2, Mail, AlertTriangle } from 'lucide-react';
import { OwnerInviteModal } from './StaffInviteModal';
import { Spinner } from '@mot/ui';

/**
 * SettingsTab Component
 *
 * Business or Branch settings and ownership management:
 * - Profile info (business or branch)
 * - Owner and co-owners list
 * - Add co-owner functionality
 * - Change owner functionality (owner only)
 *
 * @param branchId - Optional. If provided, shows branch settings. Otherwise shows business settings.
 */
export function SettingsTab({ branchId }: { branchId?: number } = {}) {
  const { businessId, user, activeRole } = useAuth();
  const [showAddCoOwnerModal, setShowAddCoOwnerModal] = useState(false);
  const [showChangeOwnerModal, setShowChangeOwnerModal] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);

  // Fetch branch details if branchId is provided
  const { data: branch, isLoading: branchLoading } = useBranch(businessId!, branchId!, {
    enabled: !!businessId && !!branchId,
  });

  // Fetch owners based on context (business or branch)
  const { data: businessOwners, isLoading: businessOwnersLoading } = useBusinessOwners(businessId!, {
    enabled: !!businessId && !branchId,
  });
  const { data: branchOwners, isLoading: branchOwnersLoading } = useBranchOwners(branchId!, {
    enabled: !!branchId,
  });
  const { data: pendingBranchInvitations } = useBranchOwnerInvitations(branchId!, 'pending', {
    enabled: !!branchId,
  });

  const owners = branchId ? branchOwners : businessOwners;
  const ownersLoading = branchId ? branchOwnersLoading : businessOwnersLoading;

  const removeBusinessOwnerMutation = useRemoveBusinessOwner();
  const removeBranchOwnerMutation = useRemoveBranchOwner();
  const transferBusinessOwnershipMutation = useTransferBusinessOwnership();
  const transferBranchOwnershipMutation = useTransferBranchOwnership();

  const [transferringToUserId, setTransferringToUserId] = useState<number | null>(null);

  // Find primary owner and co-owners
  const primaryOwner = owners?.find(o => o.is_primary);
  const coOwners = owners?.filter(o => !o.is_primary) || [];

  // Check if current user is the primary owner
  const isPrimaryOwner = primaryOwner?.user_id === user?.id;

  const handleTransferOwnership = async (newOwnerId: number) => {
    const confirmMessage = branchId
      ? 'Are you sure you want to transfer branch ownership? You will become a co-owner.'
      : 'Are you sure you want to transfer business ownership? You will become a co-owner.';

    if (!confirm(confirmMessage)) return;

    setTransferringToUserId(newOwnerId);
    try {
      if (branchId) {
        await transferBranchOwnershipMutation.mutateAsync({ branchId, newOwnerId });
      } else if (businessId) {
        await transferBusinessOwnershipMutation.mutateAsync({ businessId, newOwnerId });
      }
      setShowChangeOwnerModal(false);
    } catch (error) {
      console.error('Failed to transfer ownership:', error);
      alert('Failed to transfer ownership');
    } finally {
      setTransferringToUserId(null);
    }
  };

  const handleRemoveCoOwner = async (userId: number) => {
    if (!confirm('Are you sure you want to remove this co-owner?')) return;

    setRemovingUserId(userId);
    try {
      if (branchId) {
        await removeBranchOwnerMutation.mutateAsync({ branchId, userId });
      } else if (businessId) {
        await removeBusinessOwnerMutation.mutateAsync({ businessId, userId });
      }
    } catch (error) {
      console.error('Failed to remove co-owner:', error);
      alert('Failed to remove co-owner');
    } finally {
      setRemovingUserId(null);
    }
  };

  if (!businessId) {
    return (
      <div className="text-center py-8 text-text-muted">
        No business selected
      </div>
    );
  }

  // Branch context
  if (branchId) {
    if (branchLoading) {
      return (
        <div className="flex justify-center py-8">
          <Spinner size="lg" />
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Branch Settings</h2>
            <p className="text-sm text-text-muted">Manage branch profile and ownership</p>
          </div>
        </div>

        {/* Branch Profile Section */}
        <div className="rounded-xl border border-border bg-muted/30 p-6 space-y-4">
          <h3 className="font-medium flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            Branch Profile
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-2">
              <Building2 className="w-4 h-4 text-text-muted mt-0.5" />
              <div>
                <span className="text-text-muted">Branch Name:</span>
                <span className="ml-2 font-medium">{branch?.branch_name || 'N/A'}</span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-text-muted mt-0.5" />
              <div>
                <span className="text-text-muted">Address:</span>
                <span className="ml-2 font-medium">
                  {branch?.address_line1 ? `${branch.address_line1}, ${branch.city || ''} ${branch.state || ''} ${branch.zip_code || ''}`.trim() : 'N/A'}
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Phone className="w-4 h-4 text-text-muted mt-0.5" />
              <div>
                <span className="text-text-muted">Phone:</span>
                <span className="ml-2 font-medium">{branch?.phone_number || 'N/A'}</span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Mail className="w-4 h-4 text-text-muted mt-0.5" />
              <div>
                <span className="text-text-muted">Email:</span>
                <span className="ml-2 font-medium">{branch?.email || 'N/A'}</span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Settings className="w-4 h-4 text-text-muted mt-0.5" />
              <div>
                <span className="text-text-muted">Type:</span>
                <span className="ml-2 font-medium capitalize">{branch?.branch_type || 'owned'}</span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-text-muted mt-0.5" />
              <div>
                <span className="text-text-muted">Status:</span>
                <span className={`ml-2 font-medium ${branch?.is_active ? 'text-green-600' : 'text-red-600'}`}>
                  {branch?.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Branch Ownership Section */}
        <BranchOwnershipSection
          branchId={branchId}
          businessId={businessId}
          owners={owners}
          ownersLoading={ownersLoading}
          primaryOwner={primaryOwner}
          coOwners={coOwners}
          isPrimaryOwner={isPrimaryOwner}
          pendingInvitations={pendingBranchInvitations}
          removingUserId={removingUserId}
          onRemoveCoOwner={handleRemoveCoOwner}
          onTransferOwnership={handleTransferOwnership}
          transferringToUserId={transferringToUserId}
          showAddCoOwnerModal={showAddCoOwnerModal}
          setShowAddCoOwnerModal={setShowAddCoOwnerModal}
          showChangeOwnerModal={showChangeOwnerModal}
          setShowChangeOwnerModal={setShowChangeOwnerModal}
        />
      </div>
    );
  }

  // Business context
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Business Settings</h2>
          <p className="text-sm text-text-muted">Manage your business profile and ownership</p>
        </div>
      </div>

      {/* Business Profile Section */}
      <div className="rounded-xl border border-border bg-muted/30 p-6 space-y-4">
        <h3 className="font-medium flex items-center gap-2">
          <Settings className="w-4 h-4 text-primary" />
          Business Profile
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-text-muted">Business Name:</span>
            <span className="ml-2 font-medium">{activeRole?.business_name || 'N/A'}</span>
          </div>
          <div>
            <span className="text-text-muted">Your Role:</span>
            <span className="ml-2 font-medium capitalize">
              {isPrimaryOwner ? 'Owner' : 'Co-Owner'}
            </span>
          </div>
        </div>
      </div>

      {/* Ownership Section */}
      <div className="rounded-xl border border-border bg-muted/30 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-medium flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            Ownership
          </h3>
          <div className="flex gap-2">
            <button
              onClick={() => setShowAddCoOwnerModal(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-primary text-white rounded-lg hover:bg-primary-600 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              Add Co-Owner
            </button>
            {isPrimaryOwner && (
              <button
                onClick={() => setShowChangeOwnerModal(true)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-muted transition-colors"
              >
                <ArrowRightLeft className="w-4 h-4" />
                Transfer Ownership
              </button>
            )}
          </div>
        </div>

        {/* Loading */}
        {ownersLoading && (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        )}

        {/* Primary Owner */}
        {primaryOwner && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wide">Owner</p>
            <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-100 dark:bg-amber-800 rounded-full flex items-center justify-center">
                  <Crown className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="font-medium">{primaryOwner.user?.name || 'Unknown'}</p>
                  <p className="text-xs text-text-muted">{primaryOwner.user?.email}</p>
                </div>
              </div>
              <span className="px-2 py-1 text-xs bg-amber-100 dark:bg-amber-800 text-amber-700 dark:text-amber-300 rounded-full">
                Primary Owner
              </span>
            </div>
          </div>
        )}

        {/* Co-Owners */}
        {coOwners.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wide">Co-Owners</p>
            <div className="space-y-2">
              {coOwners.map((owner) => (
                <div
                  key={owner.id}
                  className="flex items-center justify-between p-3 bg-surface rounded-lg border border-border"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <Crown className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{owner.user?.name || 'Unknown'}</p>
                      <p className="text-xs text-text-muted">{owner.user?.email}</p>
                    </div>
                  </div>
                  {isPrimaryOwner && (
                    <button
                      onClick={() => handleRemoveCoOwner(owner.user_id)}
                      disabled={removingUserId === owner.user_id}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
                      title="Remove co-owner"
                    >
                      {removingUserId === owner.user_id ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty state for co-owners */}
        {!ownersLoading && coOwners.length === 0 && (
          <p className="text-sm text-text-muted py-2">
            No co-owners yet. Add co-owners to share management responsibilities.
          </p>
        )}
      </div>

      {/* Add Co-Owner Modal */}
      <OwnerInviteModal
        isOpen={showAddCoOwnerModal}
        onClose={() => setShowAddCoOwnerModal(false)}
        businessId={businessId}
        inviteType="business_owner"
      />

      {/* Transfer Ownership Modal - TODO: Implement proper transfer flow */}
      {showChangeOwnerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-surface rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">Transfer Ownership</h3>
            <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg mb-4">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">
                Transfer primary ownership to a co-owner. You will become a co-owner after the transfer. This action cannot be undone.
              </p>
            </div>
            {coOwners.length === 0 ? (
              <p className="text-sm text-amber-600 mb-4">
                You need to add a co-owner first before transferring ownership.
              </p>
            ) : (
              <div className="space-y-2 mb-4">
                <p className="text-sm text-text-muted mb-2">Select the new owner:</p>
                {coOwners.map((owner) => (
                  <button
                    key={owner.id}
                    disabled={transferringToUserId !== null}
                    className="w-full flex items-center gap-3 p-3 border border-border rounded-lg hover:bg-muted hover:border-primary transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={() => handleTransferOwnership(owner.user_id)}
                  >
                    {transferringToUserId === owner.user_id ? (
                      <Spinner size="sm" />
                    ) : (
                      <Crown className="w-5 h-5 text-primary" />
                    )}
                    <div className="flex-1">
                      <p className="font-medium">{owner.user?.name}</p>
                      <p className="text-xs text-text-muted">{owner.user?.email}</p>
                    </div>
                    <ArrowRightLeft className="w-4 h-4 text-text-muted" />
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => setShowChangeOwnerModal(false)}
              disabled={transferringToUserId !== null}
              className="w-full px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// Branch Ownership Section Component
// ============================================

interface BranchOwnershipSectionProps {
  branchId: number;
  businessId: number;
  owners: any[] | undefined;
  ownersLoading: boolean;
  primaryOwner: any;
  coOwners: any[];
  isPrimaryOwner: boolean;
  pendingInvitations: any[] | undefined;
  removingUserId: number | null;
  onRemoveCoOwner: (_userId: number) => void;
  onTransferOwnership: (_newOwnerId: number) => void;
  transferringToUserId: number | null;
  showAddCoOwnerModal: boolean;
  setShowAddCoOwnerModal: (_show: boolean) => void;
  showChangeOwnerModal: boolean;
  setShowChangeOwnerModal: (_show: boolean) => void;
}

const BranchOwnershipSection = memo(function BranchOwnershipSection({
  branchId,
  businessId,
  owners,
  ownersLoading,
  primaryOwner,
  coOwners,
  isPrimaryOwner,
  pendingInvitations,
  removingUserId,
  onRemoveCoOwner,
  onTransferOwnership,
  transferringToUserId,
  showAddCoOwnerModal,
  setShowAddCoOwnerModal,
  showChangeOwnerModal,
  setShowChangeOwnerModal,
}: BranchOwnershipSectionProps) {
  return (
    <>
      <div className="rounded-xl border border-border bg-muted/30 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-medium flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            Branch Ownership
          </h3>
          <div className="flex gap-2">
            <button
              onClick={() => setShowAddCoOwnerModal(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-primary text-white rounded-lg hover:bg-primary-600 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              Add Co-Owner
            </button>
            {isPrimaryOwner && coOwners.length > 0 && (
              <button
                onClick={() => setShowChangeOwnerModal(true)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-muted transition-colors"
              >
                <ArrowRightLeft className="w-4 h-4" />
                Transfer
              </button>
            )}
          </div>
        </div>

        {/* Loading */}
        {ownersLoading && (
          <div className="flex justify-center py-4">
            <Spinner size="md" />
          </div>
        )}

        {/* Primary Owner */}
        {primaryOwner && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wide">Owner</p>
            <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-100 dark:bg-amber-800 rounded-full flex items-center justify-center">
                  <Crown className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="font-medium">{primaryOwner.user?.name || 'Unknown'}</p>
                  <p className="text-xs text-text-muted">{primaryOwner.user?.email}</p>
                </div>
              </div>
              <span className="px-2 py-1 text-xs bg-amber-100 dark:bg-amber-800 text-amber-700 dark:text-amber-300 rounded-full">
                Primary Owner
              </span>
            </div>
          </div>
        )}

        {/* Co-Owners */}
        {coOwners.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wide">Co-Owners</p>
            <div className="space-y-2">
              {coOwners.map((owner) => (
                <div
                  key={owner.id}
                  className="flex items-center justify-between p-3 bg-surface rounded-lg border border-border"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <Crown className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{owner.user?.name || 'Unknown'}</p>
                      <p className="text-xs text-text-muted">{owner.user?.email}</p>
                    </div>
                  </div>
                  {isPrimaryOwner && (
                    <button
                      onClick={() => onRemoveCoOwner(owner.user_id)}
                      disabled={removingUserId === owner.user_id}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
                      title="Remove co-owner"
                    >
                      {removingUserId === owner.user_id ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pending Invitations */}
        {pendingInvitations && pendingInvitations.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wide">Pending Invitations</p>
            <div className="space-y-2">
              {pendingInvitations.map((invitation) => (
                <div
                  key={invitation.id}
                  className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-800 rounded-full flex items-center justify-center">
                      <Mail className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                    </div>
                    <div>
                      <p className="font-medium">{invitation.invitee?.name || invitation.invitee_email || 'Unknown'}</p>
                      <p className="text-xs text-text-muted">{invitation.invitee_email}</p>
                    </div>
                  </div>
                  <span className="px-2 py-1 text-xs bg-yellow-100 dark:bg-yellow-800 text-yellow-700 dark:text-yellow-300 rounded-full">
                    Pending
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty state for owners */}
        {!ownersLoading && (!owners || owners.length === 0) && (
          <div className="text-center py-4 text-text-muted">
            <Crown className="w-10 h-10 mx-auto mb-3 text-text-muted/30" />
            <p className="text-sm font-medium mb-1">No owners found</p>
            <p className="text-xs">This branch has no registered owners</p>
          </div>
        )}

        {/* Empty state for co-owners */}
        {!ownersLoading && owners && owners.length > 0 && coOwners.length === 0 && (
          <p className="text-sm text-text-muted py-2">
            No co-owners yet. Add co-owners to share management responsibilities.
          </p>
        )}
      </div>

      {/* Add Co-Owner Modal */}
      <OwnerInviteModal
        isOpen={showAddCoOwnerModal}
        onClose={() => setShowAddCoOwnerModal(false)}
        businessId={businessId}
        branchId={branchId}
        inviteType="branch_owner"
      />

      {/* Transfer Ownership Modal */}
      {showChangeOwnerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-surface rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">Transfer Branch Ownership</h3>
            <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg mb-4">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">
                Transfer primary ownership to a co-owner. You will become a co-owner after the transfer. This action cannot be undone.
              </p>
            </div>
            {coOwners.length === 0 ? (
              <p className="text-sm text-amber-600 mb-4">
                You need to add a co-owner first before transferring ownership.
              </p>
            ) : (
              <div className="space-y-2 mb-4">
                <p className="text-sm text-text-muted mb-2">Select the new owner:</p>
                {coOwners.map((owner) => (
                  <button
                    key={owner.id}
                    disabled={transferringToUserId !== null}
                    className="w-full flex items-center gap-3 p-3 border border-border rounded-lg hover:bg-muted hover:border-primary transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={() => onTransferOwnership(owner.user_id)}
                  >
                    {transferringToUserId === owner.user_id ? (
                      <Spinner size="sm" />
                    ) : (
                      <Crown className="w-5 h-5 text-primary" />
                    )}
                    <div className="flex-1">
                      <p className="font-medium">{owner.user?.name}</p>
                      <p className="text-xs text-text-muted">{owner.user?.email}</p>
                    </div>
                    <ArrowRightLeft className="w-4 h-4 text-text-muted" />
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => setShowChangeOwnerModal(false)}
              disabled={transferringToUserId !== null}
              className="w-full px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
});
