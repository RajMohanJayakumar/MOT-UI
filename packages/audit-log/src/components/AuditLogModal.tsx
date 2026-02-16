/**
 * Audit Log Modal Component
 * 
 * Displays audit logs in a modal dialog
 */

'use client';

import React from 'react';
import { Modal } from '@mot/ui';
import { AdvancedAuditLogTable } from './AdvancedAuditLogTable';
import type { AuditLogEntry, AuditLogFilters, SortConfig } from '../types';

interface AuditLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  logs: AuditLogEntry[];
  isLoading?: boolean;
  totalCount?: number;
  currentPage?: number;
  pageSize?: number;
  onFilterChange?: (_filters: AuditLogFilters) => void;
  onSortChange?: (_sort: SortConfig[]) => void;
  onPageChange?: (_page: number) => void;
  onPageSizeChange?: (_pageSize: number) => void;
  onExport?: (_format: 'csv' | 'json' | 'xlsx') => void;
  title?: string;
  description?: string;
}

export function AuditLogModal({
  isOpen,
  onClose,
  logs,
  isLoading = false,
  totalCount = 0,
  currentPage = 1,
  pageSize = 20,
  onFilterChange,
  onSortChange,
  onPageChange,
  onPageSizeChange,
  onExport,
  title = 'Audit Logs',
  description = 'View and filter audit log entries',
}: AuditLogModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      size="full"
      closeOnOverlayClick={false}
    >
      <div className="h-[calc(100vh-200px)] overflow-auto">
        <AdvancedAuditLogTable
          logs={logs}
          isLoading={isLoading}
          totalCount={totalCount}
          currentPage={currentPage}
          pageSize={pageSize}
          onFilterChange={onFilterChange}
          onSortChange={onSortChange}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          onExport={onExport}
          showFilters={true}
          showColumnToggle={true}
          showExport={true}
          showPagination={true}
        />
      </div>
    </Modal>
  );
}

