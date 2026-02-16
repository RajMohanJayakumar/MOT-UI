'use client';

/**
 * DashboardTableView Component
 * Virtualized table view for displaying work items efficiently.
 * Handles 100s/1000s of items with smooth scrolling.
 */

import { useCallback, useRef, useState, useEffect, memo } from 'react';
import { FixedSizeList as List } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import {
  ShoppingBag,
  Users,
  Clock,
  Phone,
  User,
  ChevronRight,
  Check,
  Play,
  AlertCircle,
  MoreHorizontal,
  Eye,
  Printer,
  XCircle,
} from 'lucide-react';
import { cn } from '@mot/ui';
import type { WorkItem, StageDefinition } from '../../hooks/useLiveDashboard';

// ============================================
// Types
// ============================================

export interface DashboardTableViewProps {
  items: WorkItem[];
  stages: StageDefinition[];
  isLoading: boolean;
  onItemClick?: (_item: WorkItem) => void;
  onStageChange: (_item: WorkItem, _newStageId: string) => void;
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (_page: number) => void;
  onPageSizeChange: (_size: number) => void;
}

// ============================================
// Constants
// ============================================

const ROW_HEIGHT = 64;
const PAGE_SIZE_OPTIONS = [25, 50, 100, 200];

// ============================================
// Helper Functions
// ============================================

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
  return date.toLocaleDateString();
}

function formatCurrency(amount?: number): string {
  if (amount === undefined || amount === null) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
  }).format(amount);
}

/**
 * Get button color classes based on stage action type
 */
function getActionButtonColors(stageId: string): { bg: string; hover: string } {
  switch (stageId) {
    case 'completed':
    case 'done':
    case 'ready':
      return { bg: 'bg-green-600', hover: 'hover:bg-green-700' };
    case 'serving':
    case 'in_progress':
    case 'preparing':
    case 'started':
      return { bg: 'bg-blue-600', hover: 'hover:bg-blue-700' };
    case 'cancelled':
    case 'rejected':
      return { bg: 'bg-red-600', hover: 'hover:bg-red-700' };
    case 'waiting':
    case 'pending':
    case 'on_hold':
      return { bg: 'bg-amber-600', hover: 'hover:bg-amber-700' };
    default:
      return { bg: 'bg-primary-600', hover: 'hover:bg-primary-700' };
  }
}

// ============================================
// Sub-components
// ============================================

interface TableRowProps {
  item: WorkItem;
  stages: StageDefinition[];
  style: React.CSSProperties;
  onItemClick?: (_item: WorkItem) => void;
  onStageChange: (_item: WorkItem, _newStageId: string) => void;
}

