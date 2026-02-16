'use client';

import { useState } from 'react';
import { X, Search, User, Mail, Phone, Building2, Shield, CheckCircle, Crown, Store } from 'lucide-react';
import { useSearchUser, useSendInvitation, useSendOwnerInvitation } from '../../hooks/useStaff';
import { useBusinessBranches } from '../../hooks/useBusiness';
import type { OwnerInviteType } from '@mot/api-client';

interface StaffInviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessId: number;
}

type Step = 'search' | 'configure' | 'success';

interface UserSearchResult {
  id: number;
  name: string;
  email: string;
  phone_number: string;
  user_name: string;
}

export function StaffInviteModal({ isOpen, onClose, businessId }: StaffInviteModalProps) {
  const [step, setStep] = useState<Step>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const [roleId, setRoleId] = useState<number>(3); // Default to staff role (id: 3)
  const [jobTitle, setJobTitle] = useState(''); // Free-text job title
  const [selectedBranches, setSelectedBranches] = useState<number[]>([]);
  const [permissions, setPermissions] = useState<Record<string, boolean>>({
    manage_orders: true,
    manage_queue: true,
    view_analytics: false,
    manage_menu: false,
  });
  const [message, setMessage] = useState('');

  const { data: branchesData } = useBusinessBranches(businessId);
  // Extract branches array from API response (handles { data: Branch[] } structure)
  const branches = Array.isArray(branchesData) ? branchesData : (branchesData as any)?.data || [];
  const searchUser = useSearchUser();
  const sendInvitation = useSendInvitation();

  // Available roles (staff: 3, manager: 4)
  const roles = [
    { id: 3, name: 'Staff', description: 'Basic access to assigned branches' },
    { id: 4, name: 'Manager', description: 'Full access to manage business operations' },
  ];

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      const result = await searchUser.mutateAsync(searchQuery);
      if (result.data) {
        setSelectedUser(result.data);
        setStep('configure');
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'User not found');
    }
  };

  const handleSendInvitation = async () => {
    if (!selectedUser) return;

    try {
      await sendInvitation.mutateAsync({
        business_id: businessId,
        invited_user_id: selectedUser.id,
        role_id: roleId,
        job_title: jobTitle.trim() || undefined,
        branch_ids: selectedBranches,
        permissions,
        message: message || undefined,
      });
      setStep('success');
      setTimeout(() => {
        handleClose();
      }, 2000);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to send invitation');
    }
  };

  const handleClose = () => {
    setStep('search');
    setSearchQuery('');
    setSelectedUser(null);
    setRoleId(3);
    setJobTitle('');
    setSelectedBranches([]);
    setPermissions({
      manage_orders: true,
      manage_queue: true,
      view_analytics: false,
      manage_menu: false,
    });
    setMessage('');
    onClose();
  };

  const toggleBranch = (branchId: number) => {
    setSelectedBranches((prev) =>
      prev.includes(branchId) ? prev.filter((id) => id !== branchId) : [...prev, branchId]
    );
  };

  const togglePermission = (key: string) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
            {step === 'search' && 'Invite Staff Member'}
            {step === 'configure' && 'Configure Invitation'}
            {step === 'success' && 'Invitation Sent!'}
          </h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors touch-manipulation"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6">
          {/* Step 1: Search User */}
          {step === 'search' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Search for a user by email or phone number to send them a staff invitation.
              </p>

              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">
                  Email or Phone Number
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="user@example.com or +1234567890"
                    className="flex-1 px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm sm:text-base"
                  />
                  <button
                    onClick={handleSearch}
                    disabled={!searchQuery.trim() || searchUser.isPending}
                    className="px-4 sm:px-6 py-2 sm:py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 touch-manipulation min-h-[44px]"
                  >
                    <Search className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="hidden sm:inline">Search</span>
                  </button>
                </div>
              </div>

              {searchUser.isPending && (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  <p className="mt-2 text-sm text-gray-600">Searching...</p>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Configure Invitation */}
          {step === 'configure' && selectedUser && (
            <div className="space-y-6">
              {/* User Info */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary-100 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 sm:w-6 sm:h-6 text-primary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{selectedUser.name}</p>
                    <p className="text-xs sm:text-sm text-gray-500 truncate">@{selectedUser.user_name}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs sm:text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Mail className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{selectedUser.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{selectedUser.phone_number}</span>
                  </div>
                </div>
              </div>

              {/* Job Title */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">
                  Job Title <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g., Chef, Cashier, Receptionist"
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm sm:text-base"
                  maxLength={100}
                />
                <p className="text-xs text-gray-500">
                  A descriptive title for this staff member&apos;s position
                </p>
              </div>

              {/* Role Selection */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">Select Role</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {roles.map((role) => (
                    <button
                      key={role.id}
                      onClick={() => setRoleId(role.id)}
                      className={`p-4 border-2 rounded-lg text-left transition-all touch-manipulation min-h-[44px] ${
                        roleId === role.id
                          ? 'border-primary-600 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <Shield className={`w-5 h-5 flex-shrink-0 ${roleId === role.id ? 'text-primary-600' : 'text-gray-400'}`} />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900">{role.name}</p>
                          <p className="text-xs text-gray-500 mt-1">{role.description}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Branch Selection */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">
                  Assign Branches {selectedBranches.length > 0 && `(${selectedBranches.length})`}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {branches.map((branch: any) => (
                    <button
                      key={branch.id}
                      onClick={() => toggleBranch(branch.id)}
                      className={`p-3 border rounded-lg text-left transition-all touch-manipulation min-h-[44px] ${
                        selectedBranches.includes(branch.id)
                          ? 'border-primary-600 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Building2 className={`w-4 h-4 flex-shrink-0 ${selectedBranches.includes(branch.id) ? 'text-primary-600' : 'text-gray-400'}`} />
                        <span className="text-sm font-medium text-gray-900 truncate">{branch.branch_name}</span>
                      </div>
                    </button>
                  ))}
                </div>
                {branches.length === 0 && (
                  <p className="text-sm text-gray-500">No branches available</p>
                )}
              </div>

              {/* Permissions */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">Permissions</label>
                <div className="space-y-2">
                  {Object.entries(permissions).map(([key, value]) => (
                    <label
                      key={key}
                      className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer touch-manipulation min-h-[44px]"
                    >
                      <input
                        type="checkbox"
                        checked={value}
                        onChange={() => togglePermission(key)}
                        className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                      />
                      <span className="text-sm text-gray-700 capitalize">
                        {key.replace(/_/g, ' ')}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Optional Message */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">
                  Message (Optional)
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Add a personal message to the invitation..."
                  rows={3}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
                <button
                  onClick={() => setStep('search')}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors touch-manipulation min-h-[44px]"
                >
                  Back
                </button>
                <button
                  onClick={handleSendInvitation}
                  disabled={selectedBranches.length === 0 || sendInvitation.isPending}
                  className="flex-1 px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation min-h-[44px]"
                >
                  {sendInvitation.isPending ? 'Sending...' : 'Send Invitation'}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Success */}
          {step === 'success' && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-gray-900">Invitation Sent!</h3>
              <p className="mt-2 text-sm text-gray-600">
                {selectedUser?.name} will receive a notification and can accept the invitation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================
// Owner Invite Modal
// ============================================

interface OwnerInviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessId: number;
  inviteType: OwnerInviteType;
  branchId?: number;
  branchName?: string;
}

type OwnerStep = 'search' | 'configure' | 'success';

export function OwnerInviteModal({
  isOpen,
  onClose,
  businessId,
  inviteType,
  branchId,
  branchName,
}: OwnerInviteModalProps) {
  const [step, setStep] = useState<OwnerStep>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const [isPrimary, setIsPrimary] = useState(false);
  const [selectedBranchId, setSelectedBranchId] = useState<number | undefined>(branchId);
  const [message, setMessage] = useState('');

  const { data: branches = [] } = useBusinessBranches(businessId, { enabled: inviteType === 'branch_owner' && !branchId });
  const searchUser = useSearchUser();
  const sendInvitation = useSendOwnerInvitation();

  const isBusinessOwner = inviteType === 'business_owner';
  const title = isBusinessOwner ? 'Invite Business Co-Owner' : 'Invite Branch Owner';

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      const result = await searchUser.mutateAsync(searchQuery);
      if (result.data) {
        setSelectedUser(result.data);
        setStep('configure');
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'User not found');
    }
  };

  const handleSendInvitation = async () => {
    if (!selectedUser) return;
    if (!isBusinessOwner && !selectedBranchId) {
      alert('Please select a branch');
      return;
    }

    try {
      await sendInvitation.mutateAsync({
        invite_type: inviteType,
        business_id: businessId,
        branch_id: isBusinessOwner ? undefined : selectedBranchId,
        query: selectedUser.email || selectedUser.phone_number,
        is_primary: isBusinessOwner ? isPrimary : undefined,
        message: message || undefined,
      });
      setStep('success');
      setTimeout(() => {
        handleClose();
      }, 2000);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to send invitation');
    }
  };

  const handleClose = () => {
    setStep('search');
    setSearchQuery('');
    setSelectedUser(null);
    setIsPrimary(false);
    setSelectedBranchId(branchId);
    setMessage('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${isBusinessOwner ? 'bg-amber-100' : 'bg-blue-100'}`}>
              {isBusinessOwner ? (
                <Crown className={`w-5 h-5 text-amber-600`} />
              ) : (
                <Store className={`w-5 h-5 text-blue-600`} />
              )}
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
                {step === 'search' && title}
                {step === 'configure' && 'Configure Invitation'}
                {step === 'success' && 'Invitation Sent!'}
              </h2>
              {branchName && (
                <p className="text-sm text-gray-500">{branchName}</p>
              )}
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors touch-manipulation"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6">
          {/* Step 1: Search User */}
          {step === 'search' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Search for a user by email or phone number to invite them as {isBusinessOwner ? 'a business co-owner' : 'a branch owner'}.
              </p>

              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">
                  Email or Phone Number
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="user@example.com or +1234567890"
                    className="flex-1 px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm sm:text-base"
                  />
                  <button
                    onClick={handleSearch}
                    disabled={!searchQuery.trim() || searchUser.isPending}
                    className="px-4 sm:px-6 py-2 sm:py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 touch-manipulation min-h-[44px]"
                  >
                    <Search className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="hidden sm:inline">Search</span>
                  </button>
                </div>
              </div>

              {searchUser.isPending && (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  <p className="mt-2 text-sm text-gray-600">Searching...</p>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Configure Invitation */}
          {step === 'configure' && selectedUser && (
            <div className="space-y-6">
              {/* User Info */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary-100 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 sm:w-6 sm:h-6 text-primary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{selectedUser.name}</p>
                    <p className="text-xs sm:text-sm text-gray-500 truncate">@{selectedUser.user_name}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs sm:text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Mail className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{selectedUser.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{selectedUser.phone_number}</span>
                  </div>
                </div>
              </div>

              {/* Branch Selection (for branch owner only) */}
              {!isBusinessOwner && !branchId && (
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-700">
                    Select Branch
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {branches.map((branch: any) => (
                      <button
                        key={branch.id}
                        onClick={() => setSelectedBranchId(branch.id)}
                        className={`p-3 border rounded-lg text-left transition-all touch-manipulation min-h-[44px] ${
                          selectedBranchId === branch.id
                            ? 'border-primary-600 bg-primary-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Building2 className={`w-4 h-4 flex-shrink-0 ${selectedBranchId === branch.id ? 'text-primary-600' : 'text-gray-400'}`} />
                          <span className="text-sm font-medium text-gray-900 truncate">{branch.branch_name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                  {branches.length === 0 && (
                    <p className="text-sm text-gray-500">No branches available</p>
                  )}
                </div>
              )}

              {/* Primary Owner Toggle (for business owner only) */}
              {isBusinessOwner && (
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-700">Owner Type</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => setIsPrimary(false)}
                      className={`p-4 border-2 rounded-lg text-left transition-all touch-manipulation min-h-[44px] ${
                        !isPrimary
                          ? 'border-primary-600 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <User className={`w-5 h-5 flex-shrink-0 ${!isPrimary ? 'text-primary-600' : 'text-gray-400'}`} />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900">Co-Owner</p>
                          <p className="text-xs text-gray-500 mt-1">Shared ownership with limited admin rights</p>
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => setIsPrimary(true)}
                      className={`p-4 border-2 rounded-lg text-left transition-all touch-manipulation min-h-[44px] ${
                        isPrimary
                          ? 'border-amber-600 bg-amber-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <Crown className={`w-5 h-5 flex-shrink-0 ${isPrimary ? 'text-amber-600' : 'text-gray-400'}`} />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900">Primary Owner</p>
                          <p className="text-xs text-gray-500 mt-1">Full admin rights and ownership transfer</p>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Optional Message */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">
                  Message (Optional)
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Add a personal message to the invitation..."
                  rows={3}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
                <button
                  onClick={() => setStep('search')}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors touch-manipulation min-h-[44px]"
                >
                  Back
                </button>
                <button
                  onClick={handleSendInvitation}
                  disabled={(!isBusinessOwner && !selectedBranchId) || sendInvitation.isPending}
                  className="flex-1 px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation min-h-[44px]"
                >
                  {sendInvitation.isPending ? 'Sending...' : 'Send Invitation'}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Success */}
          {step === 'success' && (
            <div className="text-center py-8">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${isBusinessOwner ? 'bg-amber-100' : 'bg-green-100'}`}>
                <CheckCircle className={`w-8 h-8 ${isBusinessOwner ? 'text-amber-600' : 'text-green-600'}`} />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-gray-900">Invitation Sent!</h3>
              <p className="mt-2 text-sm text-gray-600">
                {selectedUser?.name} will receive a notification and can accept the {isBusinessOwner ? 'business ownership' : 'branch ownership'} invitation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
