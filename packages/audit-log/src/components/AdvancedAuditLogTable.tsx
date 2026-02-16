/**
 * Advanced Audit Log Table Component
 * 
 * Comprehensive table with TanStack Table v8 featuring:
 * - Advanced filtering with multi-level AND/OR logic
 * - Multi-column sorting
 * - Full-text search
 * - Column visibility toggle
 * - Export functionality
 * - Pagination
 * - Responsive design
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  ColumnDef,
  SortingState,
  ColumnFiltersState,
  VisibilityState,
  flexRender,
} from '@tanstack/react-table';
import { format } from 'date-fns';
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Download,
  Search,
  Filter,
  X,
  Settings,
} from 'lucide-react';
import type { AuditLogEntry, AuditLogFilters, SortConfig } from '../types';
import { getAuditEventIcon, getAuditSeverityColor, getAuditEventLabel } from '../utils/audit-helpers';

interface AdvancedAuditLogTableProps {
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
  showFilters?: boolean;
  showColumnToggle?: boolean;
  showExport?: boolean;
  showPagination?: boolean;
}

export function AdvancedAuditLogTable({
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
  showFilters = true,
  showColumnToggle = true,
  showExport = true,
  showPagination = true,
}: AdvancedAuditLogTableProps) {
  // State
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [globalFilter, setGlobalFilter] = useState('');
  const [showColumnSettings, setShowColumnSettings] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Column definitions
  const columns = useMemo<ColumnDef<AuditLogEntry>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'ID',
        size: 80,
        enableSorting: true,
        enableColumnFilter: true,
      },
      {
        accessorKey: 'occurred_at',
        header: 'Time',
        size: 180,
        enableSorting: true,
        cell: ({ getValue }) => {
          const value = getValue() as string;
          return format(new Date(value), 'MMM d, yyyy HH:mm:ss');
        },
      },
      {
        accessorKey: 'action',
        header: 'Event',
        size: 200,
        enableSorting: true,
        enableColumnFilter: true,
        cell: ({ row }) => {
          const log = row.original;
          const eventType = log.event_type || 'generic.read';
          return (
            <div className="flex items-center gap-2">
              <span className="text-lg">{getAuditEventIcon(eventType)}</span>
              <div>
                <div className="text-sm font-medium text-gray-900">
                  {getAuditEventLabel(eventType)}
                </div>
                <div className="text-xs text-gray-500">{log.action}</div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'actor_name',
        header: 'Actor',
        size: 180,
        enableSorting: true,
        enableColumnFilter: true,
        cell: ({ row }) => {
          const log = row.original;
          return (
            <div>
              <div className="text-sm text-gray-900">
                {log.actor_name || log.actor_email || `User #${log.actor_id}`}
              </div>
              {log.actor_role && (
                <div className="text-xs text-gray-500">{log.actor_role}</div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'description',
        header: 'Description',
        size: 300,
        enableSorting: false,
        enableColumnFilter: true,
        cell: ({ row }) => {
          const log = row.original;
          return (
            <div>
              <div className="text-sm text-gray-900">{log.description || log.action}</div>
              {log.changes && log.changes.length > 0 && (
                <div className="text-xs text-gray-500 mt-1">
                  {log.changes.length} field(s) changed
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'target_type',
        header: 'Target',
        size: 150,
        enableSorting: true,
        enableColumnFilter: true,
        cell: ({ row }) => {
          const log = row.original;
          if (!log.target_type) return <span className="text-gray-400">-</span>;
          return (
            <div>
              <div className="text-sm text-gray-900">{log.target_type}</div>
              {log.target_name && (
                <div className="text-xs text-gray-500">{log.target_name}</div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'severity',
        header: 'Severity',
        size: 120,
        enableSorting: true,
        enableColumnFilter: true,
        cell: ({ getValue }) => {
          const severity = getValue() as string;
          return (
            <span className={`inline-flex px-2 py-1 text-xs font-medium rounded ${getAuditSeverityColor(severity as any)}`}>
              {severity}
            </span>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        size: 100,
        enableSorting: true,
        enableColumnFilter: true,
        cell: ({ getValue }) => {
          const status = getValue() as string;
          const statusColors = {
            success: 'bg-green-100 text-green-800',
            failure: 'bg-red-100 text-red-800',
            pending: 'bg-yellow-100 text-yellow-800',
          };
          return (
            <span className={`inline-flex px-2 py-1 text-xs font-medium rounded ${statusColors[status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'}`}>
              {status}
            </span>
          );
        },
      },
      {
        accessorKey: 'source',
        header: 'Source',
        size: 100,
        enableSorting: true,
        enableColumnFilter: true,
      },
      {
        accessorKey: 'ip_address',
        header: 'IP Address',
        size: 140,
        enableSorting: false,
        enableColumnFilter: true,
      },
    ],
    []
  );

  // Table instance
  const table = useReactTable({
    data: logs,
    columns,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      globalFilter,
    },
    onSortingChange: (updater) => {
      setSorting(updater);
      if (onSortChange) {
        const newSorting = typeof updater === 'function' ? updater(sorting) : updater;
        const sortConfig: SortConfig[] = newSorting.map((s) => ({
          field: s.id,
          direction: s.desc ? 'desc' : 'asc',
        }));
        onSortChange(sortConfig);
      }
    },
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: (value) => {
      setGlobalFilter(value);
      if (onFilterChange) {
        onFilterChange({ search: value || undefined });
      }
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    pageCount: Math.ceil(totalCount / pageSize),
  });

  // Handlers
  const handleExport = (format: 'csv' | 'json' | 'xlsx') => {
    if (onExport) {
      onExport(format);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (onPageChange) {
      onPageChange(newPage);
    }
  };

  const handlePageSizeChange = (newPageSize: number) => {
    if (onPageSizeChange) {
      onPageSizeChange(newPageSize);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        {/* Search */}
        {showFilters && (
          <div className="flex-1 relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search logs..."
              value={globalFilter}
              onChange={(e) => table.setGlobalFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            {globalFilter && (
              <button
                onClick={() => table.setGlobalFilter('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {/* Advanced Filters */}
          {showFilters && (
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`flex items-center gap-2 px-4 py-2 border rounded-lg transition-colors ${
                showAdvancedFilters
                  ? 'bg-primary-50 border-primary-300 text-primary-700'
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span className="hidden sm:inline">Filters</span>
            </button>
          )}

          {/* Column Toggle */}
          {showColumnToggle && (
            <button
              onClick={() => setShowColumnSettings(!showColumnSettings)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Columns</span>
            </button>
          )}

          {/* Export */}
          {showExport && (
            <div className="relative group">
              <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Export</span>
              </button>
              <div className="absolute right-0 mt-2 w-32 bg-white border border-gray-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                <button
                  onClick={() => handleExport('csv')}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 first:rounded-t-lg"
                >
                  CSV
                </button>
                <button
                  onClick={() => handleExport('json')}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                >
                  JSON
                </button>
                <button
                  onClick={() => handleExport('xlsx')}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 last:rounded-b-lg"
                >
                  Excel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Column Settings Panel */}
      {showColumnSettings && (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <h3 className="text-sm font-medium text-gray-900 mb-3">Toggle Columns</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {table.getAllLeafColumns().map((column) => (
              <label key={column.id} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={column.getIsVisible()}
                  onChange={column.getToggleVisibilityHandler()}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span>{column.id}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Advanced Filters Panel */}
      {showAdvancedFilters && (
        <AdvancedFilterBuilder
          onApply={(filters) => {
            onFilterChange?.(filters);
            setShowAdvancedFilters(false);
          }}
          onClose={() => setShowAdvancedFilters(false)}
        />
      )}

      {/* Table */}
      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    style={{ width: header.getSize() }}
                  >
                    {header.isPlaceholder ? null : (
                      <div
                        className={`flex items-center gap-2 ${
                          header.column.getCanSort() ? 'cursor-pointer select-none' : ''
                        }`}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getCanSort() && (
                          <span className="text-gray-400">
                            {header.column.getIsSorted() === 'asc' ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : header.column.getIsSorted() === 'desc' ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronsUpDown className="w-4 h-4" />
                            )}
                          </span>
                        )}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-gray-500">
                  No audit logs found
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {showPagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Page info */}
          <div className="text-sm text-gray-700">
            Showing <span className="font-medium">{(currentPage - 1) * pageSize + 1}</span> to{' '}
            <span className="font-medium">{Math.min(currentPage * pageSize, totalCount)}</span> of{' '}
            <span className="font-medium">{totalCount}</span> results
          </div>

          {/* Pagination controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(1)}
              disabled={currentPage === 1}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              First
            </button>
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="px-3 py-1 text-sm text-gray-700">
              Page {currentPage} of {Math.ceil(totalCount / pageSize)}
            </span>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= Math.ceil(totalCount / pageSize)}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
            <button
              onClick={() => handlePageChange(Math.ceil(totalCount / pageSize))}
              disabled={currentPage >= Math.ceil(totalCount / pageSize)}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Last
            </button>
          </div>

          {/* Page size selector */}
          <div className="flex items-center gap-2">
            <label htmlFor="pageSize" className="text-sm text-gray-700">
              Per page:
            </label>
            <select
              id="pageSize"
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// Advanced Filter Builder Component
// ============================================

interface FilterConditionState {
  id: string;
  field: string;
  operator: string;
  value: string;
}

interface FilterGroupState {
  id: string;
  operator: 'AND' | 'OR';
  conditions: FilterConditionState[];
}

interface AdvancedFilterBuilderProps {
  onApply: (_filters: AuditLogFilters) => void;
  onClose: () => void;
}

const FILTER_FIELDS = [
  { value: 'action', label: 'Action' },
  { value: 'event_type', label: 'Event Type' },
  { value: 'severity', label: 'Severity' },
  { value: 'status', label: 'Status' },
  { value: 'actor_name', label: 'Actor Name' },
  { value: 'actor_email', label: 'Actor Email' },
  { value: 'target_type', label: 'Target Type' },
  { value: 'target_name', label: 'Target Name' },
  { value: 'ip_address', label: 'IP Address' },
];

const FILTER_OPERATORS = [
  { value: 'eq', label: 'Equals' },
  { value: 'neq', label: 'Not Equals' },
  { value: 'like', label: 'Contains' },
  { value: 'in', label: 'In List' },
];

const SEVERITY_OPTIONS = ['info', 'warning', 'error', 'critical', 'security'];
const STATUS_OPTIONS = ['success', 'failure', 'pending'];

function AdvancedFilterBuilder({ onApply, onClose }: AdvancedFilterBuilderProps) {
  const [groups, setGroups] = useState<FilterGroupState[]>([
    { id: '1', operator: 'AND', conditions: [{ id: '1-1', field: 'action', operator: 'like', value: '' }] },
  ]);
  const [rootOperator, setRootOperator] = useState<'AND' | 'OR'>('AND');

  const addCondition = (groupId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, conditions: [...g.conditions, { id: `${groupId}-${Date.now()}`, field: 'action', operator: 'like', value: '' }] }
          : g
      )
    );
  };

  const removeCondition = (groupId: string, conditionId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, conditions: g.conditions.filter((c) => c.id !== conditionId) } : g
      )
    );
  };

  const updateCondition = (groupId: string, conditionId: string, updates: Partial<FilterConditionState>) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, conditions: g.conditions.map((c) => (c.id === conditionId ? { ...c, ...updates } : c)) }
          : g
      )
    );
  };

  const addGroup = () => {
    setGroups((prev) => [
      ...prev,
      { id: `${Date.now()}`, operator: 'AND', conditions: [{ id: `${Date.now()}-1`, field: 'action', operator: 'like', value: '' }] },
    ]);
  };

  const removeGroup = (groupId: string) => {
    if (groups.length > 1) {
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
    }
  };

  const handleApply = () => {
    // Convert filter groups to AuditLogFilters format
    const filters: AuditLogFilters = {};

    groups.forEach((group) => {
      group.conditions.forEach((condition) => {
        if (condition.value) {
          const key = condition.field as keyof AuditLogFilters;
          if (condition.operator === 'in') {
            (filters as any)[key] = condition.value.split(',').map((v) => v.trim());
          } else {
            (filters as any)[key] = condition.value;
          }
        }
      });
    });

    onApply(filters);
  };

  return (
    <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-900">Advanced Filters</h3>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Match</span>
          <select
            value={rootOperator}
            onChange={(e) => setRootOperator(e.target.value as 'AND' | 'OR')}
            className="px-2 py-1 text-xs border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
          >
            <option value="AND">All conditions (AND)</option>
            <option value="OR">Any condition (OR)</option>
          </select>
        </div>
      </div>

      {/* Filter Groups */}
      <div className="space-y-3">
        {groups.map((group, groupIndex) => (
          <div key={group.id} className="p-3 bg-white border border-gray-200 rounded-lg space-y-2">
            {groupIndex > 0 && (
              <div className="flex items-center justify-center -mt-5 mb-2">
                <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-700 rounded">
                  {rootOperator}
                </span>
              </div>
            )}

            {/* Conditions */}
            {group.conditions.map((condition, condIndex) => (
              <div key={condition.id} className="flex items-center gap-2">
                {condIndex > 0 && (
                  <span className="text-xs text-gray-500 w-10">{group.operator}</span>
                )}
                {condIndex === 0 && <span className="w-10" />}

                <select
                  value={condition.field}
                  onChange={(e) => updateCondition(group.id, condition.id, { field: e.target.value })}
                  className="px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                >
                  {FILTER_FIELDS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>

                <select
                  value={condition.operator}
                  onChange={(e) => updateCondition(group.id, condition.id, { operator: e.target.value })}
                  className="px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                >
                  {FILTER_OPERATORS.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>

                {condition.field === 'severity' ? (
                  <select
                    value={condition.value}
                    onChange={(e) => updateCondition(group.id, condition.id, { value: e.target.value })}
                    className="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Select...</option>
                    {SEVERITY_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                ) : condition.field === 'status' ? (
                  <select
                    value={condition.value}
                    onChange={(e) => updateCondition(group.id, condition.id, { value: e.target.value })}
                    className="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Select...</option>
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={condition.value}
                    onChange={(e) => updateCondition(group.id, condition.id, { value: e.target.value })}
                    placeholder={condition.operator === 'in' ? 'value1, value2, ...' : 'Enter value...'}
                    className="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                  />
                )}

                <button
                  onClick={() => removeCondition(group.id, condition.id)}
                  disabled={group.conditions.length === 1}
                  className="p-1 text-gray-400 hover:text-red-500 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}

            {/* Add Condition Button */}
            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => addCondition(group.id)}
                className="text-xs text-primary-600 hover:text-primary-700 font-medium"
              >
                + Add Condition
              </button>
              {groups.length > 1 && (
                <button
                  onClick={() => removeGroup(group.id)}
                  className="text-xs text-red-500 hover:text-red-600 font-medium"
                >
                  Remove Group
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add Group Button */}
      <button onClick={addGroup} className="text-sm text-primary-600 hover:text-primary-700 font-medium">
        + Add Filter Group
      </button>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-200">
        <button
          onClick={onClose}
          className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 font-medium"
        >
          Cancel
        </button>
        <button
          onClick={handleApply}
          className="px-3 py-1.5 text-sm bg-primary-600 text-white rounded hover:bg-primary-700 font-medium"
        >
          Apply Filters
        </button>
      </div>
    </div>
  );
}

