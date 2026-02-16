'use client';

import { useMemo, useCallback } from 'react';
import { clsx } from 'clsx';

// Simple cn utility
const cn = (...classes: (string | undefined | null | false)[]) => clsx(classes);

// ============================================
// Types
// ============================================

export type StationCellKind = 'seat' | 'table' | 'counter' | 'serviceArea';

export interface StationCell {
  id: string;
  label?: string;
  kind: StationCellKind;
  capacity?: number;
  isBlank?: boolean;
}

export interface StationSection {
  title?: string;
  color?: string;
  price?: number;
  cells: Record<string, StationCell[]>; // rowLabel -> cells
}

export type StationGridLayoutConfig = StationSection[];

export interface StationLayoutSelectProps {
  sections: StationGridLayoutConfig;
  selectedCellIds: string[];
  onSelectionChange: (cellIds: string[]) => void;
  maxSelections?: number;
  disabledCellIds?: string[];
  bookedCellIds?: string[];
  reservedCellIds?: string[];
  mode?: 'single' | 'multiple';
  showScreen?: boolean;
  showLegend?: boolean;
  showSelectedLabel?: boolean;
  legendTexts?: {
    available?: string;
    booked?: string;
    disabled?: string;
    reserved?: string;
    selected?: string;
  };
  className?: string;
}

// ============================================
// TheaterScreen Component
// ============================================

