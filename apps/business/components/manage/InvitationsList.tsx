'use client';

import { useState } from 'react';
import { useBusinessInvitations, useInvitationStats } from '../../hooks/useStaff';
import { User, Clock, CheckCircle, XCircle, Ban, Mail, Calendar, Filter } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@mot/ui';

interface InvitationsListProps {
  businessId: number;
}

type StatusFilter = 'all' | 'pending' | 'accepted' | 'declined' | 'expired';

/**
 * InvitationsList Component
 * 
 * Displays all staff invitations for a business
 * Allows filtering by status
 * Mobile-first responsive design
 */
export function InvitationsList({ businessId }: InvitationsListProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  
  const { data: invitations, isLoading } = useBusinessInvitations(
    businessId,
    statusFilter === 'all' ? undefined : statusFilter
  );
  const { data: stats } = useInvitationStats(businessId);

  const statusOptions: { value: StatusFilter; label: string; count?: number }[] = [
    { value: 'all', label: 'All', count: stats?.total_invitations },
    { value: 'pending', label: 'Pending', count: stats?.pending_invitations },
    { value: 'accepted', label: 'Accepted', count: stats?.accepted_invitations },
    { value: 'declined', label: 'Declined', count: stats?.declined_invitations },
    { value: 'expired', label: 'Expired', count: stats?.expired_invitations },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-amber-600" />;
      case 'accepted':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'declined':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'expired':
        return <Ban className="w-4 h-4 text-gray-600" />;
      default:
        return <Mail className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'accepted':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'declined':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'expired':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h3 className="text-lg font-semibold text-gray-900">Invitations</h3>
        
        {/* Stats Summary - Mobile: 2 cols, Desktop: 5 cols */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {statusOptions.map((option) => (
            <div
              key={option.value}
              className="text-center p-2 bg-gray-50 rounded-lg"
            >
              <p className="text-xs text-gray-600">{option.label}</p>
              <p className="text-lg font-semibold text-gray-900">{option.count || 0}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Tabs - Scrollable on mobile */}
      <div className="border-b border-gray-200 overflow-x-auto">
        <div className="flex gap-1 min-w-max sm:min-w-0">
          {statusOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setStatusFilter(option.value)}
              className={cn(
                'px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap touch-manipulation',
                statusFilter === option.value
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              )}
            >
              {option.label}
              {option.count !== undefined && option.count > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
                  {option.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Invitations List */}
      {!invitations || invitations.length === 0 ? (
        <div className="text-center py-12">
          <Filter className="w-12 h-12 text-gray-400 mx-auto" />
          <p className="mt-4 text-gray-600">
            No {statusFilter !== 'all' ? statusFilter : ''} invitations
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {invitations.map((invitation: any) => (
            <div
              key={invitation.id}
              className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6 hover:shadow-md transition-shadow"
            >
              {/* User Info */}
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-gray-900 truncate">
                        {invitation.invited_user?.name || 'User'}
                      </h4>
                      <p className="text-sm text-gray-600 truncate">
                        {invitation.invited_user?.email}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'px-2 py-1 rounded-full text-xs font-medium border flex items-center gap-1 whitespace-nowrap',
                        getStatusColor(invitation.status)
                      )}
                    >
                      {getStatusIcon(invitation.status)}
                      <span className="capitalize">{invitation.status}</span>
                    </span>
                  </div>

                  {/* Role */}
                  <p className="text-sm text-gray-600 mt-2">
                    Role: <span className="font-medium">{invitation.role?.role_name || 'Staff'}</span>
                  </p>

                  {/* Message */}
                  {invitation.message && (
                    <p className="text-sm text-gray-600 mt-2 italic">&quot;{invitation.message}&quot;</p>
                  )}
                </div>
              </div>

              {/* Details Grid */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">
                    Invited {formatDistanceToNow(new Date(invitation.invited_at), { addSuffix: true })}
                  </span>
                </div>
                {invitation.responded_at && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">
                      Responded {formatDistanceToNow(new Date(invitation.responded_at), { addSuffix: true })}
                    </span>
                  </div>
                )}
                {!invitation.responded_at && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">
                      Expires {formatDistanceToNow(new Date(invitation.expires_at), { addSuffix: true })}
                    </span>
                  </div>
                )}
              </div>

              {/* Branches */}
              {invitation.branch_ids && invitation.branch_ids.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-gray-500 mb-2">Assigned Branches:</p>
                  <div className="flex flex-wrap gap-2">
                    {invitation.branch_ids.map((branchId: number) => (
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

              {/* Permissions */}
              {invitation.permissions && Object.keys(invitation.permissions).length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-gray-500 mb-2">Permissions:</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(invitation.permissions)
                      .filter(([_, value]) => value)
                      .map(([key]) => (
                        <span
                          key={key}
                          className="px-2 py-1 bg-primary-50 text-primary-700 rounded text-xs capitalize"
                        >
                          {key.replace(/_/g, ' ')}
                        </span>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

