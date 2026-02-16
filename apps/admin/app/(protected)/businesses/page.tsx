'use client';

import { useState } from 'react';
import { useAdminBusinesses, usePendingBusinesses, useApproveBusiness, useRejectBusiness, useAdminDashboardStats } from '@mot/api-client';
import { BusinessCard, BusinessTable, BusinessDetailsModal, ApprovalModal, RejectionModal } from '@/components/businesses';
import { Building2, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, useDebounce } from '@mot/ui';
import type { AdminBusiness } from '@mot/api-client';

type FilterTab = 'all' | 'pending' | 'approved' | 'rejected';

export default function BusinessesPage() {
  const [activeFilter, setActiveFilter] = useState<FilterTab>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBusiness, setSelectedBusiness] = useState<AdminBusiness | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [rejectionModalOpen, setRejectionModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Debounce search for backend
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Fetch businesses based on active filter
  const { data: allBusinessesData, isLoading: allLoading } = useAdminBusinesses({
    status: activeFilter === 'all' ? undefined : activeFilter,
    search: debouncedSearch || undefined,
    page,
    page_size: pageSize,
  });

  const { data: pendingData, isLoading: pendingLoading } = usePendingBusinesses({
    page,
    page_size: pageSize,
  });

  // Fetch dashboard stats for approved/rejected counts
  const { data: dashboardStats } = useAdminDashboardStats();

  // Mutations
  const approveMutation = useApproveBusiness();
  const rejectMutation = useRejectBusiness();

  // Get businesses based on filter
  const businesses = activeFilter === 'pending' ? pendingData?.data || [] : allBusinessesData?.data || [];
  const isLoading = activeFilter === 'pending' ? pendingLoading : allLoading;
  const total = activeFilter === 'pending' ? pendingData?.total || 0 : allBusinessesData?.total || 0;
  const totalPages = activeFilter === 'pending'
    ? pendingData?.total_pages || 1
    : allBusinessesData?.total_pages || 1;

  // Get stats from dashboard API
  const stats = {
    total: dashboardStats?.total_businesses || allBusinessesData?.total || 0,
    pending: dashboardStats?.pending_businesses || pendingData?.total || 0,
    approved: dashboardStats?.approved_businesses || 0,
    rejected: dashboardStats?.rejected_businesses || 0,
  };

  // Handlers
  const handleViewDetails = (business: AdminBusiness) => {
    setSelectedBusiness(business);
    setDetailsModalOpen(true);
  };

  const handleApprove = (business: AdminBusiness) => {
    setSelectedBusiness(business);
    setApprovalModalOpen(true);
  };

  const handleReject = (business: AdminBusiness) => {
    setSelectedBusiness(business);
    setRejectionModalOpen(true);
  };

  const handleConfirmApproval = async () => {
    if (!selectedBusiness) return;

    try {
      await approveMutation.mutateAsync({
        businessId: selectedBusiness.id,
      });
      setApprovalModalOpen(false);
      setSelectedBusiness(null);
    } catch (error) {
      console.error('Failed to approve business:', error);
      alert('Failed to approve business. Please try again.');
    }
  };

  const handleConfirmRejection = async (reason: string) => {
    if (!selectedBusiness) return;

    try {
      await rejectMutation.mutateAsync({
        businessId: selectedBusiness.id,
        reason,
      });
      setRejectionModalOpen(false);
      setSelectedBusiness(null);
    } catch (error) {
      console.error('Failed to reject business:', error);
      alert('Failed to reject business. Please try again.');
    }
  };

  const filterTabs: { id: FilterTab; label: string; count?: number }[] = [
    { id: 'pending', label: 'Pending', count: stats.pending },
    { id: 'approved', label: 'Approved', count: stats.approved },
    { id: 'rejected', label: 'Rejected', count: stats.rejected },
    { id: 'all', label: 'All', count: stats.total },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Header */}
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Building2 className="w-8 h-8 text-primary" />
            <h1 className="text-2xl lg:text-3xl font-bold text-text">Business Management</h1>
          </div>
          <p className="text-sm lg:text-base text-text-muted">
            Review and manage business applications
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="rounded-2xl border border-border bg-surface/80 p-2 shadow-sm shadow-black/5">
          <div className="flex gap-2 overflow-x-auto">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveFilter(tab.id)}
                className={`px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors min-h-[44px] touch-manipulation ${
                  activeFilter === tab.id
                    ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                    : 'bg-muted text-text-muted hover:bg-muted/80 border border-border/60'
                }`}
              >
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="ml-2 px-2 py-0.5 bg-white/20 rounded-full text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="rounded-2xl border border-border bg-surface/80 p-4 shadow-sm shadow-black/5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search businesses..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="rounded-2xl border border-border bg-surface/80 p-8 text-center shadow-sm shadow-black/5">
            <p className="text-text-muted">Loading businesses...</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && businesses.length === 0 && (
          <div className="rounded-2xl border border-border bg-surface/80 p-8 text-center shadow-sm shadow-black/5">
            <Building2 className="w-12 h-12 text-text-muted mx-auto mb-3" />
            <p className="text-text-muted">No businesses found</p>
          </div>
        )}

        {/* Desktop: Table View */}
        {!isLoading && businesses.length > 0 && (
          <div className="hidden md:block">
            <BusinessTable
              businesses={businesses}
              onViewDetails={handleViewDetails}
              onApprove={handleApprove}
              onReject={handleReject}
            />
          </div>
        )}

        {/* Mobile: Card View */}
        {!isLoading && businesses.length > 0 && (
          <div className="md:hidden grid gap-4">
            {businesses.map((business) => (
              <BusinessCard
                key={business.id}
                business={business}
                onViewDetails={handleViewDetails}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {total > 0 && (
          <div className="rounded-2xl border border-border bg-surface/80 p-4 shadow-sm shadow-black/5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <p className="text-sm text-text-muted">
                  Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} businesses
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-text-muted">Rows:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                    className="px-2 py-1 border border-border rounded-md bg-surface text-sm"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>
                <span className="text-sm">Page {page} of {totalPages}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <BusinessDetailsModal
        business={selectedBusiness}
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        onApprove={handleApprove}
        onReject={handleReject}
      />

      <ApprovalModal
        business={selectedBusiness}
        isOpen={approvalModalOpen}
        onClose={() => setApprovalModalOpen(false)}
        onConfirm={handleConfirmApproval}
        isLoading={approveMutation.isPending}
      />

      <RejectionModal
        business={selectedBusiness}
        isOpen={rejectionModalOpen}
        onClose={() => setRejectionModalOpen(false)}
        onConfirm={handleConfirmRejection}
        isLoading={rejectMutation.isPending}
      />
    </div>
  );
}

