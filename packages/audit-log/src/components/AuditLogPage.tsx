/**
 * Audit Log Page Component
 * 
 * Full-page view for audit logs with comprehensive filtering and analytics
 */

'use client';

import React from 'react';
import { AdvancedAuditLogTable } from './AdvancedAuditLogTable';
import type { AuditLogEntry, AuditLogFilters, SortConfig, AuditLogStats } from '../types';

interface AuditLogPageProps {
  logs: AuditLogEntry[];
  stats?: AuditLogStats;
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
  showStats?: boolean;
}

export function AuditLogPage({
  logs,
  stats,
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
  description = 'Track and monitor all system activities',
  showStats = true,
}: AuditLogPageProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
          <p className="mt-2 text-sm text-gray-600">{description}</p>
        </div>

        {/* Stats */}
        {showStats && stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {/* Total Events */}
            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="text-sm font-medium text-gray-500">Total Events</div>
              <div className="mt-2 text-3xl font-bold text-gray-900">
                {stats.total_events.toLocaleString()}
              </div>
            </div>

            {/* By Severity */}
            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="text-sm font-medium text-gray-500">By Severity</div>
              <div className="mt-2 space-y-1">
                {Object.entries(stats.by_severity).map(([severity, count]) => (
                  <div key={severity} className="flex items-center justify-between text-sm">
                    <span className="capitalize text-gray-600">{severity}</span>
                    <span className="font-semibold text-gray-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* By Status */}
            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="text-sm font-medium text-gray-500">By Status</div>
              <div className="mt-2 space-y-1">
                {Object.entries(stats.by_status).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between text-sm">
                    <span className="capitalize text-gray-600">{status}</span>
                    <span className="font-semibold text-gray-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Actors */}
            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="text-sm font-medium text-gray-500">Top Actors</div>
              <div className="mt-2 space-y-1">
                {stats.by_actor.slice(0, 3).map((actor) => (
                  <div key={actor.actor_id} className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 truncate">
                      {actor.actor_name || `User #${actor.actor_id}`}
                    </span>
                    <span className="font-semibold text-gray-900">{actor.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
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
      </div>
    </div>
  );
}

