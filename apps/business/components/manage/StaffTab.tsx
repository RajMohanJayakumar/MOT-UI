'use client';

import { useState, memo } from 'react';
import { useAuth } from '@mot/auth';
import {
  useStaff,
  useBusinessInvitations,
  useDeleteStaff,
  useTemporarilyDisableStaff,
  useEnableStaff,
  useRemoveStaff,
  useBranchOwners,
  useBranchOwnerInvitations,
  useRemoveBranchOwner,
  useUpdateStaff,
} from '../../hooks/useStaff';
import {
  ROLE_STATUS_ACTIVE,
  ROLE_STATUS_TEMPORARILY_DISABLED,
  ROLE_STATUS_SOFT_DELETED,
} from '@mot/types';
import {
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Mail,
  Phone,
  Shield,
  UserCheck,
  UserX,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Users,
  Crown,
  Save,
} from 'lucide-react';
import { cn, Spinner, Modal, Select, Button } from '@mot/ui';
import { StaffInviteModal, OwnerInviteModal } from './StaffInviteModal';
import { InvitationsList } from './InvitationsList';

/**
 * StaffTab Component
 *
 * Manages staff members and invitations:
 * - Staff list with role badges
 * - Staff invitation system (search user → configure → send)
 * - Permissions management
 * - Branch assignment
 * - Invitation status tracking
 *
 * Features:
 * - Search staff members
 * - Filter by role (all, staff, manager)
 * - View pending invitations
 * - Edit staff permissions
 * - Remove staff members
 * - Responsive design
 *
 * @param branchId - Optional. If provided, shows only staff for that branch.
 */