function TheaterScreen() {
  return (
    <div className="flex justify-center mb-6">
      <svg viewBox="0 0 600 60" className="w-full max-w-lg h-12">
        <path
          d="M 50 50 Q 300 10 550 50"
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

// ============================================
// Main Component
// ============================================

export function StationLayoutSelect({
  sections,
  selectedCellIds,
  onSelectionChange,
  maxSelections,
  disabledCellIds = [],
  bookedCellIds = [],
  reservedCellIds = [],
  mode = 'multiple',
  showScreen = false,
  showLegend = true,
  showSelectedLabel = true,
  legendTexts = {},
  className,
}: StationLayoutSelectProps) {
  const {
    available: availableText = 'Available',
    booked: bookedText = 'Booked',
    disabled: disabledText = 'Disabled',
    reserved: reservedText = 'Reserved',
    selected: selectedText = 'Selected',
  } = legendTexts;

  // Handle cell click
  const handleCellClick = useCallback(
    (cellId: string) => {
      if (disabledCellIds.includes(cellId) || bookedCellIds.includes(cellId) || reservedCellIds.includes(cellId)) {
        return;
      }

      if (mode === 'single') {
        if (selectedCellIds.includes(cellId)) {
          onSelectionChange([]);
        } else {
          onSelectionChange([cellId]);
        }
      } else {
        if (selectedCellIds.includes(cellId)) {
          onSelectionChange(selectedCellIds.filter((id) => id !== cellId));
        } else {
          if (maxSelections && selectedCellIds.length >= maxSelections) {
            return;
          }
          onSelectionChange([...selectedCellIds, cellId]);
        }
      }
    },
    [selectedCellIds, onSelectionChange, mode, maxSelections, disabledCellIds, bookedCellIds, reservedCellIds]
  );

  // Get cell status
  const getCellStatus = useCallback(
    (cellId: string): 'available' | 'booked' | 'disabled' | 'reserved' | 'selected' => {
      if (selectedCellIds.includes(cellId)) return 'selected';
      if (bookedCellIds.includes(cellId)) return 'booked';
      if (reservedCellIds.includes(cellId)) return 'reserved';
      if (disabledCellIds.includes(cellId)) return 'disabled';
      return 'available';
    },
    [selectedCellIds, bookedCellIds, reservedCellIds, disabledCellIds]
  );

  // Get selected labels for display
  const selectedLabels = useMemo(() => {
    const labels: string[] = [];
    sections.forEach((section) => {
      Object.values(section.cells).forEach((cells) => {
        cells.forEach((cell) => {
          if (selectedCellIds.includes(cell.id) && !cell.isBlank) {
            labels.push(cell.label || cell.id);
          }
        });
      });
    });
    return labels;
  }, [sections, selectedCellIds]);

  return (
    <div className={cn('flex flex-col items-center', className)}>
      {/* Screen */}
      {showScreen && <TheaterScreen />}

      {/* Sections */}
      <div className="flex flex-col gap-6 w-full">
        {sections.map((section, sectionIdx) => {
          const sectionColor = section.color || '#3b82f6';
          // Parse hex to RGB for lighter shade
          const hex = sectionColor.replace('#', '');
          const r = parseInt(hex.substring(0, 2), 16);
          const g = parseInt(hex.substring(2, 4), 16);
          const b = parseInt(hex.substring(4, 6), 16);
          const availableBg = `rgba(${r}, ${g}, ${b}, 0.25)`;
          const availableBorder = `rgba(${r}, ${g}, ${b}, 0.5)`;

          return (
            <div key={sectionIdx} className="flex flex-col items-center">
              {/* Section Title */}
              {section.title && (
                <div
                  className="text-center text-lg font-bold mb-3 flex items-center gap-2"
                  style={{ color: sectionColor }}
                >
                  <span>{section.title}</span>
                  {section.price !== undefined && (
                    <span className="text-sm font-normal opacity-70">₹{section.price}</span>
                  )}
                </div>
              )}

              {/* Rows */}
              <div className="flex flex-col gap-2">
                {Object.entries(section.cells).map(([rowLabel, cells]) => (
                  <div key={rowLabel} className="flex items-center gap-1.5">
                    {/* Row Label */}
                    <span
                      className="w-7 h-7 flex items-center justify-center text-sm font-bold flex-shrink-0"
                      style={{ color: sectionColor }}
                    >
                      {rowLabel}
                    </span>

                    {/* Cells */}
                    <div className="flex gap-1.5">
                      {cells.map((cell) => {
                        if (cell.isBlank) {
                          return <div key={cell.id} className="w-8 h-8 flex-shrink-0" />;
                        }

                        const status = getCellStatus(cell.id);
                        const isClickable = status === 'available' || status === 'selected';

                        let bgColor = availableBg;
                        let borderColor = availableBorder;
                        let textColor = '#fff';

                        if (status === 'selected') {
                          bgColor = sectionColor;
                          borderColor = sectionColor;
                        } else if (status === 'booked') {
                          bgColor = '#9ca3af';
                          borderColor = '#6b7280';
                        } else if (status === 'reserved') {
                          bgColor = '#fbbf24';
                          borderColor = '#f59e0b';
                        } else if (status === 'disabled') {
                          bgColor = '#374151';
                          borderColor = '#4b5563';
                          textColor = '#6b7280';
                        }

                        return (
                          <button
                            key={cell.id}
                            type="button"
                            onClick={() => handleCellClick(cell.id)}
                            disabled={!isClickable}
                            className={cn(
                              'w-8 h-8 flex items-center justify-center text-xs font-medium rounded flex-shrink-0 border-2 transition-all',
                              isClickable ? 'cursor-pointer hover:scale-105' : 'cursor-not-allowed'
                            )}
                            style={{
                              backgroundColor: bgColor,
                              borderColor: borderColor,
                              color: textColor,
                            }}
                            title={cell.label || cell.id}
                          >
                            {cell.label || cell.id.slice(-2)}
                          </button>
                        );
                      })}
                    </div>

                    {/* Row Label (right) */}
                    <span
                      className="w-7 h-7 flex items-center justify-center text-sm font-bold flex-shrink-0"
                      style={{ color: sectionColor }}
                    >
                      {rowLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      {showLegend && sections.length > 0 && (
        <div className="flex flex-wrap justify-center gap-4 mt-6 py-4 border-t border-gray-600">
          {sections.slice(0, 1).map((section, sectionIdx) => {
            const sectionColor = section.color || '#3b82f6';
            const hex = sectionColor.replace('#', '');
            const r = parseInt(hex.substring(0, 2), 16);
            const g = parseInt(hex.substring(2, 4), 16);
            const b = parseInt(hex.substring(4, 6), 16);
            const availableBg = `rgba(${r}, ${g}, ${b}, 0.25)`;
            const availableBorder = `rgba(${r}, ${g}, ${b}, 0.5)`;

            return (
              <div key={sectionIdx} className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-5 h-5 rounded border-2"
                    style={{ backgroundColor: availableBg, borderColor: availableBorder }}
                  />
                  <span className="text-xs text-gray-400">{availableText}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-5 h-5 rounded border-2"
                    style={{ backgroundColor: '#9ca3af', borderColor: '#6b7280' }}
                  />
                  <span className="text-xs text-gray-400">{bookedText}</span>
                </div>
                {reservedCellIds.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-5 h-5 rounded border-2"
                      style={{ backgroundColor: '#fbbf24', borderColor: '#f59e0b' }}
                    />
                    <span className="text-xs text-gray-400">{reservedText}</span>
                  </div>
                )}
                {disabledCellIds.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-5 h-5 rounded border-2"
                      style={{ backgroundColor: '#374151', borderColor: '#4b5563' }}
                    />
                    <span className="text-xs text-gray-400">{disabledText}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-5 h-5 rounded border-2"
                    style={{ backgroundColor: sectionColor, borderColor: sectionColor }}
                  />
                  <span className="text-xs text-gray-400">{selectedText}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Label */}
      {showSelectedLabel && selectedLabels.length > 0 && (
        <div className="mt-4 text-center">
          <span className="text-sm text-gray-300">
            Selected: {selectedLabels.join(', ')}
          </span>
          {maxSelections && (
            <span className="text-sm text-gray-500 ml-2">
              ({selectedLabels.length}/{maxSelections})
            </span>
          )}
        </div>
      )}
    </div>
  );
}

