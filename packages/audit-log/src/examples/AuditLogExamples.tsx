/**
 * Audit Log Usage Examples
 * 
 * Demonstrates how to use the audit log system in different contexts:
 * 1. Modal view
 * 2. Popover view
 * 3. Full-page view
 * 4. Role-based views (user, business, admin)
 */

'use client';

import React, { useState } from 'react';
import { FileText, Bell } from 'lucide-react';
import {
  AuditLogModal,
  AuditLogPopover,
  AuditLogPage,
} from '../components';
import {
  useRoleBasedAuditLogs,
} from '../hooks/useRoleBasedAuditLogs';
import type { AuditLogFilters } from '../types';

/**
 * Example 1: Audit Log Modal
 */
export function AuditLogModalExample() {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<AuditLogFilters>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Fetch logs (replace with actual user/business/role)
  const { data, isLoading } = useRoleBasedAuditLogs(
    1, // userId
    null, // businessId
    'customer', // role
    filters
  );

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
      >
        <FileText className="w-4 h-4" />
        View Audit Logs
      </button>

      <AuditLogModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        logs={data?.logs || []}
        isLoading={isLoading}
        totalCount={data?.total_count || 0}
        currentPage={currentPage}
        pageSize={pageSize}
        onFilterChange={setFilters}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        title="My Activity"
        description="View your recent activity and actions"
      />
    </>
  );
}

/**
 * Example 2: Audit Log Popover
 */
export function AuditLogPopoverExample() {
  const [isOpen, setIsOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  // Fetch recent logs
  const { data, isLoading } = useRoleBasedAuditLogs(
    1, // userId
    null, // businessId
    'customer', // role
    { page_size: 10 }
  );

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
    setIsOpen(!isOpen);
  };

  return (
    <div className="relative">
      <button
        onClick={handleClick}
        className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
      >
        <Bell className="w-5 h-5" />
        {data && data.total_count > 0 && (
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        )}
      </button>

      <AuditLogPopover
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        logs={data?.logs || []}
        isLoading={isLoading}
        anchorEl={anchorEl}
        position="bottom-right"
        onViewAll={() => {
          setIsOpen(false);
          // Navigate to full audit log page
          window.location.href = '/audit-logs';
        }}
      />
    </div>
  );
}

/**
 * Example 3: Full-Page Audit Log (User View)
 */
export function UserAuditLogPage({ userId }: { userId: number }) {
  const [filters, setFilters] = useState<AuditLogFilters>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const { data, isLoading } = useRoleBasedAuditLogs(
    userId,
    null,
    'customer',
    { ...filters, page: currentPage, page_size: pageSize }
  );

  return (
    <AuditLogPage
      logs={data?.logs || []}
      isLoading={isLoading}
      totalCount={data?.total_count || 0}
      currentPage={currentPage}
      pageSize={pageSize}
      onFilterChange={setFilters}
      onPageChange={setCurrentPage}
      onPageSizeChange={setPageSize}
      title="My Activity"
      description="Track your actions and activity history"
      showStats={false}
    />
  );
}

/**
 * Example 4: Full-Page Audit Log (Business View)
 */
export function BusinessAuditLogPage({
  userId,
  businessId,
}: {
  userId: number;
  businessId: number;
}) {
  const [filters, setFilters] = useState<AuditLogFilters>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const { data, isLoading } = useRoleBasedAuditLogs(
    userId,
    businessId,
    'business_owner',
    { ...filters, page: currentPage, page_size: pageSize }
  );

  return (
    <AuditLogPage
      logs={data?.logs || []}
      stats={data?.stats}
      isLoading={isLoading}
      totalCount={data?.total_count || 0}
      currentPage={currentPage}
      pageSize={pageSize}
      onFilterChange={setFilters}
      onPageChange={setCurrentPage}
      onPageSizeChange={setPageSize}
      title="Business Activity"
      description="Monitor all activity on your business"
      showStats={true}
    />
  );
}

