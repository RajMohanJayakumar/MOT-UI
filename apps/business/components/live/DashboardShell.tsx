'use client';

/**
 * DashboardShell Component
 * Provides the shared header for the Live Dashboard with:
 * - Tab navigation (Active, Orders, Services)
 * - Stage chips with counts
 * - Search input
 * - Time range filter
 * - View mode toggle (Table/Board)
 * - Branch selector
 */

import { useState, useCallback, useMemo, memo } from 'react';
import {
  Search,
  LayoutGrid,
  Table2,
  Clock,
  X,
  ChevronDown,
  Map,
} from 'lucide-react';
import { cn } from '@mot/ui';
import type {
  DashboardFilters,
  StageCount,
  TimeRange,
} from '../../hooks/useLiveDashboard';

// ============================================
// Types
// ============================================

export interface DashboardShellProps {
  filters: DashboardFilters;
  countsByStage: StageCount[];
  totalItems: number;
  isLoading: boolean;
  onFiltersChange: (_filters: Partial<DashboardFilters>) => void;
  children: React.ReactNode;
}

// ============================================
// Sub-components
// ============================================

interface StageChipProps {
  stage: StageCount;
  selected: boolean;
  onClick: () => void;
}

const StageChip = memo(function StageChip({ stage, selected, onClick }: StageChipProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap flex-shrink-0',
        'border-2',
        selected
          ? 'border-blue-500 bg-blue-50 text-blue-700'
          : 'border-transparent hover:border-gray-300'
      )}
      style={{
        backgroundColor: selected ? undefined : stage.stageColor || '#F3F4F6',
      }}
    >
      <span>{stage.stageName}</span>
      <span className={cn(
        'px-1 sm:px-1.5 py-0.5 text-xs rounded-full',
        selected ? 'bg-blue-500 text-white' : 'bg-white/80 text-gray-700'
      )}>
        {stage.count}
      </span>
    </button>
  );
});

const TIME_RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: 'last2h', label: 'Last 2 hours' },
  { value: 'today', label: 'Today' },
  { value: 'shift', label: 'This shift' },
  { value: 'week', label: 'This week' },
  { value: 'all', label: 'All time' },
];

// ============================================
// Main Component
// ============================================

