'use client';

import { useState, memo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@mot/auth';
import {
  useBusinessBranches,
  useCreateBranch,
  useUpdateBranch,
  useDeleteBranch,
  useCommunities,
  useMyJoinRequests,
  useCreateJoinRequest,
  useBranchActiveItems,
  useBranchActiveServices,
  useActivateBranchItem,
  useDeactivateBranchItem,
  useActivateBranchService,
  useDeactivateBranchService,
  useUpdateBranchItemActivation,
  useUpdateBranchServiceActivation,
  type BranchItemActivation,
  type BranchServiceActivation,
} from '../../hooks/useBusiness';
import { useBranchStaff, useBranchOwners, useBranchOwnerInvitations, useRemoveBranchOwner, useTransferBranchOwnership } from '../../hooks/useStaff';
import { useServices } from '../../hooks/useServices';
import { useOrderItems } from '../../hooks/useOrderItems';
import type { Community, JoinRequest } from '@mot/api-client';
import {
  Plus,
  Search,
  MoreVertical,
  Edit,
  Edit2,
  Trash2,
  MapPin,
  Phone,
  Clock,
  CheckCircle,
  XCircle,
  Building2,
  Users,
  Send,
  Crown,
  ArrowLeft,
  ArrowRightLeft,
  Package,
  Settings,
  Briefcase,
  ShoppingBag,
  ToggleLeft,
  ToggleRight,
  Mail,
  UserPlus,
  Check,
  X,
  AlertTriangle,
} from 'lucide-react';
import { cn, Spinner } from '@mot/ui';
import { CreateBranchModal } from './CreateBranchModal';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';
import { OwnerInviteModal, StaffInviteModal } from './StaffInviteModal';

// Branch data type used across the component
type BranchData = {
  id: number;
  branch_name: string;
  is_main_branch?: boolean;
  address_line1?: string;
  city?: string;
  state?: string;
  country?: string;
  postal_code?: string;
  phone_number?: string;
  email?: string;
  is_active?: boolean;
  community_id?: number;
  community_name?: string;
  branch_type?: string;
  opening_time?: string;
  closing_time?: string;
};

/**
 * BranchesTab Component
 * 
 * Manages business branches/locations:
 * - Branch list with status indicators
 * - Create, edit, delete branches
 * - Branch activation/deactivation
 * - Service/order item activation per branch
 * 
 * Features:
 * - Search branches
 * - View branch details (address, phone, hours)
 * - Manage branch status
 * - Responsive design
 */
export function BranchesTab() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { businessId } = useAuth();

  // Check if we're viewing a specific branch
  const selectedBranchId = searchParams?.get('branch');

  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showJoinCommunityModal, setShowJoinCommunityModal] = useState(false);
  const [showOwnerInviteModal, setShowOwnerInviteModal] = useState(false);
  const [, setEditingBranch] = useState<BranchData | null>(null);
  const [deletingBranch, setDeletingBranch] = useState<BranchData | null>(null);
  const [joiningBranch, setJoiningBranch] = useState<BranchData | null>(null);
  const [invitingOwnerBranch, setInvitingOwnerBranch] = useState<BranchData | null>(null);

  // Handle manage branch - navigate to branch management view
  const handleManageBranch = (branchId: number) => {
    router.push(`/manage?tab=branches&branch=${branchId}`);
  };

  // Handle back to branches list
  const handleBackToBranches = () => {
    router.push('/manage?tab=branches');
  };

  // Fetch branches
  const { data: branchesData, isLoading } = useBusinessBranches(businessId!, {
    enabled: !!businessId,
  });

  // Extract branches array from API response (handles { data: Branch[] } structure)
  const branches: BranchData[] = Array.isArray(branchesData)
    ? branchesData
    : (branchesData as unknown as { data?: BranchData[] })?.data || [];

  // Get selected branch data
  const selectedBranch = selectedBranchId
    ? branches.find((b) => b.id === parseInt(selectedBranchId))
    : null;

  // Fetch join requests for this business
  const { data: joinRequests } = useMyJoinRequests(businessId!, {
    enabled: !!businessId,
  });

  // Mutations
  const createBranchMutation = useCreateBranch();
  const updateBranchMutation = useUpdateBranch();
  const deleteBranchMutation = useDeleteBranch();
  const createJoinRequestMutation = useCreateJoinRequest();

  // Filter branches
  const filteredBranches = branches?.filter((branch) =>
    branch.branch_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    branch.address_line1?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    branch.city?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  // Get join request status for a branch
  const getBranchJoinRequest = (branchId: number): JoinRequest | undefined => {
    return joinRequests?.find((r) => r.branch_id === branchId);
  };

  // Handle create branch
  const handleCreateBranch = async (data: any) => {
    if (!businessId) return;

    const result = await createBranchMutation.mutateAsync({
      ...data,
      business_id: businessId,
    });
    setShowCreateModal(false);

    // Return the result for the modal to use (e.g., open in new tab)
    return {
      branch_id: result.id,
      business_id: result.business_id,
      branch_name: result.branch_name,
    };
  };

  // Handle join community request
  const handleJoinCommunity = async (communityId: number, message?: string) => {
    if (!businessId || !joiningBranch) return;

    await createJoinRequestMutation.mutateAsync({
      communityId,
      data: {
        branch_id: joiningBranch.id,
        business_id: businessId,
        message,
      },
    });
    setShowJoinCommunityModal(false);
    setJoiningBranch(null);
  };

  // Handle delete branch
  const handleDeleteBranch = async () => {
    if (!businessId || !deletingBranch) return;

    await deleteBranchMutation.mutateAsync({ businessId, branchId: deletingBranch.id });
    setShowDeleteModal(false);
    setDeletingBranch(null);
  };

  // Handle toggle branch status
  const handleToggleStatus = async (branchId: number, currentStatus: boolean) => {
    if (!businessId) return;

    try {
      await updateBranchMutation.mutateAsync({
        businessId,
        branchId,
        data: { is_active: !currentStatus },
      });
    } catch (error) {
      console.error('Failed to toggle branch status:', error);
    }
  };

  // If a specific branch is selected, show the branch management view
  if (selectedBranchId && selectedBranch) {
    return (
      <BranchManagementView
        branch={selectedBranch}
        businessId={businessId!}
        onBack={handleBackToBranches}
      />
    );
  }

  // Show loading state while fetching branch data
  if (selectedBranchId && isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  // If branch ID is provided but branch not found
  if (selectedBranchId && !selectedBranch && !isLoading) {
    return (
      <div className="text-center py-12">
        <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Branch not found</h3>
        <p className="text-gray-600 mb-6">The branch you&apos;re looking for doesn&apos;t exist or has been deleted.</p>
        <button
          onClick={handleBackToBranches}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          Back to Branches
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Search and Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search branches..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        {/* Create Button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors min-h-touch"
        >
          <Plus className="w-5 h-5" />
          <span className="hidden sm:inline">Add Branch</span>
        </button>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredBranches.length === 0 && (
        <div className="text-center py-12">
          <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No branches found</h3>
          <p className="text-gray-600 mb-6">
            {searchQuery
              ? 'Try adjusting your search'
              : 'Add your first branch location to get started'}
          </p>
          {!searchQuery && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Branch
            </button>
          )}
        </div>
      )}

      {/* Branches Grid */}
      {!isLoading && filteredBranches.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBranches.map((branch) => (
            <BranchCard
              key={branch.id}
              branch={branch}
              joinRequest={getBranchJoinRequest(branch.id)}
              onManage={() => handleManageBranch(branch.id)}
              onEdit={() => setEditingBranch(branch)}
              onDelete={() => {
                setDeletingBranch(branch);
                setShowDeleteModal(true);
              }}
              onToggleStatus={() => handleToggleStatus(branch.id, branch.is_active ?? true)}
              onJoinCommunity={() => {
                setJoiningBranch(branch);
                setShowJoinCommunityModal(true);
              }}
              onInviteOwner={() => {
                setInvitingOwnerBranch(branch);
                setShowOwnerInviteModal(true);
              }}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreateBranchModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateBranch}
          businessId={businessId ?? undefined}
        />
      )}

      {showDeleteModal && deletingBranch && (
        <DeleteConfirmationModal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false);
            setDeletingBranch(null);
          }}
          onConfirm={handleDeleteBranch}
          title="Delete Branch"
          message={`Are you sure you want to delete "${deletingBranch.branch_name}"? This action cannot be undone.`}
          itemName={deletingBranch.branch_name}
        />
      )}

      {showJoinCommunityModal && joiningBranch && (
        <JoinCommunityModal
          branchName={joiningBranch.branch_name}
          onClose={() => {
            setShowJoinCommunityModal(false);
            setJoiningBranch(null);
          }}
          onSubmit={handleJoinCommunity}
          isLoading={createJoinRequestMutation.isPending}
        />
      )}

      {showOwnerInviteModal && invitingOwnerBranch && businessId && (
        <OwnerInviteModal
          isOpen={showOwnerInviteModal}
          onClose={() => {
            setShowOwnerInviteModal(false);
            setInvitingOwnerBranch(null);
          }}
          businessId={businessId}
          inviteType="branch_owner"
          branchId={invitingOwnerBranch.id}
          branchName={invitingOwnerBranch.branch_name}
        />
      )}
    </div>
  );
}

