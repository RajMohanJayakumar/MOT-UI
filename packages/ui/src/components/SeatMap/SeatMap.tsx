'use client';

import { useMemo, useCallback, useState } from 'react';
import { clsx } from 'clsx';

// Simple cn utility
const cn = (...classes: (string | undefined | null | false)[]) => clsx(classes);

// ============================================
// Types
// ============================================

export type SeatStatus = 'available' | 'reserved' | 'sold' | 'blocked' | 'selected';

export interface Seat {
  id: number;
  row_label: string;
  col_number: number;
  status: SeatStatus;
  price_modifier?: number;
  price_modifier_type?: 'fixed' | 'percentage';
}

export interface SeatMapProps {
  seats: Seat[];
  selectedSeatIds: number[];
  onSeatSelect: (seatId: number) => void;
  onSeatDeselect: (seatId: number) => void;
  maxSelectable?: number;
  disabled?: boolean;
  showLegend?: boolean;
  showRowLabels?: boolean;
  showScreen?: boolean;
  screenLabel?: string;
  className?: string;
  seatSize?: 'sm' | 'md' | 'lg';
  basePrice?: number;
}

// ============================================
// Component
// ============================================

export function SeatMap({
  seats,
  selectedSeatIds,
  onSeatSelect,
  onSeatDeselect,
  maxSelectable = 10,
  disabled = false,
  showLegend = true,
  showRowLabels = true,
  showScreen = true,
  screenLabel = 'SCREEN',
  className,
  seatSize = 'md',
  basePrice,
}: SeatMapProps) {
  // Group seats by row
  const seatsByRow = useMemo(() => {
    const grouped: Record<string, Seat[]> = {};
    seats.forEach((seat) => {
      if (!grouped[seat.row_label]) {
        grouped[seat.row_label] = [];
      }
      grouped[seat.row_label].push(seat);
    });
    // Sort seats in each row by column number
    Object.keys(grouped).forEach((row) => {
      grouped[row].sort((a, b) => a.col_number - b.col_number);
    });
    return grouped;
  }, [seats]);

  // Get sorted row labels
  const rowLabels = useMemo(() => {
    return Object.keys(seatsByRow).sort();
  }, [seatsByRow]);

  // Get max columns for centering (used for future grid alignment)
  const maxCols = useMemo(() => {
    return Math.max(...Object.values(seatsByRow).map((row) => row.length), 0);
  }, [seatsByRow]);
  // Suppress unused variable warning - maxCols is reserved for future grid alignment
  void maxCols;

  const handleSeatClick = useCallback(
    (seat: Seat) => {
      if (disabled) return;
      if (seat.status === 'sold' || seat.status === 'blocked' || seat.status === 'reserved') {
        return;
      }
      const isSelected = selectedSeatIds.includes(seat.id);
      if (isSelected) {
        onSeatDeselect(seat.id);
      } else {
        if (selectedSeatIds.length >= maxSelectable) return;
        onSeatSelect(seat.id);
      }
    },
    [disabled, selectedSeatIds, maxSelectable, onSeatSelect, onSeatDeselect]
  );

  const getSeatPrice = useCallback(
    (seat: Seat) => {
      if (!basePrice) return null;
      if (!seat.price_modifier) return basePrice;
      if (seat.price_modifier_type === 'percentage') {
        return basePrice * (1 + seat.price_modifier / 100);
      }
      return basePrice + seat.price_modifier;
    },
    [basePrice]
  );

  const sizeClasses = {
    sm: 'w-6 h-6 text-[10px]',
    md: 'w-8 h-8 text-xs',
    lg: 'w-10 h-10 text-sm',
  };

  const gapClasses = {
    sm: 'gap-1',
    md: 'gap-1.5',
    lg: 'gap-2',
  };

  return (
    <div className={cn('flex flex-col items-center', className)}>
      {/* Screen */}
      {showScreen && (
        <div className="w-full max-w-lg mb-6">
          <div className="h-2 bg-gradient-to-b from-gray-300 to-gray-200 dark:from-gray-600 dark:to-gray-700 rounded-t-full" />
          <div className="text-center text-xs text-gray-500 dark:text-gray-400 mt-1 font-medium">
            {screenLabel}
          </div>
        </div>
      )}

      {/* Seat Grid */}
      <div className={cn('flex flex-col', gapClasses[seatSize])}>
        {rowLabels.map((rowLabel) => (
          <div key={rowLabel} className={cn('flex items-center', gapClasses[seatSize])}>
            {/* Row Label */}
            {showRowLabels && (
              <div className="w-6 text-center text-xs font-medium text-gray-500 dark:text-gray-400">
                {rowLabel}
              </div>
            )}
            {/* Seats */}
            <div className={cn('flex', gapClasses[seatSize])}>
              {seatsByRow[rowLabel].map((seat) => {
                const isSelected = selectedSeatIds.includes(seat.id);
                const effectiveStatus: SeatStatus = isSelected ? 'selected' : seat.status;
                return (
                  <SeatButton
                    key={seat.id}
                    seat={seat}
                    status={effectiveStatus}
                    onClick={() => handleSeatClick(seat)}
                    disabled={disabled || seat.status === 'sold' || seat.status === 'blocked' || seat.status === 'reserved'}
                    sizeClass={sizeClasses[seatSize]}
                    price={getSeatPrice(seat)}
                  />
                );
              })}
            </div>
            {/* Row Label (right side) */}
            {showRowLabels && (
              <div className="w-6 text-center text-xs font-medium text-gray-500 dark:text-gray-400">
                {rowLabel}
              </div>
            )}
          </div>
        ))}
      </div>
      {/* Legend */}
      {showLegend && (
        <div className="flex flex-wrap items-center justify-center gap-4 mt-6 text-xs">
          <LegendItem status="available" label="Available" />
          <LegendItem status="selected" label="Selected" />
          <LegendItem status="reserved" label="Reserved" />
          <LegendItem status="sold" label="Sold" />
          <LegendItem status="blocked" label="Blocked" />
        </div>
      )}

      {/* Selection Summary */}
      {selectedSeatIds.length > 0 && (
        <div className="mt-4 text-center">
          <span className="text-sm text-gray-600 dark:text-gray-300">
            Selected: {selectedSeatIds.length} seat{selectedSeatIds.length > 1 ? 's' : ''}
          </span>
          {maxSelectable && (
            <span className="text-sm text-gray-400 dark:text-gray-500 ml-2">
              (max {maxSelectable})
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================
// Seat Button Component
// ============================================

interface SeatButtonProps {
  seat: Seat;
  status: SeatStatus;
  onClick: () => void;
  disabled: boolean;
  sizeClass: string;
  price: number | null;
}

function SeatButton({ seat, status, onClick, disabled, sizeClass, price }: SeatButtonProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  const statusClasses: Record<SeatStatus, string> = {
    available: 'bg-green-100 border-green-400 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:border-green-600 dark:text-green-400',
    selected: 'bg-primary-500 border-primary-600 text-white',
    reserved: 'bg-yellow-100 border-yellow-400 text-yellow-700 dark:bg-yellow-900/30 dark:border-yellow-600 dark:text-yellow-400',
    sold: 'bg-gray-200 border-gray-400 text-gray-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-500',
    blocked: 'bg-red-100 border-red-400 text-red-700 dark:bg-red-900/30 dark:border-red-600 dark:text-red-400',
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className={cn(
          'rounded-t-lg border-2 flex items-center justify-center font-medium transition-all',
          sizeClass,
          statusClasses[status],
          disabled && status !== 'available' ? 'cursor-not-allowed' : 'cursor-pointer'
        )}
        aria-label={`Seat ${seat.row_label}${seat.col_number}`}
      >
        {seat.col_number}
      </button>
      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg whitespace-nowrap z-10">
          <div className="font-medium">{seat.row_label}{seat.col_number}</div>
          {price !== null && <div className="text-gray-300">₹{price.toFixed(0)}</div>}
          <div className="capitalize text-gray-400">{status}</div>
        </div>
      )}
    </div>
  );
}

// ============================================
// Legend Item Component
// ============================================

interface LegendItemProps {
  status: SeatStatus;
  label: string;
}

function LegendItem({ status, label }: LegendItemProps) {
  const statusColors: Record<SeatStatus, string> = {
    available: 'bg-green-100 border-green-400 dark:bg-green-900/30 dark:border-green-600',
    selected: 'bg-primary-500 border-primary-600',
    reserved: 'bg-yellow-100 border-yellow-400 dark:bg-yellow-900/30 dark:border-yellow-600',
    sold: 'bg-gray-200 border-gray-400 dark:bg-gray-700 dark:border-gray-600',
    blocked: 'bg-red-100 border-red-400 dark:bg-red-900/30 dark:border-red-600',
  };

  return (
    <div className="flex items-center gap-1.5">
      <div className={cn('w-4 h-4 rounded-t border-2', statusColors[status])} />
      <span className="text-gray-600 dark:text-gray-400">{label}</span>
    </div>
  );
}