const TableRow = memo(function TableRow({ item, stages, style, onItemClick, onStageChange }: TableRowProps) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const currentStage = stages.find(s => s.id === item.stageId);
  const nextStages = currentStage?.nextStages || [];

  // Close menu when clicking outside
  useEffect(() => {
    if (!showMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    // Delay adding listener to prevent immediate close
    const timer = setTimeout(() => {
      document.addEventListener('click', handleClickOutside);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('click', handleClickOutside);
    };
  }, [showMenu]);

  const handleQuickAction = useCallback((e: React.MouseEvent, nextStageId: string) => {
    e.stopPropagation();
    onStageChange(item, nextStageId);
  }, [item, onStageChange]);

  const handleMenuToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu(!showMenu);
  };

  return (
    <div
      style={style}
      className={cn(
        'border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors',
        item.type === 'order' ? 'bg-white' : 'bg-blue-50/30'
      )}
      onClick={() => onItemClick?.(item)}
    >
      {/* Desktop Row Layout */}
      <div className="hidden md:flex items-center px-4 h-full">
        {/* Type Icon + Code */}
        <div className="flex items-center gap-3 w-32 flex-shrink-0">
          <div className={cn(
            'w-8 h-8 rounded-full flex items-center justify-center',
            item.type === 'order' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'
          )}>
            {item.type === 'order' ? <ShoppingBag className="w-4 h-4" /> : <Users className="w-4 h-4" />}
          </div>
          <div>
            <div className="font-medium text-sm text-gray-900">{item.code}</div>
            <div className="text-xs text-gray-500 capitalize">{item.type}</div>
          </div>
        </div>

        {/* Customer */}
        <div className="flex items-center gap-2 w-48 flex-shrink-0">
          <User className="w-4 h-4 text-gray-400" />
          <div className="truncate">
            <div className="text-sm text-gray-900 truncate">{item.customerName || 'Walk-in'}</div>
            {item.customerPhone && (
              <div className="text-xs text-gray-500 flex items-center gap-1">
                <Phone className="w-3 h-3" />
                {item.customerPhone}
              </div>
            )}
          </div>
        </div>

        {/* Stage Badge */}
        <div className="w-32 flex-shrink-0">
          <span
            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium"
            style={{ backgroundColor: currentStage?.color || '#F3F4F6' }}
          >
            {item.stageName}
          </span>
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          {item.type === 'order' ? (
            <div className="flex items-center gap-4 text-sm">
              <span className="text-gray-600">{item.itemsCount || 0} items</span>
              <span className="font-medium text-gray-900">{formatCurrency(item.totalAmount)}</span>
              {item.orderType && (
                <span className="px-2 py-0.5 bg-gray-100 rounded text-xs text-gray-600 capitalize">
                  {item.orderType}
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-4 text-sm">
              {item.partySize && <span className="text-gray-600">{item.partySize} people</span>}
              {item.estimatedWaitTime && (
                <span className="text-gray-600">~{item.estimatedWaitTime} min wait</span>
              )}
            </div>
          )}
        </div>

        {/* Time */}
        <div className="w-24 flex-shrink-0 text-right">
          <div className="flex items-center justify-end gap-1 text-sm text-gray-500">
            <Clock className="w-3 h-3" />
            {formatTime(item.createdAt)}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="w-32 flex-shrink-0 flex items-center justify-end gap-1">
          {nextStages.length > 0 && (() => {
            const colors = getActionButtonColors(nextStages[0].id);
            return (
              <button
                onClick={(e) => handleQuickAction(e, nextStages[0].id)}
                className={cn(
                  "flex items-center gap-1 px-3 py-1.5 text-white text-xs font-medium rounded-lg transition-colors",
                  colors.bg, colors.hover
                )}
              >
                {nextStages[0].id === 'completed' ? (
                  <Check className="w-3 h-3" />
                ) : nextStages[0].id === 'serving' ? (
                  <Play className="w-3 h-3" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
                {nextStages[0].label}
              </button>
            );
          })()}
          <div className="relative" ref={menuRef}>
            <button
              onClick={handleMenuToggle}
              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                <button
                  onClick={(e) => { e.stopPropagation(); onItemClick?.(item); setShowMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  View Details
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Print
                </button>
                {nextStages.map(ns => (
                  <button
                    key={ns.id}
                    onClick={(e) => { handleQuickAction(e, ns.id); setShowMenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                  >
                    <ChevronRight className="w-4 h-4" />
                    {ns.label}
                  </button>
                ))}
                <hr className="my-1 border-gray-200" />
                <button
                  onClick={(e) => { e.stopPropagation(); onStageChange(item, 'cancelled'); setShowMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                >
                  <XCircle className="w-4 h-4" />
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Card Layout */}
      <div className="md:hidden p-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <div className={cn(
              'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0',
              item.type === 'order' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'
            )}>
              {item.type === 'order' ? <ShoppingBag className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
            </div>
            <div>
              <div className="font-medium text-sm text-gray-900">{item.code}</div>
              <div className="text-xs text-gray-500">{item.customerName || 'Walk-in'}</div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <span
              className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
              style={{ backgroundColor: currentStage?.color || '#F3F4F6' }}
            >
              {item.stageName}
            </span>
            <div className="relative" ref={menuRef}>
              <button
                onClick={handleMenuToggle}
                className="p-1 text-gray-400 hover:text-gray-600"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {showMenu && (
                <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                  <button
                    onClick={(e) => { e.stopPropagation(); onItemClick?.(item); setShowMenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    View Details
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setShowMenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    Print
                  </button>
                  {nextStages.map(ns => (
                    <button
                      key={ns.id}
                      onClick={(e) => { handleQuickAction(e, ns.id); setShowMenu(false); }}
                      className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                    >
                      <ChevronRight className="w-4 h-4" />
                      {ns.label}
                    </button>
                  ))}
                  <hr className="my-1 border-gray-200" />
                  <button
                    onClick={(e) => { e.stopPropagation(); onStageChange(item, 'cancelled'); setShowMenu(false); }}
                    className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="text-xs text-gray-500">
            {item.type === 'order' ? (
              <span>{item.itemsCount || 0} items • {formatCurrency(item.totalAmount)}</span>
            ) : (
              <span>{item.partySize ? `${item.partySize} people` : 'Service'}</span>
            )}
            <span className="mx-1">•</span>
            <span>{formatTime(item.createdAt)}</span>
          </div>
          {nextStages.length > 0 && (() => {
            const colors = getActionButtonColors(nextStages[0].id);
            return (
              <button
                onClick={(e) => handleQuickAction(e, nextStages[0].id)}
                className={cn(
                  "flex items-center gap-1 px-2 py-1 text-white text-xs font-medium rounded transition-colors",
                  colors.bg, colors.hover
                )}
              >
                {nextStages[0].id === 'completed' ? (
                  <Check className="w-3 h-3" />
                ) : nextStages[0].id === 'serving' ? (
                  <Play className="w-3 h-3" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
                {nextStages[0].label}
              </button>
            );
          })()}
        </div>
      </div>
    </div>
  );
});

// ============================================
// Table Header
// ============================================

const TableHeader = memo(function TableHeader() {
  return (
    <div className="hidden md:flex items-center px-4 py-3 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500 uppercase tracking-wider">
      <div className="w-32 flex-shrink-0">Code</div>
      <div className="w-48 flex-shrink-0">Customer</div>
      <div className="w-32 flex-shrink-0">Stage</div>
      <div className="flex-1">Details</div>
      <div className="w-24 flex-shrink-0 text-right">Time</div>
      <div className="w-32 flex-shrink-0 text-right">Actions</div>
    </div>
  );
});

// ============================================
// Pagination
// ============================================

interface PaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (_page: number) => void;
  onPageSizeChange: (_size: number) => void;
}

const Pagination = memo(function Pagination({ page, pageSize, totalItems, totalPages, onPageChange, onPageSizeChange }: PaginationProps) {
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between px-3 sm:px-4 py-2 sm:py-3 bg-white border-t border-gray-200 gap-2 sm:gap-0">
      {/* Mobile: Compact info */}
      <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto justify-between sm:justify-start">
        <span className="text-xs sm:text-sm text-gray-600">
          <span className="hidden sm:inline">Showing </span>{startItem}-{endItem} of {totalItems}
        </span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="text-xs sm:text-sm border border-gray-300 rounded-lg px-1.5 sm:px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {PAGE_SIZE_OPTIONS.map(size => (
            <option key={size} value={size}>{size}</option>
          ))}
        </select>
      </div>
      {/* Pagination buttons */}
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          onClick={() => onPageChange(1)}
          disabled={page === 1}
          className="hidden sm:block px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
        >
          First
        </button>
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className="px-2 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
        >
          Prev
        </button>
        <span className="px-2 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm">
          {page}/{totalPages}
        </span>
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="px-2 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
        >
          Next
        </button>
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={page >= totalPages}
          className="hidden sm:block px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
        >
          Last
        </button>
      </div>
    </div>
  );
});

// ============================================
// Main Component
// ============================================

export function DashboardTableView({
  items,
  stages,
  isLoading,
  onItemClick,
  onStageChange,
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
}: DashboardTableViewProps) {
  const listRef = useRef<List>(null);

  // Debug: Log received props
  console.log('[DashboardTableView] items:', items.length, 'isLoading:', isLoading, 'totalItems:', totalItems);

  // Row renderer for virtualized list
  const Row = useCallback(({ index, style }: { index: number; style: React.CSSProperties }) => {
    const item = items[index];
    if (!item) return null;

    return (
      <TableRow
        item={item}
        stages={stages}
        style={style}
        onItemClick={onItemClick}
        onStageChange={onStageChange}
      />
    );
  }, [items, stages, onItemClick, onStageChange]);

  if (isLoading && items.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gray-500">Loading items...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No items found</p>
          <p className="text-gray-400 text-sm mt-1">Try adjusting your filters or time range</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <TableHeader />
      <div className="flex-1">
        <AutoSizer>
          {({ height, width }) => (
            <List
              ref={listRef}
              height={height}
              width={width}
              itemCount={items.length}
              itemSize={ROW_HEIGHT}
              overscanCount={10}
            >
              {Row}
            </List>
          )}
        </AutoSizer>
      </div>
      <Pagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
}