export function StaffTab({ branchId }: { branchId?: number } = {}) {
  const { businessId } = useAuth();
  const isBranchContext = !!branchId;

  const [view, setView] = useState<'staff' | 'invitations' | 'owners'>(isBranchContext ? 'owners' : 'staff');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'staff' | 'manager'>('all');
  const [showInactive, setShowInactive] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showOwnerInviteModal, setShowOwnerInviteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);

  // Fetch data
  const { data: staffMembers, isLoading: staffLoading } = useStaff(businessId!, {
    enabled: !!businessId && view === 'staff',
    includeInactive: showInactive,
  });

  // eslint-disable-next-line no-unused-vars
  const { data: invitations, isLoading: invitationsLoading } = useBusinessInvitations(
    businessId!,
    undefined,
    { enabled: !!businessId }
  );

  // Branch owners data (only when in branch context)
  const { data: branchOwners, isLoading: branchOwnersLoading } = useBranchOwners(branchId!, {
    enabled: !!branchId && view === 'owners',
  });

  // eslint-disable-next-line no-unused-vars
  const { data: branchOwnerInvitations, isLoading: branchOwnerInvitationsLoading } = useBranchOwnerInvitations(
    branchId!,
    'pending',
    { enabled: !!branchId && view === 'owners' }
  );

  // Mutations
  // eslint-disable-next-line no-unused-vars
  const deleteStaffMutation = useDeleteStaff();
  const temporarilyDisableStaffMutation = useTemporarilyDisableStaff();
  const enableStaffMutation = useEnableStaff();
  const removeStaffMutation = useRemoveStaff();
  const removeBranchOwnerMutation = useRemoveBranchOwner();
  const updateStaffMutation = useUpdateStaff();

  // Handle edit staff
  const handleEditStaff = (member: any) => {
    setEditingStaff(member);
    setShowEditModal(true);
  };

  // Filter staff by search query
  let filteredStaff = staffMembers?.filter((member) =>
    member.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.email?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  // Filter by role
  if (roleFilter !== 'all') {
    filteredStaff = filteredStaff.filter((member) => member.role === roleFilter);
  }

  // Filter by branch if branchId is provided (branch-level staff view)
  if (branchId) {
    filteredStaff = filteredStaff.filter((member) =>
      member.branch_ids?.includes(branchId)
    );
  }

  // Filter branch owners by search query
  const filteredBranchOwners = branchOwners?.filter((owner) =>
    owner.user?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    owner.user?.email?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  // Handle remove branch owner
  const handleRemoveBranchOwner = async (userId: number) => {
    if (!branchId) return;
    if (!confirm('Remove this co-owner from the branch? They will lose access to manage this branch.')) return;

    try {
      await removeBranchOwnerMutation.mutateAsync({ branchId, userId });
    } catch (error) {
      console.error('Failed to remove branch owner:', error);
    }
  };

  // Handle temporarily disable staff
  const handleTemporarilyDisableStaff = async (userId: number, roleId: number) => {
    if (!confirm('Temporarily disable this staff member? They can be re-enabled easily without a new invitation.')) return;

    try {
      await temporarilyDisableStaffMutation.mutateAsync({ userId, roleId, businessId: businessId! });
    } catch (error) {
      console.error('Failed to temporarily disable staff:', error);
    }
  };

  // Handle enable staff
  const handleEnableStaff = async (userId: number, roleId: number) => {
    try {
      await enableStaffMutation.mutateAsync({ userId, roleId, businessId: businessId! });
    } catch (error) {
      console.error('Failed to enable staff:', error);
    }
  };

  // Handle remove staff (permanent soft delete)
  const handleRemoveStaff = async (userId: number, roleId: number) => {
    if (!confirm('Permanently remove this staff member? They will need a new invitation to rejoin.')) return;

    try {
      await removeStaffMutation.mutateAsync({ userId, roleId, businessId: businessId! });
    } catch (error) {
      console.error('Failed to remove staff:', error);
    }
  };

  // Get invitation status badge
  // eslint-disable-next-line no-unused-vars
  const _getInvitationStatusBadge = (status: string) => {
    const badges = {
      pending: { color: 'bg-amber-100 text-amber-700', icon: Clock, label: 'Pending' },
      accepted: { color: 'bg-green-100 text-green-700', icon: CheckCircle, label: 'Accepted' },
      declined: { color: 'bg-red-100 text-red-700', icon: XCircle, label: 'Declined' },
      expired: { color: 'bg-gray-100 text-gray-700', icon: AlertCircle, label: 'Expired' },
      cancelled: { color: 'bg-gray-100 text-gray-700', icon: XCircle, label: 'Cancelled' },
    };
    return badges[status as keyof typeof badges] || badges.pending;
  };

  return (
    <div className="space-y-6">
      {/* View Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {/* Branch Owners tab (only in branch context) */}
        {isBranchContext && (
          <button
            onClick={() => setView('owners')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap',
              'min-h-touch',
              view === 'owners'
                ? 'bg-primary-100 text-primary-700 font-medium'
                : 'text-gray-600 hover:bg-gray-100'
            )}
          >
            <Crown className="w-4 h-4" />
            <span>Branch Owners</span>
            {branchOwners && branchOwners.length > 0 && (
              <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-medium rounded-full">
                {branchOwners.length}
              </span>
            )}
          </button>
        )}
        <button
          onClick={() => setView('staff')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap',
            'min-h-touch',
            view === 'staff'
              ? 'bg-primary-100 text-primary-700 font-medium'
              : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          <UserCheck className="w-4 h-4" />
          <span>Staff Members</span>
        </button>
        <button
          onClick={() => setView('invitations')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap',
            'min-h-touch',
            view === 'invitations'
              ? 'bg-primary-100 text-primary-700 font-medium'
              : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          <Mail className="w-4 h-4" />
          <span>Invitations</span>
          {invitations && invitations.filter(i => i.status === 'pending').length > 0 && (
            <span className="px-2 py-0.5 bg-primary-600 text-white text-xs font-medium rounded-full">
              {invitations.filter(i => i.status === 'pending').length}
            </span>
          )}
        </button>
      </div>

      {/* Branch Owners View (only in branch context) */}
      {view === 'owners' && isBranchContext && (
        <div className="space-y-4">
          {/* Header */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Branch Owners</h3>
              <p className="text-sm text-gray-500">Co-owners who can manage this branch</p>
            </div>
            {/* Search */}
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search owners..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Pending Invitations */}
          {branchOwnerInvitations && branchOwnerInvitations.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-amber-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-medium text-amber-900">Pending Owner Invitations</h4>
                  <p className="text-sm text-amber-700 mt-1">
                    {branchOwnerInvitations.length} invitation{branchOwnerInvitations.length > 1 ? 's' : ''} pending
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Loading */}
          {branchOwnersLoading && (
            <div className="flex justify-center py-8">
              <Spinner size="lg" />
            </div>
          )}

          {/* Owners List */}
          {!branchOwnersLoading && (
            <div className="space-y-2">
              {filteredBranchOwners.length === 0 ? (
                <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
                  <Crown className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm font-medium text-gray-900 mb-1">No branch owners found</p>
                  <p className="text-xs text-gray-500">
                    {searchQuery ? 'Try adjusting your search' : 'Invite co-owners to help manage this branch'}
                  </p>
                </div>
              ) : (
                filteredBranchOwners.map((owner) => (
                  <div
                    key={owner.id}
                    className="p-4 bg-gray-50 rounded-lg flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                        <Crown className="w-5 h-5 text-amber-600" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-medium text-gray-900 truncate">{owner.user?.name || 'Unknown'}</h4>
                        <p className="text-sm text-gray-500 truncate">{owner.user?.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveBranchOwner(owner.user_id)}
                      disabled={removeBranchOwnerMutation.isPending}
                      className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                      title="Remove co-owner"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Staff Members View */}
      {view === 'staff' && (
        <div className="space-y-4">
          {/* Header with Search and Actions */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            {/* Search */}
            <div className="relative flex-1 w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search staff..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Role Filter */}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="all">All Roles</option>
                <option value="staff">Staff</option>
                <option value="manager">Manager</option>
              </select>

              {/* Show Inactive Toggle */}
              <button
                onClick={() => setShowInactive(!showInactive)}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors min-h-touch',
                  showInactive
                    ? 'bg-primary-50 border-primary-300 text-primary-700'
                    : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
                )}
              >
                {showInactive ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                <span className="hidden sm:inline text-sm">
                  {showInactive ? 'Hide Inactive' : 'Show Inactive'}
                </span>
              </button>

              {/* Invite Co-Owner Button */}
              <button
                onClick={() => setShowOwnerInviteModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors min-h-touch"
              >
                <Crown className="w-5 h-5" />
                <span className="hidden sm:inline">Invite Co-Owner</span>
              </button>

              {/* Invite Staff Button */}
              <button
                onClick={() => setShowInviteModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors min-h-touch"
              >
                <Plus className="w-5 h-5" />
                <span className="hidden sm:inline">Invite Staff</span>
              </button>
            </div>
          </div>

          {/* Loading State */}
          {staffLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          )}

          {/* Empty State */}
          {!staffLoading && filteredStaff.length === 0 && (
            <div className="text-center py-12">
              <UserX className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No staff members found</h3>
              <p className="text-gray-600 mb-6">
                {searchQuery || roleFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Invite your first staff member to get started'}
              </p>
              {!searchQuery && roleFilter === 'all' && (
                <button
                  onClick={() => setShowInviteModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Invite Staff
                </button>
              )}
            </div>
          )}

          {/* Staff List */}
          {!staffLoading && filteredStaff.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStaff.map((member: any) => (
                <StaffCard
                  key={member.id}
                  member={member}
                  onEdit={() => handleEditStaff(member)}
                  onTemporarilyDisable={() => handleTemporarilyDisableStaff(member.user_id, member.role_id)}
                  onEnable={() => handleEnableStaff(member.user_id, member.role_id)}
                  onRemove={() => handleRemoveStaff(member.user_id, member.role_id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Invitations View */}
      {view === 'invitations' && businessId && (
        <InvitationsList businessId={businessId} />
      )}

      {/* Staff Edit Modal */}
      <StaffEditModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingStaff(null);
        }}
        staff={editingStaff}
        onSave={async (data) => {
          if (editingStaff?.role_id) {
            await updateStaffMutation.mutateAsync({
              staffId: editingStaff.role_id,
              data,
            });
            setShowEditModal(false);
            setEditingStaff(null);
          }
        }}
        isSaving={updateStaffMutation.isPending}
      />

      {/* Staff Invite Modal */}
      {businessId && (
        <StaffInviteModal
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          businessId={businessId}
        />
      )}

      {/* Owner Invite Modal */}
      {businessId && (
        <OwnerInviteModal
          isOpen={showOwnerInviteModal}
          onClose={() => setShowOwnerInviteModal(false)}
          businessId={businessId}
          inviteType="business_owner"
        />
      )}
    </div>
  );
}

// ============================================
// StaffCard Component
// ============================================

interface StaffCardProps {
  member: any;
  onEdit: () => void;
  onTemporarilyDisable: () => void;
  onEnable: () => void;
  onRemove: () => void;
}

const StaffCard = memo(function StaffCard({ member, onEdit, onTemporarilyDisable, onEnable, onRemove }: StaffCardProps) {
  const [showMenu, setShowMenu] = useState(false);

  // Determine status styling based on is_active value
  const isActive = member.is_active === ROLE_STATUS_ACTIVE;
  const isTemporarilyDisabled = member.is_active === ROLE_STATUS_TEMPORARILY_DISABLED;
  const isSoftDeleted = member.is_active === ROLE_STATUS_SOFT_DELETED;

  const borderColor = isActive
    ? "border-gray-200"
    : isTemporarilyDisabled
    ? "border-amber-200 bg-amber-50/30"
    : "border-red-200 bg-red-50/30";

  const avatarBg = isActive
    ? "bg-primary-100"
    : isTemporarilyDisabled
    ? "bg-amber-100"
    : "bg-gray-200";

  const avatarColor = isActive
    ? "text-primary-600"
    : isTemporarilyDisabled
    ? "text-amber-600"
    : "text-gray-500";

  const textColor = isActive
    ? "text-gray-900"
    : isTemporarilyDisabled
    ? "text-gray-700"
    : "text-gray-600";

  return (
    <div className={cn(
      "bg-white border rounded-lg p-4 hover:shadow-md transition-shadow",
      borderColor
    )}>
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center",
            avatarBg
          )}>
            <Users className={cn("w-5 h-5", avatarColor)} />
          </div>
          <div>
            <h4 className={cn("font-semibold", textColor)}>
              {member.name}
            </h4>
            <p className="text-sm text-gray-600">@{member.user_name}</p>
          </div>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors touch-manipulation"
          >
            <MoreVertical className="w-4 h-4 text-gray-600" />
          </button>
          {showMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
              {/* Edit - Available for all states */}
              <button
                onClick={() => {
                  onEdit();
                  setShowMenu(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
              >
                <Edit className="w-4 h-4" />
                Edit
              </button>

              {/* Active Staff - Show Temporarily Disable */}
              {isActive && (
                <button
                  onClick={() => {
                    onTemporarilyDisable();
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-amber-600 hover:bg-amber-50 flex items-center gap-2"
                >
                  <UserX className="w-4 h-4" />
                  Temporarily Disable
                </button>
              )}

              {/* Temporarily Disabled Staff - Show Enable */}
              {isTemporarilyDisabled && (
                <button
                  onClick={() => {
                    onEnable();
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-green-600 hover:bg-green-50 flex items-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  Enable
                </button>
              )}

              {/* Soft Deleted Staff - Show message */}
              {isSoftDeleted && (
                <div className="px-4 py-2 text-sm text-gray-500 italic">
                  Send new invitation to rejoin
                </div>
              )}

              {/* Remove Permanently - Available for Active and Temporarily Disabled */}
              {!isSoftDeleted && (
                <button
                  onClick={() => {
                    onRemove();
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 border-t border-gray-100"
                >
                  <Trash2 className="w-4 h-4" />
                  Remove Permanently
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Job Title, Role Badge and Status */}
      <div className="mt-3 flex items-center gap-2 flex-wrap">
        {/* Job Title (if set) */}
        {member.job_title && (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
            {member.job_title}
          </span>
        )}

        {/* Role Badge */}
        <span className={cn(
          'px-2 py-1 rounded-full text-xs font-medium',
          member.role === 'manager'
            ? 'bg-purple-100 text-purple-700'
            : 'bg-blue-100 text-blue-700'
        )}>
          <Shield className="w-3 h-3 inline mr-1" />
          {member.role}
        </span>

        {/* Status Badge */}
        {isTemporarilyDisabled && (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
            <UserX className="w-3 h-3 inline mr-1" />
            Temporarily Disabled
          </span>
        )}
        {isSoftDeleted && (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
            <Trash2 className="w-3 h-3 inline mr-1" />
            Removed
          </span>
        )}
      </div>

      {/* Contact Info */}
      <div className="mt-3 space-y-2 text-sm">
        <div className="flex items-center gap-2 text-gray-600">
          <Mail className="w-4 h-4" />
          <span className="truncate">{member.email}</span>
        </div>
        <div className="flex items-center gap-2 text-gray-600">
          <Phone className="w-4 h-4" />
          <span>{member.phone_number}</span>
        </div>
      </div>

      {/* Branches */}
      {member.branch_ids && member.branch_ids.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-gray-500 mb-1">Branches:</p>
          <div className="flex flex-wrap gap-1">
            {member.branch_ids.map((branchId: number) => (
              <span
                key={branchId}
                className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs"
              >
                #{branchId}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Quick Action Button for Temporarily Disabled Staff */}
      {isTemporarilyDisabled && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <button
            onClick={onEnable}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg transition-colors text-sm font-medium"
          >
            <UserCheck className="w-4 h-4" />
            Reactivate Staff
          </button>
        </div>
      )}
    </div>
  );
});



// ============================================
// Staff Edit Modal Component
// ============================================

interface StaffEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  staff: any;
  onSave: (_data: any) => Promise<void>;
  isSaving: boolean;
}

const StaffEditModal = memo(function StaffEditModal({ isOpen, onClose, staff, onSave, isSaving }: StaffEditModalProps) {
  const [formData, setFormData] = useState({
    role_type: staff?.role_type || 'staff',
    notes: staff?.notes || '',
  });

  // Update form data when staff changes
  useState(() => {
    if (staff) {
      setFormData({
        role_type: staff.role_type || 'staff',
        notes: staff.notes || '',
      });
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(formData);
  };

  if (!staff) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Staff Member">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Staff Info (Read-only) */}
        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-primary-700 font-medium">
              {staff.name?.charAt(0)?.toUpperCase() || '?'}
            </span>
          </div>
          <div>
            <p className="font-medium">{staff.name || 'Unknown'}</p>
            <p className="text-sm text-gray-500">{staff.email}</p>
          </div>
        </div>

        {/* Role Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
          <Select
            value={formData.role_type}
            onChange={(e) => setFormData({ ...formData, role_type: e.target.value })}
            options={[
              { value: 'staff', label: 'Staff' },
              { value: 'manager', label: 'Manager' },
              { value: 'supervisor', label: 'Supervisor' },
            ]}
          />
          <p className="text-xs text-gray-500 mt-1">
            Managers have additional permissions to manage orders and view reports.
          </p>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Add any notes about this staff member..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            rows={3}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? (
              <Spinner size="sm" />
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
});
