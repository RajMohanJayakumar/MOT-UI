'use client';

/**
 * @mot/canvas - CanvasToolbar Component
 * Toolbar for canvas tools and actions with mobile-friendly touch targets
 */

import { clsx } from 'clsx';
import type { ToolMode, CanvasSettings, CanvasViewport } from '../core/types';

export interface CanvasToolbarProps {
  toolMode: ToolMode;
  settings: CanvasSettings;
  viewport: CanvasViewport;
  selectedCount: number;
  canUndo: boolean;
  canRedo: boolean;
  readOnly?: boolean;
  onToolModeChange: (mode: ToolMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onToggleGrid: () => void;
  onToggleSnap: () => void;
}

interface ToolButtonProps {
  label: string;
  icon: string;
  isActive?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolButton({ label, icon, isActive, disabled, onClick }: ToolButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={clsx(
        'p-2 sm:p-2.5 rounded-lg transition-all min-w-[40px] min-h-[40px] flex items-center justify-center text-lg',
        isActive
          ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
          : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400',
        disabled && 'opacity-40 cursor-not-allowed'
      )}
    >
      {icon}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-0.5 sm:mx-1 hidden sm:block" />;
}

const TOOL_MODES: { mode: ToolMode; icon: string; label: string }[] = [
  { mode: 'SELECT', icon: '👆', label: 'Select (V)' },
  { mode: 'PAN', icon: '✋', label: 'Pan (Space)' },
  { mode: 'DRAW_SEAT', icon: '🪑', label: 'Draw Seat (S)' },
  { mode: 'DRAW_TABLE', icon: '🍽️', label: 'Draw Table (T)' },
  { mode: 'DRAW_ZONE', icon: '⬜', label: 'Draw Zone (Z)' },
];

export function CanvasToolbar({
  toolMode,
  settings,
  viewport,
  selectedCount,
  canUndo,
  canRedo,
  readOnly,
  onToolModeChange,
  onUndo,
  onRedo,
  onCopy,
  onPaste,
  onDuplicate,
  onDelete,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onToggleGrid,
  onToggleSnap,
}: CanvasToolbarProps) {
  const hasSelection = selectedCount > 0;
  const zoomPercent = Math.round(viewport.zoom * 100);

  return (
    <div className="flex items-center gap-0.5 sm:gap-1 px-2 sm:px-3 py-1.5 sm:py-2 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
      {/* Tool Modes */}
      <div className="flex items-center gap-0.5">
        {TOOL_MODES.map(({ mode, icon, label }) => (
          <ToolButton
            key={mode}
            icon={icon}
            label={label}
            isActive={toolMode === mode}
            disabled={readOnly && mode !== 'SELECT' && mode !== 'PAN'}
            onClick={() => onToolModeChange(mode)}
          />
        ))}
      </div>

      <Divider />

      {/* History */}
      <div className="flex items-center gap-0.5">
        <ToolButton icon="↩️" label="Undo (Ctrl+Z)" disabled={!canUndo || readOnly} onClick={onUndo} />
        <ToolButton icon="↪️" label="Redo (Ctrl+Y)" disabled={!canRedo || readOnly} onClick={onRedo} />
      </div>

      <Divider />

      {/* Clipboard */}
      <div className="flex items-center gap-0.5">
        <ToolButton icon="📋" label="Copy (Ctrl+C)" disabled={!hasSelection} onClick={onCopy} />
        <ToolButton icon="📄" label="Paste (Ctrl+V)" disabled={readOnly} onClick={onPaste} />
        <ToolButton icon="🔁" label="Duplicate (Ctrl+D)" disabled={!hasSelection || readOnly} onClick={onDuplicate} />
        <ToolButton icon="🗑️" label="Delete (Del)" disabled={!hasSelection || readOnly} onClick={onDelete} />
      </div>

      <div className="flex-1 min-w-4" />

      {/* View Options */}
      <div className="flex items-center gap-0.5">
        <ToolButton icon="📐" label="Toggle Grid (G)" isActive={settings.showGrid} onClick={onToggleGrid} />
        <ToolButton icon="🧲" label="Toggle Snap" isActive={settings.snapToGrid} onClick={onToggleSnap} />
      </div>

      <Divider />

      {/* Zoom */}
      <div className="flex items-center gap-0.5">
        <ToolButton icon="➖" label="Zoom Out (-)" onClick={onZoomOut} />
        <button
          onClick={onZoomReset}
          className="px-2 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded min-w-[48px]"
          title="Reset Zoom"
        >
          {zoomPercent}%
        </button>
        <ToolButton icon="➕" label="Zoom In (+)" onClick={onZoomIn} />
      </div>

      {/* Selection Info */}
      {hasSelection && (
        <span className="text-xs text-gray-500 dark:text-gray-400 px-2 hidden sm:inline">
          {selectedCount} selected
        </span>
      )}
    </div>
  );
}

export default CanvasToolbar;