// ============================================
// Branch Card Component
// ============================================

interface BranchCardProps {
  branch: BranchData;
  joinRequest?: JoinRequest;
  onManage: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  onJoinCommunity: () => void;
  onInviteOwner: () => void;
}

const BranchCard = memo(function BranchCard({ branch, joinRequest, onManage, onEdit, onDelete, onToggleStatus, onJoinCommunity, onInviteOwner }: BranchCardProps) {
  const [showMenu, setShowMenu] = useState(false);

  // Format address from backend fields
  const address = [branch.address_line1, branch.city, branch.state]
    .filter(Boolean)
    .join(', ');

  // Format business hours if available
  const businessHours = branch.opening_time && branch.closing_time
    ? `${branch.opening_time} - ${branch.closing_time}`
    : null;

  // Check if branch is already in a community
  const isInCommunity = !!branch.community_id;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="w-5 h-5 text-primary-600" />
            <h4 className="font-semibold text-gray-900 truncate">{branch.branch_name}</h4>
          </div>

          <div className="space-y-2 text-sm text-gray-600">
            {address && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="line-clamp-2">{address}</span>
              </div>
            )}
            {branch.phone_number && (
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                <span>{branch.phone_number}</span>
              </div>
            )}
            {businessHours && (
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{businessHours}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span
              className={cn(
                'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium',
                branch.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
              )}
            >
              {branch.is_active ? (
                <>
                  <CheckCircle className="w-3 h-3" />
                  Active
                </>
              ) : (
                <>
                  <XCircle className="w-3 h-3" />
                  Inactive
                </>
              )}
            </span>
            {/* Community status badge */}
            {isInCommunity && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                <Users className="w-3 h-3" />
                In Community
              </span>
            )}
            {joinRequest && joinRequest.status === 'pending' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                <Clock className="w-3 h-3" />
                Request Pending
              </span>
            )}
            {joinRequest && joinRequest.status === 'rejected' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                <XCircle className="w-3 h-3" />
                Request Rejected
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
                {/* Manage Branch - Primary action */}
                <button
                  onClick={() => {
                    onManage();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-primary-600 hover:bg-primary-50 font-medium"
                >
                  <Building2 className="w-4 h-4" />
                  Manage Branch
                </button>
                <div className="border-t border-gray-100 my-1" />
                <button
                  onClick={() => {
                    onEdit();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <Edit className="w-4 h-4" />
                  Edit Details
                </button>
                <button
                  onClick={() => {
                    onToggleStatus();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  {branch.is_active ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                  {branch.is_active ? 'Deactivate' : 'Activate'}
                </button>
                {/* Invite Branch Owner */}
                <button
                  onClick={() => {
                    onInviteOwner();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-amber-600 hover:bg-amber-50"
                >
                  <Crown className="w-4 h-4" />
                  Invite Branch Owner
                </button>
                {/* Join Community option - only show if not already in a community and no pending request */}
                {!isInCommunity && (!joinRequest || joinRequest.status === 'rejected') && (
                  <button
                    onClick={() => {
                      onJoinCommunity();
                      setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-purple-600 hover:bg-purple-50"
                  >
                    <Users className="w-4 h-4" />
                    Join Community
                  </button>
                )}
                <button
                  onClick={() => {
                    onDelete();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
});

// ============================================
// Join Community Modal Component
// ============================================

interface JoinCommunityModalProps {
  branchName: string;
  onClose: () => void;
  onSubmit: (_communityId: number, _message?: string) => Promise<void>;
  isLoading: boolean;
}

const JoinCommunityModal = memo(function JoinCommunityModal({ branchName, onClose, onSubmit, isLoading }: JoinCommunityModalProps) {
  const { data: communities, isLoading: communitiesLoading } = useCommunities();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCommunity, setSelectedCommunity] = useState<Community | null>(null);
  const [message, setMessage] = useState('');

  const filteredCommunities = communities?.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.address?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const handleSubmit = async () => {
    if (!selectedCommunity) return;
    await onSubmit(selectedCommunity.id, message || undefined);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold">Join Community</h2>
            <p className="text-sm text-gray-500 mt-1">
              Request to add <strong>{branchName}</strong> to a community
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search communities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          {/* Communities List */}
          {communitiesLoading ? (
            <div className="flex justify-center py-8">
              <Spinner size="lg" />
            </div>
          ) : filteredCommunities.length > 0 ? (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {filteredCommunities.map((community) => (
                <button
                  key={community.id}
                  onClick={() => setSelectedCommunity(community)}
                  className={cn(
                    'w-full text-left p-3 rounded-lg border transition-colors',
                    selectedCommunity?.id === community.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <div className="font-medium">{community.name}</div>
                  {community.address && (
                    <div className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {community.address}
                    </div>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              {searchQuery ? 'No communities found' : 'No communities available'}
            </div>
          )}

          {/* Message */}
          {selectedCommunity && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Message (optional)
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Add a message to the community owner..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                rows={3}
              />
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 p-6 border-t">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!selectedCommunity || isLoading}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            {isLoading ? 'Sending...' : 'Send Request'}
          </button>
        </div>
      </div>
    </div>
  );
});

// ============================================
// Branch Management View Component
// ============================================

interface BranchManagementViewProps {
  branch: BranchData;
  businessId: number;
  onBack: () => void;
}

type BranchManageTab = 'details' | 'items' | 'staff' | 'owners';

const BranchManagementView = memo(function BranchManagementView({ branch, businessId, onBack }: BranchManagementViewProps) {
  const [activeTab, setActiveTab] = useState<BranchManageTab>('details');

  const tabs: { id: BranchManageTab; label: string; icon: React.ElementType }[] = [
    { id: 'details', label: 'Details', icon: Settings },
    { id: 'items', label: 'Items', icon: Package },
    { id: 'staff', label: 'Staff', icon: Users },
    { id: 'owners', label: 'Owners', icon: Crown },
  ];

  return (
    <div className="space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-xl font-semibold text-gray-900">{branch.branch_name}</h2>
          <p className="text-sm text-gray-500">
            {[branch.address_line1, branch.city, branch.state].filter(Boolean).join(', ')}
          </p>
        </div>
        <span
          className={cn(
            'ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium',
            branch.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
          )}
        >
          {branch.is_active ? (
            <>
              <CheckCircle className="w-3 h-3" />
              Active
            </>
          ) : (
            <>
              <XCircle className="w-3 h-3" />
              Inactive
            </>
          )}
        </span>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <div className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-3 border-b-2 transition-colors text-sm font-medium',
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="min-h-[300px]">
        {activeTab === 'details' && (
          <BranchDetailsTab branch={branch} businessId={businessId} />
        )}
        {activeTab === 'items' && (
          <BranchItemsTab branch={branch} businessId={businessId} />
        )}
        {activeTab === 'staff' && (
          <BranchStaffTab branch={branch} businessId={businessId} />
        )}
        {activeTab === 'owners' && (
          <BranchOwnersTab branch={branch} businessId={businessId} />
        )}
      </div>
    </div>
  );
});

// ============================================
// Branch Details Tab
// ============================================

const BranchDetailsTab = memo(function BranchDetailsTab({ branch, businessId: _businessId }: { branch: BranchData; businessId: number }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Info */}
        <div className="bg-gray-50 rounded-lg p-4 space-y-3">
          <h3 className="font-medium text-gray-900">Basic Information</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Branch Name</span>
              <span className="font-medium">{branch.branch_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Status</span>
              <span className={branch.is_active ? 'text-green-600' : 'text-gray-500'}>
                {branch.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="bg-gray-50 rounded-lg p-4 space-y-3">
          <h3 className="font-medium text-gray-900">Contact Information</h3>
          <div className="space-y-2 text-sm">
            {branch.phone_number && (
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-gray-400" />
                <span>{branch.phone_number}</span>
              </div>
            )}
            {branch.address_line1 && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                <span>
                  {[branch.address_line1, branch.city, branch.state, branch.postal_code]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Business Hours */}
        <div className="bg-gray-50 rounded-lg p-4 space-y-3">
          <h3 className="font-medium text-gray-900">Business Hours</h3>
          <div className="space-y-2 text-sm">
            {branch.opening_time && branch.closing_time ? (
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>{branch.opening_time} - {branch.closing_time}</span>
              </div>
            ) : (
              <p className="text-gray-500">No hours set</p>
            )}
          </div>
        </div>

        {/* Community Info */}
        <div className="bg-gray-50 rounded-lg p-4 space-y-3">
          <h3 className="font-medium text-gray-900">Community</h3>
          <div className="space-y-2 text-sm">
            {branch.community_id ? (
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-500" />
                <span className="text-purple-600">Member of a community</span>
              </div>
            ) : (
              <p className="text-gray-500">Not part of any community</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

// ============================================
// Branch Items Tab (Services & Order Items)
// ============================================

const BranchItemsTab = memo(function BranchItemsTab({ branch, businessId }: { branch: BranchData; businessId: number }) {
  const [activeSubTab, setActiveSubTab] = useState<'services' | 'items'>('services');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [editPriceOverride, setEditPriceOverride] = useState<string>('');
  const [editDurationOverride, setEditDurationOverride] = useState<string>('');

  // Fetch all business services and items
  const { data: allServices, isLoading: servicesLoading } = useServices(businessId, { enabled: !!businessId });
  const { data: allItems, isLoading: itemsLoading } = useOrderItems(businessId, { enabled: !!businessId });

  // Fetch active items/services for this branch
  const { data: activeItems } = useBranchActiveItems(branch.id, { enabled: !!branch.id });
  const { data: activeServices } = useBranchActiveServices(branch.id, { enabled: !!branch.id });

  // Mutations
  const activateItem = useActivateBranchItem();
  const deactivateItem = useDeactivateBranchItem();
  const activateService = useActivateBranchService();
  const deactivateService = useDeactivateBranchService();
  const updateItemActivation = useUpdateBranchItemActivation();
  const updateServiceActivation = useUpdateBranchServiceActivation();

  // Get activation info for item/service
  const getItemActivation = (itemId: number) => activeItems?.find((a: BranchItemActivation) => a.item_id === itemId && a.is_active);
  const getServiceActivation = (serviceId: number) => activeServices?.find((a: BranchServiceActivation) => a.service_id === serviceId && a.is_active);

  // Check if item/service is active for this branch
  const isItemActive = (itemId: number) => !!getItemActivation(itemId);
  const isServiceActive = (serviceId: number) => !!getServiceActivation(serviceId);

  // Toggle handlers
  const handleToggleItem = async (itemId: number) => {
    if (isItemActive(itemId)) {
      await deactivateItem.mutateAsync({ itemId, branchId: branch.id });
    } else {
      await activateItem.mutateAsync({ itemId, branchId: branch.id });
    }
  };

  const handleToggleService = async (serviceId: number) => {
    if (isServiceActive(serviceId)) {
      await deactivateService.mutateAsync({ serviceId, branchId: branch.id });
    } else {
      await activateService.mutateAsync({ serviceId, branchId: branch.id });
    }
  };

  // Edit handlers
  const handleEditItem = (itemId: number) => {
    const activation = getItemActivation(itemId);
    setEditingItemId(itemId);
    setEditPriceOverride(activation?.price_override?.toString() || '');
    setEditDurationOverride(activation?.duration_override?.toString() || '');
    setEditingServiceId(null);
  };

  const handleEditService = (serviceId: number) => {
    const activation = getServiceActivation(serviceId);
    setEditingServiceId(serviceId);
    setEditPriceOverride(activation?.price_override?.toString() || '');
    setEditDurationOverride(activation?.duration_override?.toString() || '');
    setEditingItemId(null);
  };

  const handleSaveItemOverride = async () => {
    if (editingItemId === null) return;
    await updateItemActivation.mutateAsync({
      itemId: editingItemId,
      branchId: branch.id,
      priceOverride: editPriceOverride ? parseFloat(editPriceOverride) : null,
      durationOverride: editDurationOverride ? parseInt(editDurationOverride) : null,
    });
    setEditingItemId(null);
    setEditPriceOverride('');
    setEditDurationOverride('');
  };

  const handleSaveServiceOverride = async () => {
    if (editingServiceId === null) return;
    await updateServiceActivation.mutateAsync({
      serviceId: editingServiceId,
      branchId: branch.id,
      priceOverride: editPriceOverride ? parseFloat(editPriceOverride) : null,
      durationOverride: editDurationOverride ? parseInt(editDurationOverride) : null,
    });
    setEditingServiceId(null);
    setEditPriceOverride('');
    setEditDurationOverride('');
  };

  const cancelEditing = () => {
    setEditingItemId(null);
    setEditingServiceId(null);
    setEditPriceOverride('');
    setEditDurationOverride('');
  };

  // Filter items based on search
  const filteredServices = allServices?.filter(s =>
    s.name?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];
  const filteredItems = allItems?.filter(i =>
    i.name?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const isLoading = servicesLoading || itemsLoading;

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-2">
        <button
          onClick={() => setActiveSubTab('services')}
          className={cn(
            'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
            activeSubTab === 'services'
              ? 'bg-primary-100 text-primary-700'
              : 'text-gray-500 hover:bg-gray-100'
          )}
        >
          <Briefcase className="w-4 h-4" />
          Services ({filteredServices.length})
        </button>
        <button
          onClick={() => setActiveSubTab('items')}
          className={cn(
            'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
            activeSubTab === 'items'
              ? 'bg-primary-100 text-primary-700'
              : 'text-gray-500 hover:bg-gray-100'
          )}
        >
          <ShoppingBag className="w-4 h-4" />
          Order Items ({filteredItems.length})
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder={`Search ${activeSubTab}...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex justify-center py-8">
          <Spinner size="lg" />
        </div>
      )}

      {/* Services List */}
      {!isLoading && activeSubTab === 'services' && (
        <div className="space-y-2">
          {filteredServices.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Briefcase className="w-10 h-10 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">No services found</p>
            </div>
          ) : (
            filteredServices.map((service) => {
              const serviceId = service.id ?? 0;
              const activation = getServiceActivation(serviceId);
              const isActive = !!activation;
              const hasOverride = activation?.price_override != null || activation?.duration_override != null;
              const isEditing = editingServiceId === serviceId;

              return (
                <div
                  key={service.id}
                  className={cn(
                    "p-3 bg-gray-50 rounded-lg transition-all",
                    isEditing && "ring-2 ring-primary-500"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                        <Briefcase className="w-5 h-5 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{service.name}</p>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span className={hasOverride ? 'line-through' : ''}>
                            ${service.base_price?.toFixed(2)} • {service.duration_mins} min
                          </span>
                          {hasOverride && (
                            <span className="text-primary-600 font-medium">
                              {activation?.price_override != null && `$${activation.price_override.toFixed(2)}`}
                              {activation?.price_override != null && activation?.duration_override != null && ' • '}
                              {activation?.duration_override != null && `${activation.duration_override} min`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {isActive && !isEditing && (
                        <button
                          onClick={() => handleEditService(serviceId)}
                          className="p-2 text-gray-400 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title="Edit price override"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleToggleService(serviceId)}
                        disabled={activateService.isPending || deactivateService.isPending}
                        className={cn(
                          'p-2 rounded-lg transition-colors',
                          isActive
                            ? 'text-green-600 hover:bg-green-50'
                            : 'text-gray-400 hover:bg-gray-100'
                        )}
                      >
                        {isActive ? (
                          <ToggleRight className="w-6 h-6" />
                        ) : (
                          <ToggleLeft className="w-6 h-6" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Price Override Editor */}
                  {isEditing && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <p className="text-xs font-medium text-gray-700 mb-2">Branch-specific overrides:</p>
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <label className="text-xs text-gray-500">Price Override ($)</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editPriceOverride}
                            onChange={(e) => setEditPriceOverride(e.target.value)}
                            placeholder={service.base_price?.toFixed(2)}
                            className="w-full mt-1 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-gray-500">Duration Override (min)</label>
                          <input
                            type="number"
                            min="1"
                            value={editDurationOverride}
                            onChange={(e) => setEditDurationOverride(e.target.value)}
                            placeholder={service.duration_mins?.toString()}
                            className="w-full mt-1 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          />
                        </div>
                        <div className="flex items-center gap-1 pt-5">
                          <button
                            onClick={handleSaveServiceOverride}
                            disabled={updateServiceActivation.isPending}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Save"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={cancelEditing}
                            className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Items List */}
      {!isLoading && activeSubTab === 'items' && (
        <div className="space-y-2">
          {filteredItems.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <ShoppingBag className="w-10 h-10 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">No order items found</p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const activation = getItemActivation(item.id);
              const isActive = !!activation;
              const hasOverride = activation?.price_override != null || activation?.duration_override != null;
              const isEditing = editingItemId === item.id;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "p-3 bg-gray-50 rounded-lg transition-all",
                    isEditing && "ring-2 ring-primary-500"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                        <ShoppingBag className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{item.name}</p>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span className={hasOverride ? 'line-through' : ''}>
                            ${item.base_price?.toFixed(2)}
                          </span>
                          {hasOverride && activation?.price_override != null && (
                            <span className="text-primary-600 font-medium">
                              ${activation.price_override.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {isActive && !isEditing && (
                        <button
                          onClick={() => handleEditItem(item.id)}
                          className="p-2 text-gray-400 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title="Edit price override"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleToggleItem(item.id)}
                        disabled={activateItem.isPending || deactivateItem.isPending}
                        className={cn(
                          'p-2 rounded-lg transition-colors',
                          isActive
                            ? 'text-green-600 hover:bg-green-50'
                            : 'text-gray-400 hover:bg-gray-100'
                        )}
                      >
                        {isActive ? (
                          <ToggleRight className="w-6 h-6" />
                        ) : (
                          <ToggleLeft className="w-6 h-6" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Price Override Editor */}
                  {isEditing && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <p className="text-xs font-medium text-gray-700 mb-2">Branch-specific price override:</p>
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <label className="text-xs text-gray-500">Price Override ($)</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editPriceOverride}
                            onChange={(e) => setEditPriceOverride(e.target.value)}
                            placeholder={item.base_price?.toFixed(2)}
                            className="w-full mt-1 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          />
                        </div>
                        <div className="flex items-center gap-1 pt-5">
                          <button
                            onClick={handleSaveItemOverride}
                            disabled={updateItemActivation.isPending}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Save"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={cancelEditing}
                            className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
});

// ============================================
// Branch Staff Tab
// ============================================

const BranchStaffTab = memo(function BranchStaffTab({ branch, businessId }: { branch: BranchData; businessId: number }) {
  const [showInviteModal, setShowInviteModal] = useState(false);
  const { data: staffMembers, isLoading } = useBranchStaff(branch.id, { enabled: !!branch.id });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium text-gray-900">Staff Members</h3>
          <p className="text-sm text-gray-500">
            Staff assigned to work at this branch
          </p>
        </div>
        <button
          onClick={() => setShowInviteModal(true)}
          className="flex items-center gap-2 px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm"
        >
          <UserPlus className="w-4 h-4" />
          Invite Staff
        </button>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex justify-center py-8">
          <Spinner size="lg" />
        </div>
      )}

      {/* Staff List */}
      {!isLoading && (!staffMembers || staffMembers.length === 0) ? (
        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
          <Users className="w-10 h-10 mx-auto mb-3 text-gray-300" />
          <p className="text-sm font-medium text-gray-900 mb-1">No staff assigned</p>
          <p className="text-xs text-gray-500">
            Invite staff members to work at this branch
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {staffMembers?.map((staff) => (
            <div
              key={staff.id}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                  <Users className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{staff.user?.name || 'Unknown'}</p>
                  <p className="text-xs text-gray-500">
                    {staff.user?.email} • {staff.role_name}
                  </p>
                </div>
              </div>
              <span className={cn(
                'px-2 py-1 text-xs rounded-full',
                staff.is_active
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-600'
              )}>
                {staff.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Invite Modal */}
      <StaffInviteModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        businessId={businessId}
      />
    </div>
  );
});

// ============================================
// Branch Owners Tab
// ============================================

const BranchOwnersTab = memo(function BranchOwnersTab({ branch, businessId }: { branch: BranchData; businessId: number }) {
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);
  const [transferringToUserId, setTransferringToUserId] = useState<number | null>(null);
  const { data: owners, isLoading } = useBranchOwners(branch.id, { enabled: !!branch.id });
  const { data: pendingInvitations } = useBranchOwnerInvitations(branch.id, 'pending', { enabled: !!branch.id });
  const removeOwnerMutation = useRemoveBranchOwner();
  const transferOwnershipMutation = useTransferBranchOwnership();

  // Find primary owner and co-owners
  const primaryOwner = owners?.find(o => o.is_primary);
  const coOwners = owners?.filter(o => !o.is_primary) || [];

  const handleRemoveCoOwner = async (userId: number) => {
    if (!confirm('Are you sure you want to remove this co-owner?')) return;
    setRemovingUserId(userId);
    try {
      await removeOwnerMutation.mutateAsync({ branchId: branch.id, userId });
    } catch (error) {
      console.error('Failed to remove co-owner:', error);
      alert('Failed to remove co-owner');
    } finally {
      setRemovingUserId(null);
    }
  };

  const handleTransferOwnership = async (newOwnerId: number) => {
    if (!confirm('Are you sure you want to transfer branch ownership? You will become a co-owner.')) return;
    setTransferringToUserId(newOwnerId);
    try {
      await transferOwnershipMutation.mutateAsync({ branchId: branch.id, newOwnerId });
      setShowTransferModal(false);
    } catch (error) {
      console.error('Failed to transfer ownership:', error);
      alert('Failed to transfer ownership');
    } finally {
      setTransferringToUserId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium text-gray-900">Branch Owners</h3>
          <p className="text-sm text-gray-500">
            Owners and co-owners of this branch
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowInviteModal(true)}
            className="flex items-center gap-2 px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm"
          >
            <Crown className="w-4 h-4" />
            Invite Co-Owner
          </button>
          {primaryOwner && coOwners.length > 0 && (
            <button
              onClick={() => setShowTransferModal(true)}
              className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm"
            >
              <ArrowRightLeft className="w-4 h-4" />
              Transfer
            </button>
          )}
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex justify-center py-8">
          <Spinner size="lg" />
        </div>
      )}

      {/* Owners List */}
      {!isLoading && (!owners || owners.length === 0) ? (
        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
          <Crown className="w-10 h-10 mx-auto mb-3 text-gray-300" />
          <p className="text-sm font-medium text-gray-900 mb-1">No owners found</p>
          <p className="text-xs text-gray-500">
            This branch has no registered owners
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {owners?.map((owner) => (
            <div
              key={owner.id}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center',
                  owner.is_primary ? 'bg-amber-100' : 'bg-primary-100'
                )}>
                  <Crown className={cn(
                    'w-5 h-5',
                    owner.is_primary ? 'text-amber-600' : 'text-primary-600'
                  )} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900">{owner.user?.name || 'Unknown'}</p>
                    {owner.is_primary && (
                      <span className="px-2 py-0.5 text-xs bg-amber-100 text-amber-700 rounded-full">
                        Primary
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">{owner.user?.email}</p>
                </div>
              </div>
              {/* Remove button for co-owners only */}
              {!owner.is_primary && (
                <button
                  onClick={() => handleRemoveCoOwner(owner.user_id)}
                  disabled={removingUserId === owner.user_id}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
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
      )}

      {/* Transfer Ownership Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">Transfer Branch Ownership</h3>
            <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg mb-4">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">
                Transfer primary ownership to a co-owner. You will become a co-owner after the transfer. This action cannot be undone.
              </p>
            </div>
            <div className="space-y-2 mb-4">
              <p className="text-sm text-gray-500 mb-2">Select the new owner:</p>
              {coOwners.map((owner) => (
                <button
                  key={owner.id}
                  disabled={transferringToUserId !== null}
                  className="w-full flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-primary-500 transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleTransferOwnership(owner.user_id)}
                >
                  {transferringToUserId === owner.user_id ? (
                    <Spinner size="sm" />
                  ) : (
                    <Crown className="w-5 h-5 text-primary-600" />
                  )}
                  <div className="flex-1">
                    <p className="font-medium">{owner.user?.name}</p>
                    <p className="text-xs text-gray-500">{owner.user?.email}</p>
                  </div>
                  <ArrowRightLeft className="w-4 h-4 text-gray-400" />
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowTransferModal(false)}
              disabled={transferringToUserId !== null}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Pending Invitations */}
      {pendingInvitations && pendingInvitations.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Pending Invitations</h4>
          <div className="space-y-2">
            {pendingInvitations.map((invitation) => (
              <div
                key={invitation.id}
                className="flex items-center justify-between p-3 bg-amber-50 rounded-lg border border-amber-100"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                    <Mail className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{invitation.invited_user_name || 'Unknown'}</p>
                    <p className="text-xs text-gray-500">{invitation.invited_user_email}</p>
                  </div>
                </div>
                <span className="px-2 py-1 text-xs bg-amber-100 text-amber-700 rounded-full">
                  Pending
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invite Modal */}
      <OwnerInviteModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        businessId={businessId}
        inviteType="branch_owner"
        branchId={branch.id}
        branchName={branch.branch_name}
      />
    </div>
  );
});

// ============================================
// Exported Branch Items Tab Content (for standalone use)
// ============================================

/**
 * BranchItemsTabContent - Exported version of BranchItemsTab for use in manage page
 * Takes branchId and businessId, fetches branch data internally
 */
export function BranchItemsTabContent({ branchId, businessId }: { branchId: number; businessId: number }) {
  // Create a minimal branch object for the internal component
  const branch: BranchData = { id: branchId, branch_name: '' };

  return <BranchItemsTab branch={branch} businessId={businessId} />;
}
