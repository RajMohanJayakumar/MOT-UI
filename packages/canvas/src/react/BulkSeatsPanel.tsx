'use client';

/**
 * @mot/canvas - BulkSeatsPanel Component
 * Panel for configuring and generating bulk objects
 */

import { useState, useCallback, useEffect } from 'react';
import { clsx } from 'clsx';
import type { CanvasObject, BulkSeatsConfig, BulkPattern } from '../core/types';
import { DEFAULT_BULK_SEATS_CONFIG } from '../core/defaults';
import { generateBulkObjects } from '../utils/bulkGenerators';

export interface BulkSeatsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onPreviewChange: (objects: CanvasObject[] | null) => void;
  onApply: (config: BulkSeatsConfig, originX: number, originY: number) => void;
  canvasWidth: number;
  canvasHeight: number;
}

const PATTERNS: { value: BulkPattern; label: string; icon: string }[] = [
  { value: 'GRID', label: 'Grid', icon: '⊞' },
  { value: 'LINE', label: 'Line', icon: '━' },
  { value: 'ARC', label: 'Arc', icon: '⌒' },
  { value: 'CURVED_ROW', label: 'Curved Row', icon: '⌢' },
];

export function BulkSeatsPanel({
  isOpen,
  onClose,
  onPreviewChange,
  onApply,
  canvasWidth,
  canvasHeight,
}: BulkSeatsPanelProps) {
  const [config, setConfig] = useState<BulkSeatsConfig>(DEFAULT_BULK_SEATS_CONFIG);
  const [originX, setOriginX] = useState(100);
  const [originY, setOriginY] = useState(100);

  // Update preview when config changes
  useEffect(() => {
    if (isOpen) {
      const preview = generateBulkObjects(config, originX, originY);
      onPreviewChange(preview);
    } else {
      onPreviewChange(null);
    }
  }, [isOpen, config, originX, originY, onPreviewChange]);

  const handleApply = useCallback(() => {
    onApply(config, originX, originY);
    onClose();
  }, [config, originX, originY, onApply, onClose]);

  const updateGridConfig = (key: string, value: number | string) => {
    setConfig(prev => ({
      ...prev,
      grid: { ...prev.grid, [key]: value },
    }));
  };

  const updateLineConfig = (key: string, value: number | string) => {
    setConfig(prev => ({
      ...prev,
      line: { ...prev.line, [key]: value },
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="absolute right-4 top-4 w-72 bg-white dark:bg-gray-900 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <h3 className="font-semibold text-gray-900 dark:text-white">Bulk Create</h3>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 text-xl">×</button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
        {/* Pattern Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Pattern</label>
          <div className="grid grid-cols-4 gap-2">
            {PATTERNS.map(({ value, label, icon }) => (
              <button
                key={value}
                onClick={() => setConfig(prev => ({ ...prev, pattern: value }))}
                className={clsx(
                  'p-2 rounded-lg border text-center transition-all',
                  config.pattern === value
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                )}
              >
                <div className="text-xl">{icon}</div>
                <div className="text-xs mt-1">{label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Origin */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Origin X</label>
            <input
              type="number"
              value={originX}
              onChange={e => setOriginX(Number(e.target.value))}
              className="w-full px-2 py-1.5 border rounded text-sm dark:bg-gray-800 dark:border-gray-700"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Origin Y</label>
            <input
              type="number"
              value={originY}
              onChange={e => setOriginY(Number(e.target.value))}
              className="w-full px-2 py-1.5 border rounded text-sm dark:bg-gray-800 dark:border-gray-700"
            />
          </div>
        </div>

        {/* Grid Config */}
        {config.pattern === 'GRID' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Rows</label>
                <input type="number" value={config.grid.rows} onChange={e => updateGridConfig('rows', Number(e.target.value))} min={1} max={20} className="w-full px-2 py-1.5 border rounded text-sm dark:bg-gray-800 dark:border-gray-700" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Columns</label>
                <input type="number" value={config.grid.cols} onChange={e => updateGridConfig('cols', Number(e.target.value))} min={1} max={20} className="w-full px-2 py-1.5 border rounded text-sm dark:bg-gray-800 dark:border-gray-700" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Spacing X</label>
                <input type="number" value={config.grid.spacingX} onChange={e => updateGridConfig('spacingX', Number(e.target.value))} min={20} className="w-full px-2 py-1.5 border rounded text-sm dark:bg-gray-800 dark:border-gray-700" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Spacing Y</label>
                <input type="number" value={config.grid.spacingY} onChange={e => updateGridConfig('spacingY', Number(e.target.value))} min={20} className="w-full px-2 py-1.5 border rounded text-sm dark:bg-gray-800 dark:border-gray-700" />
              </div>
            </div>
          </div>
        )}

        {/* Line Config */}
        {config.pattern === 'LINE' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Count</label>
                <input type="number" value={config.line.count} onChange={e => updateLineConfig('count', Number(e.target.value))} min={1} max={50} className="w-full px-2 py-1.5 border rounded text-sm dark:bg-gray-800 dark:border-gray-700" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Spacing</label>
                <input type="number" value={config.line.spacing} onChange={e => updateLineConfig('spacing', Number(e.target.value))} min={20} className="w-full px-2 py-1.5 border rounded text-sm dark:bg-gray-800 dark:border-gray-700" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Angle (degrees)</label>
              <input type="number" value={config.line.angle} onChange={e => updateLineConfig('angle', Number(e.target.value))} min={0} max={360} className="w-full px-2 py-1.5 border rounded text-sm dark:bg-gray-800 dark:border-gray-700" />
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex gap-2 px-4 py-3 border-t border-gray-200 dark:border-gray-700">
        <button onClick={onClose} className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">Cancel</button>
        <button onClick={handleApply} className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Apply</button>
      </div>
    </div>
  );
}

export default BulkSeatsPanel;

