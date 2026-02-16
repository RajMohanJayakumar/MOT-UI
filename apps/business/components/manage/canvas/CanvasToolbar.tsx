'use client';

/**
 * Canvas Toolbar
 * Top toolbar for canvas tools and actions
 */

import {
  MousePointer2,
  Hand,
  Square,
  Table2,
  Armchair,
  Grid3X3,
  Undo2,
  Redo2,
  Copy,
  Clipboard,
  Trash2,
  Lock,
  EyeOff,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Magnet,
  LayoutGrid,
  Layers,
  Save,
  Loader2,
} from 'lucide-react';
import { cn } from '@mot/ui';
import type { ToolMode, CanvasSettings, CanvasViewport } from './types';

interface CanvasToolbarProps {
  toolMode: ToolMode;
  settings: CanvasSettings;
  viewport: CanvasViewport;
  selectedCount: number;
  canUndo: boolean;
  canRedo: boolean;
  isDirty?: boolean;
  isSaving?: boolean;
  onToolModeChange: (_mode: ToolMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleLock: () => void;
  onToggleVisibility: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onFitToScreen: () => void;
  onToggleGrid: () => void;
  onToggleSnap: () => void;
  onOpenBulkPanel: () => void;
  onSave?: () => void;
}

interface ToolButtonProps {
  icon: React.ReactNode;
  label: string;
  isActive?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolButton({ icon, label, isActive, disabled, onClick }: ToolButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={cn(
        'p-2 rounded-lg transition-all',
        isActive 
          ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' 
          : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400',
        disabled && 'opacity-40 cursor-not-allowed'
      )}
    >
      {icon}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1" />;
}

const TOOL_MODES: { mode: ToolMode; icon: React.ReactNode; label: string }[] = [
  { mode: 'SELECT', icon: <MousePointer2 className="w-4 h-4" />, label: 'Select (V)' },
  { mode: 'PAN', icon: <Hand className="w-4 h-4" />, label: 'Pan (Space)' },
  { mode: 'DRAW_SEAT', icon: <Armchair className="w-4 h-4" />, label: 'Draw Seat (S)' },
  { mode: 'DRAW_TABLE', icon: <Table2 className="w-4 h-4" />, label: 'Draw Table (T)' },
  { mode: 'DRAW_ZONE', icon: <Square className="w-4 h-4" />, label: 'Draw Zone (Z)' },
];

export function CanvasToolbar({
  toolMode,
  settings,
  viewport,
  selectedCount,
  canUndo,
  canRedo,
  isDirty = false,
  isSaving = false,
  onToolModeChange,
  onUndo,
  onRedo,
  onCopy,
  onPaste,
  onDuplicate,
  onDelete,
  onToggleLock,
  onToggleVisibility,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onFitToScreen,
  onToggleGrid,
  onToggleSnap,
  onOpenBulkPanel,
  onSave,
}: CanvasToolbarProps) {
  const hasSelection = selectedCount > 0;
  const zoomPercent = Math.round(viewport.zoom * 100);

  return (
    <div className="flex items-center gap-1 px-3 py-2 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
      {/* Tool Modes */}
      <div className="flex items-center gap-0.5">
        {TOOL_MODES.map(({ mode, icon, label }) => (
          <ToolButton
            key={mode}
            icon={icon}
            label={label}
            isActive={toolMode === mode}
            onClick={() => onToolModeChange(mode)}
          />
        ))}
      </div>

      <Divider />

      {/* Bulk Create */}
      <ToolButton
        icon={<Grid3X3 className="w-4 h-4" />}
        label="Bulk Create (B)"
        isActive={toolMode === 'BULK_SEATS'}
        onClick={onOpenBulkPanel}
      />

      <Divider />

      {/* Save Button */}
      {onSave && (
        <button
          onClick={onSave}
          disabled={!isDirty || isSaving}
          title={isDirty ? 'Save changes (Ctrl+S)' : 'No changes to save'}
          className={`
            flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all
            ${isDirty
              ? 'bg-green-600 hover:bg-green-700 text-white'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
            }
            ${isSaving ? 'opacity-70 cursor-not-allowed' : ''}
          `}
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {isSaving ? 'Saving...' : isDirty ? 'Save' : 'Saved'}
        </button>
      )}

      <Divider />

      {/* History */}
      <div className="flex items-center gap-0.5">
        <ToolButton icon={<Undo2 className="w-4 h-4" />} label="Undo (Ctrl+Z)" disabled={!canUndo} onClick={onUndo} />
        <ToolButton icon={<Redo2 className="w-4 h-4" />} label="Redo (Ctrl+Y)" disabled={!canRedo} onClick={onRedo} />
      </div>

      <Divider />

      {/* Clipboard */}
      <div className="flex items-center gap-0.5">
        <ToolButton icon={<Copy className="w-4 h-4" />} label="Copy (Ctrl+C)" disabled={!hasSelection} onClick={onCopy} />
        <ToolButton icon={<Clipboard className="w-4 h-4" />} label="Paste (Ctrl+V)" onClick={onPaste} />
        <ToolButton icon={<Layers className="w-4 h-4" />} label="Duplicate (Ctrl+D)" disabled={!hasSelection} onClick={onDuplicate} />
        <ToolButton icon={<Trash2 className="w-4 h-4" />} label="Delete (Del)" disabled={!hasSelection} onClick={onDelete} />
      </div>

      <Divider />

      {/* Object Actions */}
      <div className="flex items-center gap-0.5">
        <ToolButton icon={<Lock className="w-4 h-4" />} label="Toggle Lock (L)" disabled={!hasSelection} onClick={onToggleLock} />
        <ToolButton icon={<EyeOff className="w-4 h-4" />} label="Toggle Visibility (H)" disabled={!hasSelection} onClick={onToggleVisibility} />
      </div>

      <div className="flex-1" />

      {/* View Options */}
      <div className="flex items-center gap-0.5">
        <ToolButton
          icon={<LayoutGrid className="w-4 h-4" />}
          label="Toggle Grid (G)"
          isActive={settings.showGrid}
          onClick={onToggleGrid}
        />
        <ToolButton
          icon={<Magnet className="w-4 h-4" />}
          label="Toggle Snap (Ctrl+Shift+G)"
          isActive={settings.snapToGrid}
          onClick={onToggleSnap}
        />
      </div>

      <Divider />

      {/* Zoom */}
      <div className="flex items-center gap-0.5">
        <ToolButton icon={<ZoomOut className="w-4 h-4" />} label="Zoom Out (-)" onClick={onZoomOut} />
        <button
          onClick={onZoomReset}
          className="px-2 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded min-w-[48px]"
          title="Reset Zoom"
        >
          {zoomPercent}%
        </button>
        <ToolButton icon={<ZoomIn className="w-4 h-4" />} label="Zoom In (+)" onClick={onZoomIn} />
        <ToolButton icon={<Maximize2 className="w-4 h-4" />} label="Fit to Screen (0)" onClick={onFitToScreen} />
      </div>

      {/* Selection Info */}
      {hasSelection && (
        <>
          <Divider />
          <span className="text-xs text-gray-500 dark:text-gray-400 px-2">
            {selectedCount} selected
          </span>
        </>
      )}
    </div>
  );
}

export default CanvasToolbar;