export function DashboardShell({
  filters,
  countsByStage,
  totalItems,
  isLoading: _isLoading,
  onFiltersChange,
  children,
}: DashboardShellProps) {
  // eslint-disable-next-line no-unused-vars
  const [_showFilters, _setShowFilters] = useState(false);
  const [searchValue, setSearchValue] = useState(filters.search);

  // Debounced search
  const handleSearchChange = useCallback((value: string) => {
    setSearchValue(value);
    // Debounce the actual filter update
    const timeoutId = setTimeout(() => {
      onFiltersChange({ search: value });
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [onFiltersChange]);

  // Toggle stage selection
  const toggleStage = useCallback((stageId: string) => {
    const currentStages = filters.stageIds || [];
    const newStages = currentStages.includes(stageId)
      ? currentStages.filter(id => id !== stageId)
      : [...currentStages, stageId];
    onFiltersChange({ stageIds: newStages });
  }, [filters.stageIds, onFiltersChange]);

  // Clear all stage filters
  const clearStageFilters = useCallback(() => {
    onFiltersChange({ stageIds: [] });
  }, [onFiltersChange]);

  // Active stages (non-final, non-cancelled)
  const activeStages = useMemo(() => {
    return countsByStage.filter(s => !s.isFinal && !s.isCancelled);
  }, [countsByStage]);

  // Final stages (completed, cancelled, etc.)
  const finalStages = useMemo(() => {
    return countsByStage.filter(s => s.isFinal || s.isCancelled);
  }, [countsByStage]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex-shrink-0 bg-white border-b border-gray-200">
        {/* Top row: Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end px-3 sm:px-4 py-2 sm:py-3 gap-2 sm:gap-0">
          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
            {/* Search */}
            <div className="relative flex-1 sm:flex-none min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                value={searchValue}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-9 pr-4 py-2 w-full sm:w-48 lg:w-64 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              {searchValue && (
                <button
                  onClick={() => handleSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Time Range - hidden on mobile, show icon only */}
            <div className="relative hidden sm:block">
              <select
                value={filters.timeRange}
                onChange={(e) => onFiltersChange({ timeRange: e.target.value as TimeRange })}
                className="appearance-none pl-8 pr-8 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white cursor-pointer"
              >
                {TIME_RANGE_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <Clock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            {/* Mobile Time Range - compact */}
            <div className="relative sm:hidden">
              <select
                value={filters.timeRange}
                onChange={(e) => onFiltersChange({ timeRange: e.target.value as TimeRange })}
                className="appearance-none pl-8 pr-2 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white cursor-pointer w-10"
              >
                {TIME_RANGE_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <Clock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            {/* View Toggle */}
            <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
              <button
                onClick={() => onFiltersChange({ viewMode: 'table' })}
                className={cn(
                  'p-2 transition-colors',
                  filters.viewMode === 'table'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100'
                )}
                title="Table View"
              >
                <Table2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => onFiltersChange({ viewMode: 'board' })}
                className={cn(
                  'p-2 transition-colors',
                  filters.viewMode === 'board'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100'
                )}
                title="Board View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => onFiltersChange({ viewMode: 'floor' })}
                className={cn(
                  'p-2 transition-colors',
                  filters.viewMode === 'floor'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100'
                )}
                title="Floor View"
              >
                <Map className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Stage Chips Row */}
        <div className="px-3 sm:px-4 py-2 border-t border-gray-100 bg-gray-50">
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {/* All chip */}
            <button
              onClick={clearStageFilters}
              className={cn(
                'flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap',
                'border-2',
                filters.stageIds.length === 0
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-transparent bg-gray-200 hover:border-gray-300'
              )}
            >
              <span>All</span>
              <span className={cn(
                'px-1 sm:px-1.5 py-0.5 text-xs rounded-full',
                filters.stageIds.length === 0 ? 'bg-blue-500 text-white' : 'bg-white/80 text-gray-700'
              )}>
                {totalItems}
              </span>
            </button>

            {/* Divider */}
            <div className="w-px h-5 sm:h-6 bg-gray-300 flex-shrink-0" />

            {/* Active stages */}
            {activeStages.map(stage => (
              <StageChip
                key={stage.stageId}
                stage={stage}
                selected={filters.stageIds.includes(stage.stageId)}
                onClick={() => toggleStage(stage.stageId)}
              />
            ))}

            {/* Divider before final stages */}
            {finalStages.length > 0 && (
              <>
                <div className="w-px h-5 sm:h-6 bg-gray-300 flex-shrink-0" />
                {finalStages.map(stage => (
                  <StageChip
                    key={stage.stageId}
                    stage={stage}
                    selected={filters.stageIds.includes(stage.stageId)}
                    onClick={() => toggleStage(stage.stageId)}
                  />
                ))}
              </>
            )}

            {/* Type filter for Active tab - hidden on mobile */}
            {filters.tab === 'active' && (
              <>
                <div className="flex-1 hidden sm:block" />
                <div className="hidden sm:flex items-center gap-1 border border-gray-300 rounded-lg overflow-hidden flex-shrink-0">
                  <button
                    onClick={() => onFiltersChange({ type: 'all' })}
                    className={cn(
                      'px-2 sm:px-3 py-1 text-xs font-medium transition-colors',
                      filters.type === 'all'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-600 hover:bg-gray-100'
                    )}
                  >
                    All
                  </button>
                  <button
                    onClick={() => onFiltersChange({ type: 'order' })}
                    className={cn(
                      'px-2 sm:px-3 py-1 text-xs font-medium transition-colors',
                      filters.type === 'order'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-600 hover:bg-gray-100'
                    )}
                  >
                    Orders
                  </button>
                  <button
                    onClick={() => onFiltersChange({ type: 'service' })}
                    className={cn(
                      'px-2 sm:px-3 py-1 text-xs font-medium transition-colors',
                      filters.type === 'service'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-600 hover:bg-gray-100'
                    )}
                  >
                    Services
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {children}
      </div>
    </div>
  );
}

