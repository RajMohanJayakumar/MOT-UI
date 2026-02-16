/**
 * Admin Audit Logs Page
 * 
 * Comprehensive audit log viewer with filtering, sorting, and export capabilities
 */

'use client';

import { useState, useEffect } from 'react';
import { FileText } from 'lucide-react';
import { 
  AdvancedAuditLogTable, 
  useAuditLogs,
  useExportAuditLogs,
  type AuditLogFilters,
  type SortConfig,
} from '@mot/audit-log';
import { useLogAction } from '@mot/audit-log';

export default function AuditLogsPage() {
  const [filters, setFilters] = useState<AuditLogFilters>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortConfig, setSortConfig] = useState<SortConfig[]>([]);

  const logAction = useLogAction();
  const exportMutation = useExportAuditLogs();

  // Fetch audit logs
  const { data, isLoading } = useAuditLogs({
    ...filters,
    page,
    page_size: pageSize,
    sort_by: sortConfig.length > 0 ? sortConfig[0].field : undefined,
    sort_direction: sortConfig.length > 0 ? sortConfig[0].direction : undefined,
  });

  const logs = data?.data || [];
  const totalCount = data?.total || 0;

  // Log page view
  useEffect(() => {
    logAction({
      event_type: 'generic.read',
      severity: 'info',
      action: 'Viewed admin audit logs',
      target_type: 'audit_logs',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (newFilters: AuditLogFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
    setPage(1); // Reset to first page on filter change
  };

  const handleSortChange = (newSort: SortConfig[]) => {
    setSortConfig(newSort);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setPage(1);
  };

  const handleExport = async (format: 'csv' | 'json' | 'xlsx') => {
    try {
      await exportMutation.mutateAsync({ filters, format });
      logAction({
        event_type: 'generic.read',
        severity: 'info',
        action: `Exported audit logs as ${format.toUpperCase()}`,
        target_type: 'audit_logs',
        metadata: { format, filters },
      });
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:px-6 sm:py-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 text-white shadow-sm shadow-black/20">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-text">Audit Logs</h1>
              <p className="text-text-muted mt-1">Monitor all system activities</p>
            </div>
          </div>
        </div>

        {/* Audit Log Table */}
        <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
          <AdvancedAuditLogTable
            logs={logs}
            isLoading={isLoading}
            totalCount={totalCount}
            currentPage={page}
            pageSize={pageSize}
            onFilterChange={handleFilterChange}
            onSortChange={handleSortChange}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            onExport={handleExport}
            showFilters={true}
            showColumnToggle={true}
            showExport={true}
            showPagination={true}
          />
        </div>
      </div>
    </div>
  );
}

