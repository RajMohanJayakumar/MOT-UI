'use client';

/**
 * Bulk Seats Panel
 * UI for configuring and creating bulk seats/tables in various patterns
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import { 
  Grid3X3, 
  Minus, 
  Circle as CircleIcon, 
  Square, 
  RectangleHorizontal,
  RotateCw,
  X,
  Check,
  Eye,
  Table2,
  Armchair,
} from 'lucide-react';
import { cn } from '@mot/ui';
import type { 
  BulkSeatsConfig, 
  BulkPattern, 
  CanvasObjectShape,
  CanvasObject,
} from './types';
import { defaultBulkSeatsConfig, defaultGridConfig, defaultLineConfig, defaultArcConfig, generateBulkSeats } from './bulkGenerators';

interface BulkSeatsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onPreviewChange: (_objects: CanvasObject[] | null) => void;
  onApply: (_config: BulkSeatsConfig, _originX: number, _originY: number) => void;
  canvasWidth: number;
  canvasHeight: number;
}

const PATTERN_OPTIONS: { value: BulkPattern; label: string; icon: React.ReactNode }[] = [
  { value: 'GRID', label: 'Grid', icon: <Grid3X3 className="w-4 h-4" /> },
  { value: 'LINE', label: 'Line', icon: <Minus className="w-4 h-4" /> },
  { value: 'ARC', label: 'Arc', icon: <RotateCw className="w-4 h-4" /> },
  { value: 'CURVED_ROW', label: 'Curved Rows', icon: <RotateCw className="w-4 h-4" /> },
];

const SHAPE_OPTIONS: { value: CanvasObjectShape; label: string; icon: React.ReactNode }[] = [
  { value: 'CIRCLE', label: 'Circle', icon: <CircleIcon className="w-4 h-4" /> },
  { value: 'RECTANGLE', label: 'Rectangle', icon: <RectangleHorizontal className="w-4 h-4" /> },
  { value: 'ELLIPSE', label: 'Ellipse', icon: <Square className="w-4 h-4" /> },
];

const OBJECT_TYPE_OPTIONS = [
  { value: 'SEAT' as const, label: 'Seats', icon: <Armchair className="w-4 h-4" />, color: '#8b5cf6' },
  { value: 'TABLE' as const, label: 'Tables', icon: <Table2 className="w-4 h-4" />, color: '#3b82f6' },
];

export function BulkSeatsPanel({
  isOpen,
  onClose,
  onPreviewChange,
  onApply,
  canvasWidth,
  canvasHeight,
}: BulkSeatsPanelProps) {
  const [config, setConfig] = useState<BulkSeatsConfig>(defaultBulkSeatsConfig);
  const [originX, setOriginX] = useState(50);
  const [originY, setOriginY] = useState(50);
  const [showPreview, setShowPreview] = useState(true);

  // Generate preview when config changes
  const previewObjects = useMemo(() => {
    if (!showPreview) return null;
    return generateBulkSeats(config, originX, originY);
  }, [config, originX, originY, showPreview]);

  // Update parent with preview
  useEffect(() => {
    onPreviewChange(previewObjects);
  }, [previewObjects, onPreviewChange]);

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      onPreviewChange(null);
    }
  }, [isOpen, onPreviewChange]);

  const updateConfig = useCallback((updates: Partial<BulkSeatsConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  }, []);

  const updateGridConfig = useCallback((updates: Partial<typeof defaultGridConfig>) => {
    setConfig(prev => ({
      ...prev,
      grid: { ...prev.grid!, ...updates },
    }));
  }, []);

  const updateLineConfig = useCallback((updates: Partial<typeof defaultLineConfig>) => {
    setConfig(prev => ({
      ...prev,
      line: { ...prev.line!, ...updates },
    }));
  }, []);

  const updateArcConfig = useCallback((updates: Partial<typeof defaultArcConfig>) => {
    setConfig(prev => ({
      ...prev,
      arc: { ...prev.arc!, ...updates },
    }));
  }, []);

  const updateNumbering = useCallback((updates: Partial<BulkSeatsConfig['numbering']>) => {
    setConfig(prev => ({
      ...prev,
      numbering: { ...prev.numbering, ...updates },
    }));
  }, []);

  const handlePatternChange = useCallback((pattern: BulkPattern) => {
    const updates: Partial<BulkSeatsConfig> = { pattern };
    
    // Set default configs for the pattern
    switch (pattern) {
      case 'GRID':
        updates.grid = defaultGridConfig;
        break;
      case 'LINE':
        updates.line = {
          ...defaultLineConfig,
          startPoint: { x: originX, y: originY },
          endPoint: { x: originX + 400, y: originY },
        };
        break;
      case 'ARC':
        updates.arc = {
          ...defaultArcConfig,
          centerX: canvasWidth / 2,
          centerY: canvasHeight / 2,
        };
        break;
      case 'CURVED_ROW':
        updates.grid = defaultGridConfig;
        updates.arc = {
          ...defaultArcConfig,
          centerX: canvasWidth / 2,
          centerY: canvasHeight,
        };
        break;
    }
    
    updateConfig(updates);
  }, [originX, originY, canvasWidth, canvasHeight, updateConfig]);

  const handleApply = useCallback(() => {
    onApply(config, originX, originY);
    onClose();
  }, [config, originX, originY, onApply, onClose]);

  if (!isOpen) return null;

  const seatCount = previewObjects?.length ?? 0;

  return (
    <div className="absolute top-4 right-4 w-80 bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 z-50 max-h-[calc(100vh-120px)] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
        <h3 className="font-semibold text-sm">Bulk Create</h3>
        <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Object Type */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-2">Object Type</label>
          <div className="flex gap-2">
            {OBJECT_TYPE_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => updateConfig({
                  objectType: opt.value,
                  fillColor: opt.color,
                  strokeColor: opt.value === 'SEAT' ? '#6d28d9' : '#1d4ed8',
                  objectSize: opt.value === 'SEAT' ? { width: 36, height: 36 } : { width: 80, height: 80 },
                  objectShape: opt.value === 'SEAT' ? 'CIRCLE' : 'RECTANGLE',
                })}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border-2 transition-all text-sm',
                  config.objectType === opt.value
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                )}
              >
                {opt.icon}
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pattern */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-2">Pattern</label>
          <div className="grid grid-cols-4 gap-1">
            {PATTERN_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => handlePatternChange(opt.value)}
                className={cn(
                  'flex flex-col items-center gap-1 px-2 py-2 rounded-lg border transition-all text-xs',
                  config.pattern === opt.value
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                )}
              >
                {opt.icon}
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Shape */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-2">Shape</label>
          <div className="flex gap-2">
            {SHAPE_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => updateConfig({ objectShape: opt.value })}
                className={cn(
                  'flex-1 flex items-center justify-center gap-1 px-2 py-2 rounded-lg border transition-all text-xs',
                  config.objectShape === opt.value
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                )}
              >
                {opt.icon}
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Size */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Width</label>
            <input
              type="number"
              min={20}
              max={200}
              value={config.objectSize.width}
              onChange={e => updateConfig({ objectSize: { ...config.objectSize, width: parseInt(e.target.value) || 36 } })}
              className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Height</label>
            <input
              type="number"
              min={20}
              max={200}
              value={config.objectSize.height}
              onChange={e => updateConfig({ objectSize: { ...config.objectSize, height: parseInt(e.target.value) || 36 } })}
              className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
            />
          </div>
        </div>

        {/* Grid-specific options */}
        {(config.pattern === 'GRID' || config.pattern === 'CURVED_ROW') && config.grid && (
          <div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="text-xs font-medium text-gray-500">Grid Options</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">Rows</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={config.grid.rows}
                  onChange={e => updateGridConfig({ rows: parseInt(e.target.value) || 5 })}
                  className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">Columns</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={config.grid.columns}
                  onChange={e => updateGridConfig({ columns: parseInt(e.target.value) || 10 })}
                  className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">Row Spacing</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={config.grid.rowSpacing}
                  onChange={e => updateGridConfig({ rowSpacing: parseInt(e.target.value) || 10 })}
                  className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">Col Spacing</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={config.grid.colSpacing}
                  onChange={e => updateGridConfig({ colSpacing: parseInt(e.target.value) || 5 })}
                  className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] text-gray-400 mb-1">Aisle After Columns (comma-separated)</label>
              <input
                type="text"
                placeholder="e.g., 3, 7"
                value={config.grid.aisleAfterColumns?.join(', ') || ''}
                onChange={e => {
                  const cols = e.target.value.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
                  updateGridConfig({ aisleAfterColumns: cols });
                }}
                className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
              />
            </div>
          </div>
        )}

        {/* Line-specific options */}
        {config.pattern === 'LINE' && config.line && (
          <div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="text-xs font-medium text-gray-500">Line Options</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">Count</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={config.line.count}
                  onChange={e => updateLineConfig({ count: parseInt(e.target.value) || 10 })}
                  className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="autoRotate"
                  checked={config.line.autoRotate}
                  onChange={e => updateLineConfig({ autoRotate: e.target.checked })}
                  className="rounded"
                />
                <label htmlFor="autoRotate" className="text-xs">Auto Rotate</label>
              </div>
            </div>
          </div>
        )}

        {/* Arc-specific options */}
        {(config.pattern === 'ARC' || config.pattern === 'CURVED_ROW') && config.arc && (
          <div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="text-xs font-medium text-gray-500">Arc Options</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">Count</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={config.arc.count}
                  onChange={e => updateArcConfig({ count: parseInt(e.target.value) || 12 })}
                  className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">Radius</label>
                <input
                  type="number"
                  min={50}
                  max={500}
                  value={config.arc.radius}
                  onChange={e => updateArcConfig({ radius: parseInt(e.target.value) || 200 })}
                  className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">Start Angle</label>
                <input
                  type="number"
                  min={0}
                  max={360}
                  value={config.arc.startAngle}
                  onChange={e => updateArcConfig({ startAngle: parseInt(e.target.value) || 180 })}
                  className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">End Angle</label>
                <input
                  type="number"
                  min={0}
                  max={360}
                  value={config.arc.endAngle}
                  onChange={e => updateArcConfig({ endAngle: parseInt(e.target.value) || 360 })}
                  className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="faceCenter"
                checked={config.arc.faceCenter}
                onChange={e => updateArcConfig({ faceCenter: e.target.checked })}
                className="rounded"
              />
              <label htmlFor="faceCenter" className="text-xs">Face Center</label>
            </div>
          </div>
        )}

        {/* Numbering */}
        <div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <div className="text-xs font-medium text-gray-500">Numbering</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-gray-400 mb-1">Prefix</label>
              <input
                type="text"
                placeholder="e.g., S-"
                value={config.numbering.prefix}
                onChange={e => updateNumbering({ prefix: e.target.value })}
                className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-400 mb-1">Row Pattern</label>
              <select
                value={config.numbering.rowPattern}
                onChange={e => updateNumbering({ rowPattern: e.target.value as 'ALPHA' | 'NUMERIC' })}
                className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
              >
                <option value="ALPHA">A, B, C...</option>
                <option value="NUMERIC">1, 2, 3...</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-gray-400 mb-1">Start Seat #</label>
              <input
                type="number"
                min={1}
                value={config.numbering.startSeat}
                onChange={e => updateNumbering({ startSeat: parseInt(e.target.value) || 1 })}
                className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-400 mb-1">Direction</label>
              <select
                value={config.numbering.direction}
                onChange={e => updateNumbering({ direction: e.target.value as 'LTR' | 'RTL' | 'CENTER_OUT' })}
                className="w-full px-2 py-1 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900"
              >
                <option value="LTR">Left to Right</option>
                <option value="RTL">Right to Left</option>
                <option value="CENTER_OUT">Center Out</option>
              </select>
            </div>
          </div>
        </div>

        {/* Origin Position */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Origin X</label>
            <input
              type="number"
              min={0}
              max={canvasWidth}
              value={originX}
              onChange={e => setOriginX(parseInt(e.target.value) || 50)}
              className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Origin Y</label>
            <input
              type="number"
              min={0}
              max={canvasHeight}
              value={originY}
              onChange={e => setOriginY(parseInt(e.target.value) || 50)}
              className="w-full px-2 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800"
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPreview(!showPreview)}
            className={cn(
              'p-2 rounded-lg transition-colors',
              showPreview ? 'bg-primary-100 text-primary-600' : 'hover:bg-gray-100 dark:hover:bg-gray-800'
            )}
            title="Toggle Preview"
          >
            <Eye className="w-4 h-4" />
          </button>
          <span className="text-xs text-gray-500">{seatCount} {config.objectType.toLowerCase()}s</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={seatCount === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            <Check className="w-4 h-4" />
            Create
          </button>
        </div>
      </div>
    </div>
  );
}

