'use client';

/**
 * DashboardBoardView Component
 * Kanban-style board view with columns per stage.
 * Supports drag-and-drop for stage transitions.
 */

import { useCallback, useMemo, useRef, memo } from 'react';
import { FixedSizeList as List } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import {
  ShoppingBag,
  Users,
  Clock,
  User,
  ChevronRight,
  Check,
  Play,
} from 'lucide-react';
import { cn } from '@mot/ui';
import type { WorkItem, StageDefinition, StageCount } from '../../hooks/useLiveDashboard';

// ============================================
// Types
// ============================================

export interface DashboardBoardViewProps {
  items: WorkItem[];
  stages: StageDefinition[];
  countsByStage: StageCount[];
  isLoading: boolean;
  onItemClick?: (_item: WorkItem) => void;
  onStageChange: (_item: WorkItem, _newStageId: string) => void;
}

// ============================================
// Constants
// ============================================

const CARD_HEIGHT = 120;
const COLUMN_MIN_WIDTH = 260;
const COLUMN_MOBILE_WIDTH = 280;

// ============================================
// Helper Functions
// ============================================

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m`;
  if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h`;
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

// ============================================
// Card Component
// ============================================

interface ItemCardProps {
  item: WorkItem;
  stages: StageDefinition[];
  onItemClick?: (_item: WorkItem) => void;
  onStageChange: (_item: WorkItem, _newStageId: string) => void;
}

const ItemCard = memo(function ItemCard({ item, stages, onItemClick, onStageChange }: ItemCardProps) {
  const currentStage = stages.find(s => s.id === item.stageId);
  const nextStages = currentStage?.nextStages || [];

  const handleQuickAction = useCallback((e: React.MouseEvent, nextStageId: string) => {
    e.stopPropagation();
    onStageChange(item, nextStageId);
  }, [item, onStageChange]);

  return (
    <div
      className={cn(
        'bg-white rounded-lg border border-gray-200 p-2.5 sm:p-3 mx-1.5 sm:mx-2 mb-1.5 sm:mb-2 cursor-pointer',
        'hover:shadow-md hover:border-gray-300 transition-all',
        item.type === 'order' ? 'border-l-4 border-l-orange-400' : 'border-l-4 border-l-blue-400'
      )}
      onClick={() => onItemClick?.(item)}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-1.5 sm:mb-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className={cn(
            'w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center',
            item.type === 'order' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'
          )}>
            {item.type === 'order' ? <ShoppingBag className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> : <Users className="w-2.5 h-2.5 sm:w-3 sm:h-3" />}
          </div>
          <span className="font-medium text-xs sm:text-sm text-gray-900">{item.code}</span>
        </div>
        <div className="flex items-center gap-1 text-[10px] sm:text-xs text-gray-500">
          <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
          {formatTime(item.createdAt)}
        </div>
      </div>

      {/* Customer */}
      <div className="flex items-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-2 text-xs sm:text-sm">
        <User className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-gray-400 flex-shrink-0" />
        <span className="text-gray-700 truncate">{item.customerName || 'Walk-in'}</span>
        {item.customerPhone && (
          <span className="text-gray-400 text-[10px] sm:text-xs hidden sm:inline">• {item.customerPhone}</span>
        )}
      </div>

      {/* Details */}
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] sm:text-xs text-gray-500 truncate">
          {item.type === 'order' ? (
            <span>{item.itemsCount || 0} items • {formatCurrency(item.totalAmount)}</span>
          ) : (
            <span>{item.partySize ? `${item.partySize} people` : 'Service'}</span>
          )}
        </div>

        {/* Quick Action */}
        {nextStages.length > 0 && (
          <button
            onClick={(e) => handleQuickAction(e, nextStages[0].id)}
            className="flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2 py-0.5 sm:py-1 bg-blue-600 text-white text-[10px] sm:text-xs font-medium rounded hover:bg-blue-700 transition-colors flex-shrink-0"
          >
            {nextStages[0].id === 'completed' ? (
              <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
            ) : nextStages[0].id === 'serving' ? (
              <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
            ) : (
              <ChevronRight className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
            )}
            <span className="hidden sm:inline">{nextStages[0].label}</span>
          </button>
        )}
      </div>
    </div>
  );
});

