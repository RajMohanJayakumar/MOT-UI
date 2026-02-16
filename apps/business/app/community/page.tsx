'use client';

import { useState } from 'react';
import { useAuth } from '@mot/auth';
import { useCommunityBranches, useCommunityJoinRequests, useReviewJoinRequest } from '../../hooks/useBusiness';
import type { JoinRequest } from '@mot/api-client';
import {
  Building2,
  MapPin,
  Store,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { cn, Spinner } from '@mot/ui';

/**
 * Community Management Page
 * 
 * For community owners to view and manage their communities
 * Shows list of owned communities and branches within each
 */
export default function CommunityPage() {
  const { communityContexts } = useAuth();
  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(
    communityContexts?.[0]?.community_id || null
  );
  const [activeTab, setActiveTab] = useState<'branches' | 'requests'>('branches');

  // Fetch branches for selected community
  const { data: branchesData, isLoading: branchesLoading } = useCommunityBranches(
    selectedCommunityId || 0,
    { enabled: !!selectedCommunityId }
  );

  // Extract branches array from API response (handles { data: Branch[] } structure)
  type BranchData = {
    id: number;
    branch_name: string;
    address_line1?: string;
    city?: string;
    phone_number?: string;
    business_id?: number;
  };
  const branches: BranchData[] = Array.isArray(branchesData)
    ? branchesData
    : (branchesData as unknown as { data?: BranchData[] })?.data || [];

  // Fetch pending join requests for selected community
  const { data: pendingRequests, isLoading: requestsLoading } = useCommunityJoinRequests(
    selectedCommunityId || 0,
    'pending',
    { enabled: !!selectedCommunityId }
  );

  const reviewMutation = useReviewJoinRequest();

  // If no community contexts, show empty state
  if (!communityContexts || communityContexts.length === 0) {
    return (
      <div className="min-h-screen bg-background text-text flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <Building2 className="w-16 h-16 mx-auto text-text-muted mb-4" />
          <h1 className="text-2xl font-semibold mb-2">No Communities</h1>
          <p className="text-text-muted">
            You don&apos;t own any communities yet. Communities are groups of businesses
            in a shared location like a food court or mall.
          </p>
        </div>
      </div>
    );
  }

  const selectedCommunity = communityContexts.find(
    (c) => c.community_id === selectedCommunityId
  );

  return (
    <div className="min-h-screen bg-background text-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 lg:space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-2xl bg-muted px-3 py-1 text-xs font-medium text-text-muted mb-2">
              <Building2 className="h-3.5 w-3.5" />
              <span>Community Management</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">
              My Communities
            </h1>
            <p className="mt-1 text-sm lg:text-base text-text-muted">
              Manage your community locations and member businesses
            </p>
          </div>
        </div>

        {/* Community Selector */}
        {communityContexts.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {communityContexts.map((community) => (
              <button
                key={community.community_id}
                onClick={() => setSelectedCommunityId(community.community_id)}
                className={cn(
                  'px-4 py-2 rounded-lg border transition-colors',
                  selectedCommunityId === community.community_id
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface border-border hover:border-primary-400'
                )}
              >
                {community.community_name}
              </button>
            ))}
          </div>
        )}

        {/* Selected Community Details */}
        {selectedCommunity && (
          <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">{selectedCommunity.community_name}</h2>
                <p className="text-text-muted mt-1">
                  {selectedCommunity.is_primary && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-700 mr-2">
                      Primary
                    </span>
                  )}
                  Community Owner
                </p>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600">
                <Building2 className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-border">
          <button
            onClick={() => setActiveTab('branches')}
            className={cn(
              'px-4 py-2 font-medium border-b-2 transition-colors',
              activeTab === 'branches'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-muted hover:text-text'
            )}
          >
            <Store className="w-4 h-4 inline mr-2" />
            Branches ({branches?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={cn(
              'px-4 py-2 font-medium border-b-2 transition-colors relative',
              activeTab === 'requests'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-muted hover:text-text'
            )}
          >
            <Clock className="w-4 h-4 inline mr-2" />
            Pending Requests
            {pendingRequests && pendingRequests.length > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700 rounded-full">
                {pendingRequests.length}
              </span>
            )}
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'branches' ? (
          <div>
            {branchesLoading ? (
              <div className="flex justify-center py-12">
                <Spinner size="lg" />
              </div>
            ) : branches && branches.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {branches.map((branch) => (
                  <BranchCard key={branch.id} branch={branch} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 rounded-2xl border border-border bg-surface/50">
                <Store className="w-12 h-12 mx-auto text-text-muted mb-3" />
                <p className="text-text-muted">No branches in this community yet</p>
                <p className="text-sm text-text-muted mt-1">
                  Businesses can request to join this community
                </p>
              </div>
            )}
          </div>
        ) : (
          <div>
            {requestsLoading ? (
              <div className="flex justify-center py-12">
                <Spinner size="lg" />
              </div>
            ) : pendingRequests && pendingRequests.length > 0 ? (
              <div className="space-y-4">
                {pendingRequests.map((request) => (
                  <JoinRequestCard
                    key={request.id}
                    request={request}
                    onApprove={() => {
                      reviewMutation.mutate({
                        communityId: selectedCommunityId!,
                        requestId: request.id,
                        data: { status: 'approved' },
                      });
                    }}
                    onReject={(reason) => {
                      reviewMutation.mutate({
                        communityId: selectedCommunityId!,
                        requestId: request.id,
                        data: { status: 'rejected', rejection_reason: reason },
                      });
                    }}
                    isLoading={reviewMutation.isPending}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 rounded-2xl border border-border bg-surface/50">
                <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-3" />
                <p className="text-text-muted">No pending requests</p>
                <p className="text-sm text-text-muted mt-1">
                  All join requests have been reviewed
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Branch Card Component
interface BranchCardProps {
  branch: {
    id: number;
    branch_name: string;
    address_line1?: string;
    city?: string;
    phone_number?: string;
    business_id?: number;
  };
}

function BranchCard({ branch }: BranchCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-text truncate">{branch.branch_name}</h3>
          {branch.address_line1 && (
            <p className="text-sm text-text-muted mt-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{branch.address_line1}, {branch.city}</span>
            </p>
          )}
        </div>
        <ChevronRight className="w-5 h-5 text-text-muted shrink-0" />
      </div>
    </div>
  );
}

// Join Request Card Component
interface JoinRequestCardProps {
  request: JoinRequest;
  onApprove: () => void;
  onReject: (_reason?: string) => void;
  isLoading: boolean;
}

function JoinRequestCard({ request, onApprove, onReject, isLoading }: JoinRequestCardProps) {
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  return (
    <>
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Store className="w-5 h-5 text-primary shrink-0" />
              <h3 className="font-medium text-text truncate">{request.branch_name}</h3>
            </div>
            <p className="text-sm text-text-muted mt-1">
              From: <span className="font-medium">{request.business_name}</span>
            </p>
            {request.message && (
              <p className="text-sm text-text-muted mt-2 italic">
                &quot;{request.message}&quot;
              </p>
            )}
            <p className="text-xs text-text-muted mt-2">
              Requested by {request.requester_name} • {new Date(request.created_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={onApprove}
              disabled={isLoading}
              className="px-3 py-1.5 text-sm font-medium bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-1"
            >
              <CheckCircle className="w-4 h-4" />
              Approve
            </button>
            <button
              onClick={() => setShowRejectModal(true)}
              disabled={isLoading}
              className="px-3 py-1.5 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-1"
            >
              <XCircle className="w-4 h-4" />
              Reject
            </button>
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-surface rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              Reject Join Request
            </h3>
            <p className="text-sm text-text-muted mb-4">
              Are you sure you want to reject the request from <strong>{request.branch_name}</strong>?
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection (optional)"
              className="w-full px-3 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
              rows={3}
            />
            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setShowRejectModal(false)}
                className="px-4 py-2 text-text-muted bg-muted rounded-lg hover:bg-muted/80 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onReject(rejectReason || undefined);
                  setShowRejectModal(false);
                }}
                disabled={isLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                Reject Request
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