// ============================================
// Column Component
// ============================================

interface StageColumnProps {
  stage: StageDefinition;
  items: WorkItem[];
  count: number;
  stages: StageDefinition[];
  onItemClick?: (_item: WorkItem) => void;
  onStageChange: (_item: WorkItem, _newStageId: string) => void;
}

const StageColumn = memo(function StageColumn({ stage, items, count, stages, onItemClick, onStageChange }: StageColumnProps) {
  const listRef = useRef<List>(null);

  // Row renderer for virtualized list
  const Row = useCallback(({ index, style }: { index: number; style: React.CSSProperties }) => {
    const item = items[index];
    if (!item) return null;

    return (
      <div style={style}>
        <ItemCard
          item={item}
          stages={stages}
          onItemClick={onItemClick}
          onStageChange={onStageChange}
        />
      </div>
    );
  }, [items, stages, onItemClick, onStageChange]);

  return (
    <div
      className="flex flex-col h-full bg-gray-50 rounded-lg border border-gray-200 flex-shrink-0"
      style={{ width: COLUMN_MOBILE_WIDTH, minWidth: COLUMN_MIN_WIDTH, maxWidth: 360 }}
    >
      {/* Column Header */}
      <div
        className="flex items-center justify-between px-2 sm:px-3 py-1.5 sm:py-2 border-b border-gray-200 rounded-t-lg"
        style={{ backgroundColor: stage.color }}
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="font-medium text-xs sm:text-sm text-gray-800">{stage.name}</span>
        </div>
        <span className="px-1.5 sm:px-2 py-0.5 bg-white/80 rounded-full text-[10px] sm:text-xs font-medium text-gray-700">
          {count}
        </span>
      </div>

      {/* Column Content */}
      <div className="flex-1 py-1 sm:py-2 overflow-hidden">
        {items.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-xs sm:text-sm">
            No items
          </div>
        ) : (
          <AutoSizer>
            {({ height, width }) => (
              <List
                ref={listRef}
                height={height}
                width={width}
                itemCount={items.length}
                itemSize={CARD_HEIGHT}
                overscanCount={5}
              >
                {Row}
              </List>
            )}
          </AutoSizer>
        )}
      </div>
    </div>
  );
});

// ============================================
// Main Component
// ============================================

export function DashboardBoardView({
  items,
  stages,
  countsByStage,
  isLoading,
  onItemClick,
  onStageChange,
}: DashboardBoardViewProps) {
  // Group items by stage
  const itemsByStage = useMemo(() => {
    const grouped: Record<string, WorkItem[]> = {};
    stages.forEach(stage => {
      grouped[stage.id] = [];
    });
    items.forEach(item => {
      if (grouped[item.stageId]) {
        grouped[item.stageId].push(item);
      }
    });
    return grouped;
  }, [items, stages]);

  // Get count for each stage
  const getStageCount = useCallback((stageId: string) => {
    const stageCount = countsByStage.find(c => c.stageId === stageId);
    return stageCount?.count || itemsByStage[stageId]?.length || 0;
  }, [countsByStage, itemsByStage]);

  // Filter to only show active stages (non-final, non-cancelled) in board view
  const activeStages = useMemo(() => {
    return stages.filter(s => !s.isFinal && !s.isCancelled);
  }, [stages]);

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

  return (
    <div className="flex gap-2 sm:gap-4 p-2 sm:p-4 h-full overflow-x-auto snap-x snap-mandatory sm:snap-none">
      {activeStages.map(stage => (
        <div key={stage.id} className="snap-start">
          <StageColumn
            stage={stage}
            items={itemsByStage[stage.id] || []}
            count={getStageCount(stage.id)}
            stages={stages}
            onItemClick={onItemClick}
            onStageChange={onStageChange}
          />
        </div>
      ))}
    </div>
  );
}

