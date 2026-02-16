'use client';

/**
 * CinemaLayoutEditor - Advanced cinema/concert seat layout editor
 * Features:
 * - Screen display at top
 * - Left/Right sections with center pathway
 * - Multiple seat types (Standard, D-BOX, Wheelchair, Occupied)
 * - Add/remove seats and rows
 * - Drag to select multiple seats
 * - Full editing capabilities
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Stage, Layer, Rect, Text, Group, Line } from 'react-konva';
import type Konva from 'konva';

// ============================================
// Types
// ============================================

export type SeatType = 'standard' | 'dbox' | 'wheelchair' | 'occupied' | 'unavailable' | 'selected';

// Column group represents a named group of columns with configurable properties
export interface ColumnGroup {
  id: string;
  name: string;
  maxSeats: number; // Maximum seats in this column group
  gapAfter: number; // Gap after this column group (in pixels)
  alignment?: 'left' | 'right' | 'center'; // Alignment of seats within this column group
}

export interface CinemaSeat {
  id: string;
  row: string;
  col: number;
  groupId: string; // Reference to ColumnGroup id instead of fixed section
  type: SeatType;
  x?: number;
  y?: number;
}

export interface CinemaRowConfig {
  [groupId: string]: number; // Dynamic: groupId -> seat count
}

export interface CinemaRow {
  label: string;
  seats: CinemaSeat[];
  isPathwayAfter?: boolean;
  alignment?: 'left' | 'right' | 'center'; // Row alignment within the layout
  config?: CinemaRowConfig; // Optional config for quick seat count reference
}

export interface CinemaSection {
  id: string;
  name: string;
  rows: CinemaRow[];
  position: 'top' | 'main';
  columnGroups: ColumnGroup[]; // Each section has its own column groups
}

export interface ColumnGroupConfig {
  groups: ColumnGroup[];
}

export interface CinemaLayoutData {
  sections: CinemaSection[];
  screenWidth: number;
  pathwayPositions: number[]; // Column positions where pathway exists
  // Display settings
  seatSize?: number; // Seat size in pixels (default: 22)
  seatGap?: number; // Gap between seats horizontally (default: 4)
  rowGap?: number; // Gap between rows vertically (default: 6)
}

export interface CinemaLayoutEditorProps {
  initialData?: CinemaLayoutData;
  width?: number;
  height?: number;
  editable?: boolean;
  onLayoutChange?: (data: CinemaLayoutData) => void;
  onSeatSelect?: (seats: CinemaSeat[]) => void;
  selectedSeats?: CinemaSeat[];
  occupiedSeats?: string[]; // seat IDs that are occupied
}

// ============================================
// Constants (defaults)
// ============================================

const DEFAULT_SEAT_SIZE = 22;
const DEFAULT_SEAT_GAP = 4;
const DEFAULT_ROW_GAP = 6; // Gap between rows (vertical spacing)
const ROW_LABEL_WIDTH = 30;
const SCREEN_HEIGHT = 50;
const SCREEN_TOP_MARGIN = 20;

// Updated seat colors - vibrant theme with better visual distinction
const SEAT_COLORS: Record<SeatType, { fill: string; stroke: string; label?: string }> = {
  standard: { fill: '#3b82f6', stroke: '#2563eb', label: 'Standard' },        // Blue
  dbox: { fill: '#a855f7', stroke: '#9333ea', label: 'D-BOX' },              // Purple
  wheelchair: { fill: '#14b8a6', stroke: '#0d9488', label: 'Wheelchair' },   // Teal
  occupied: { fill: '#6b7280', stroke: '#4b5563', label: 'Occupied' },       // Gray
  unavailable: { fill: '#374151', stroke: '#1f2937', label: 'Unavailable' }, // Dark Gray
  selected: { fill: '#22c55e', stroke: '#16a34a', label: 'Selected' },       // Green
};



// ============================================
// Helper Functions
// ============================================

export function generateDefaultLayout(): CinemaLayoutData {
  const sections: CinemaSection[] = [];

  // Balcony section (3 rows) - varying seat counts per row (cinema-style)
  const balconyColumnGroups: ColumnGroup[] = [
    { id: 'center', name: 'Center', maxSeats: 18, gapAfter: 0, alignment: 'center' },
  ];

  // Balcony rows with varying seat counts (wider at back)
  const balconySeatCounts: Record<string, number> = { 'A': 12, 'B': 14, 'C': 16 };
  const balconyRows: CinemaRow[] = ['A', 'B', 'C'].map((label) => ({
    label,
    alignment: 'center' as const,
    seats: Array.from({ length: balconySeatCounts[label] }, (_, i) => ({
      id: `BAL-${label}-${i + 1}`,
      row: label,
      col: i + 1,
      groupId: 'center',
      type: 'standard' as SeatType,
    })),
  }));

  sections.push({
    id: 'balcony',
    name: 'Balcony',
    rows: balconyRows,
    position: 'top',
    columnGroups: balconyColumnGroups,
  });

  // Orchestra section - Left, Center, Right with aisles
  // Varying seat counts: front rows narrower, back rows wider
  const orchestraColumnGroups: ColumnGroup[] = [
    { id: 'left', name: 'Left', maxSeats: 5, gapAfter: 24, alignment: 'right' },
    { id: 'center', name: 'Center', maxSeats: 14, gapAfter: 24, alignment: 'center' },
    { id: 'right', name: 'Right', maxSeats: 5, gapAfter: 0, alignment: 'left' },
  ];

  // Seat counts per row: D (front) to K (back) - gradually increasing
  const orchestraSeatConfig: Record<string, { left: number; center: number; right: number }> = {
    'D': { left: 2, center: 8, right: 2 },
    'E': { left: 3, center: 10, right: 3 },
    'F': { left: 3, center: 10, right: 3 },
    'G': { left: 4, center: 12, right: 4 },
    'H': { left: 4, center: 12, right: 4 },
    'I': { left: 4, center: 14, right: 4 },
    'J': { left: 5, center: 14, right: 5 },
    'K': { left: 5, center: 14, right: 5 },
  };

  const orchestraRowLabels = 'DEFGHIJK'.split('');
  const orchestraRows: CinemaRow[] = orchestraRowLabels.map((label, rowIdx) => {
    const seats: CinemaSeat[] = [];
    const config = orchestraSeatConfig[label];

    // Left section - variable seats
    for (let i = 0; i < config.left; i++) {
      seats.push({
        id: `ORCH-${label}-L${i + 1}`,
        row: label,
        col: i + 1,
        groupId: 'left',
        type: 'standard',
      });
    }

    // Center section - variable seats
    for (let i = 0; i < config.center; i++) {
      // D-BOX rows for back rows (I, J, K)
      const isDboxRow = rowIdx >= 5;
      seats.push({
        id: `ORCH-${label}-${i + 1}`,
        row: label,
        col: i + 1,
        groupId: 'center',
        type: isDboxRow ? 'dbox' : 'standard',
      });
    }

    // Right section - variable seats
    for (let i = 0; i < config.right; i++) {
      seats.push({
        id: `ORCH-${label}-R${i + 1}`,
        row: label,
        col: i + 1,
        groupId: 'right',
        type: 'standard',
      });
    }

    return {
      label,
      alignment: 'center' as const,
      seats,
      isPathwayAfter: label === 'G', // Add pathway after row G
    };
  });

  sections.push({
    id: 'orchestra',
    name: 'Orchestra',
    rows: orchestraRows,
    position: 'main',
    columnGroups: orchestraColumnGroups,
  });

  return {
    sections,
    screenWidth: 400,
    pathwayPositions: [],
  };
}

// ============================================
// Row Configuration Panel Component (Dynamic Column Groups)
// ============================================

interface RowConfigPanelProps {
  row: CinemaRow;
  sectionId: string;
  columnGroups: ColumnGroup[];
  onUpdateRow: (sectionId: string, rowLabel: string, seatCounts: Record<string, number>) => void;
  onDeleteRow: (sectionId: string, rowLabel: string) => void;
  onTogglePathway: (sectionId: string, rowLabel: string) => void;
  onClose: () => void;
}

function RowConfigPanel({ row, sectionId, columnGroups, onUpdateRow, onDeleteRow, onTogglePathway, onClose }: RowConfigPanelProps) {
  // Build initial counts from row seats
  const initialCounts: Record<string, number> = {};
  columnGroups.forEach(g => { initialCounts[g.id] = 0; });
  row.seats.forEach(s => {
    if (initialCounts[s.groupId] !== undefined) {
      initialCounts[s.groupId]++;
    }
  });

  const [seatCounts, setSeatCounts] = useState<Record<string, number>>(initialCounts);

  const inputStyle: React.CSSProperties = {
    width: 50,
    padding: '4px 8px',
    background: '#374151',
    border: '1px solid #4b5563',
    borderRadius: 4,
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
  };

  const labelStyle: React.CSSProperties = {
    color: '#9ca3af',
    fontSize: 11,
    marginBottom: 4,
  };

  const totalSeats = Object.values(seatCounts).reduce((sum, c) => sum + c, 0);

  return (
    <div style={{
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      background: '#1f2937',
      borderRadius: 8,
      padding: 16,
      boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
      zIndex: 100,
      minWidth: 320,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h4 style={{ color: '#fff', margin: 0, fontSize: 14 }}>Configure Row {row.label}</h4>
        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#9ca3af',
            fontSize: 18,
            cursor: 'pointer',
          }}
        >
          ×
        </button>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        {columnGroups.map(group => (
          <div key={group.id} style={{ flex: 1, textAlign: 'center', minWidth: 60 }}>
            <div style={labelStyle}>{group.name}</div>
            <input
              type="number"
              min={0}
              max={group.maxSeats}
              value={seatCounts[group.id] || 0}
              onChange={(e) => setSeatCounts(prev => ({
                ...prev,
                [group.id]: Math.max(0, Math.min(group.maxSeats, parseInt(e.target.value) || 0))
              }))}
              style={inputStyle}
            />
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <input
          type="checkbox"
          id={`pathway-${row.label}`}
          checked={row.isPathwayAfter || false}
          onChange={() => onTogglePathway(sectionId, row.label)}
          style={{
            width: 18,
            height: 18,
            accentColor: '#3b82f6',
            cursor: 'pointer',
            appearance: 'auto',
            WebkitAppearance: 'checkbox',
            border: '2px solid #6b7280',
            borderRadius: 3,
            backgroundColor: row.isPathwayAfter ? '#3b82f6' : 'transparent',
          }}
        />
        <label htmlFor={`pathway-${row.label}`} style={{ color: '#9ca3af', fontSize: 12, cursor: 'pointer' }}>
          Add pathway after this row
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => {
            onUpdateRow(sectionId, row.label, seatCounts);
            onClose();
          }}
          style={{
            flex: 1,
            padding: '8px 12px',
            background: '#3b82f6',
            color: '#fff',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            fontSize: 12,
          }}
        >
          Apply Changes
        </button>
        <button
          onClick={() => {
            onDeleteRow(sectionId, row.label);
            onClose();
          }}
          style={{
            padding: '8px 12px',
            background: '#ef4444',
            color: '#fff',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            fontSize: 12,
          }}
        >
          Delete Row
        </button>
      </div>

      <div style={{ marginTop: 12, color: '#6b7280', fontSize: 11, textAlign: 'center' }}>
        Total: {totalSeats} seats
      </div>
    </div>
  );
}

// ============================================
// Layout Editor Sidebar Component
// ============================================

interface LayoutEditorSidebarProps {
  layoutData: CinemaLayoutData;
  selectedRowLabel: string | null;
  onSelectRow: (sectionId: string, rowLabel: string) => void;
  onUpdateRow: (sectionId: string, rowLabel: string, seatCounts: Record<string, number>) => void;
  onDeleteRow: (sectionId: string, rowLabel: string) => void;
  onTogglePathway: (sectionId: string, rowLabel: string) => void;
  onAddRow: (sectionId: string, referenceRowLabel?: string, position?: 'before' | 'after') => void;
  onAddSection: () => void;
  onUpdateSectionName: (sectionId: string, name: string) => void;
  onUpdateSectionColumnGroups: (sectionId: string, groups: ColumnGroup[]) => void;
}

function LayoutEditorSidebar({
  layoutData,
  selectedRowLabel,
  onSelectRow,
  onUpdateRow,
  onDeleteRow,
  onTogglePathway,
  onAddRow,
  onAddSection,
  onUpdateSectionName,
  onUpdateSectionColumnGroups,
}: LayoutEditorSidebarProps) {
  const [editingRow, setEditingRow] = useState<{ sectionId: string; rowLabel: string } | null>(null);
  const [editValues, setEditValues] = useState<Record<string, number>>({});
  const [expandedColumnGroups, setExpandedColumnGroups] = useState<string | null>(null);

  const handleStartEdit = (sectionId: string, row: CinemaRow) => {
    // Build seat counts by groupId - use section-specific column groups
    const section = layoutData.sections.find(s => s.id === sectionId);
    const sectionGroups = section?.columnGroups || [];
    const counts: Record<string, number> = {};
    sectionGroups.forEach((g: ColumnGroup) => { counts[g.id] = 0; });
    row.seats.forEach(s => {
      if (counts[s.groupId] !== undefined) {
        counts[s.groupId]++;
      }
    });
    setEditingRow({ sectionId, rowLabel: row.label });
    setEditValues(counts);
  };

  const handleApplyEdit = () => {
    if (editingRow) {
      onUpdateRow(editingRow.sectionId, editingRow.rowLabel, editValues);
      setEditingRow(null);
    }
  };

  return (
    <div style={{
      width: 300,
      background: '#111827',
      borderRadius: 8,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      maxHeight: '100%',
    }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px',
        background: '#1f2937',
        borderBottom: '1px solid #374151',
      }}>
        <h3 style={{ color: '#fff', margin: 0, fontSize: 14 }}>Layout Editor</h3>
        <p style={{ color: '#6b7280', margin: '4px 0 0', fontSize: 11 }}>
          Click a row to edit • Configure column groups
        </p>
      </div>



      {/* Sections List */}
      <div style={{ flex: 1, overflow: 'auto', padding: '8px 0' }}>
        {layoutData.sections.map((section) => (
          <div key={section.id} style={{ marginBottom: 8 }}>
            {/* Section Header */}
            <div style={{
              padding: '8px 12px',
              background: '#1f2937',
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <input
                  type="text"
                  value={section.name}
                  onChange={(e) => onUpdateSectionName(section.id, e.target.value)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 'bold',
                    padding: 0,
                    width: '50%',
                  }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    onClick={() => setExpandedColumnGroups(expandedColumnGroups === section.id ? null : section.id)}
                    style={{
                      padding: '2px 6px',
                      background: expandedColumnGroups === section.id ? '#3b82f6' : '#374151',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 3,
                      cursor: 'pointer',
                      fontSize: 9,
                    }}
                  >
                    ⚙ Groups
                  </button>
                  <span style={{ color: '#6b7280', fontSize: 10 }}>
                    {section.rows.length} rows
                  </span>
                </div>
              </div>

              {/* Column Groups Editor */}
              {expandedColumnGroups === section.id && (
                <div style={{
                  marginTop: 8,
                  padding: 8,
                  background: '#111827',
                  borderRadius: 4,
                }}>
                  <div style={{ color: '#9ca3af', fontSize: 9, marginBottom: 8 }}>Column Groups</div>
                  {section.columnGroups.map((group, idx) => (
                    <div key={group.id} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      marginBottom: 6,
                      padding: 6,
                      background: '#1f2937',
                      borderRadius: 3,
                    }}>
                      <input
                        type="text"
                        value={group.name}
                        onChange={(e) => {
                          const newGroups = [...section.columnGroups];
                          newGroups[idx] = { ...group, name: e.target.value };
                          onUpdateSectionColumnGroups(section.id, newGroups);
                        }}
                        style={{
                          width: 50,
                          padding: '2px 4px',
                          background: '#374151',
                          border: '1px solid #4b5563',
                          borderRadius: 2,
                          color: '#fff',
                          fontSize: 10,
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span style={{ color: '#6b7280', fontSize: 8 }}>Max:</span>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={group.maxSeats}
                            onChange={(e) => {
                              const newGroups = [...section.columnGroups];
                              newGroups[idx] = { ...group, maxSeats: Math.max(1, parseInt(e.target.value) || 1) };
                              onUpdateSectionColumnGroups(section.id, newGroups);
                            }}
                            style={{
                              width: 35,
                              padding: '1px 3px',
                              background: '#374151',
                              border: '1px solid #4b5563',
                              borderRadius: 2,
                              color: '#fff',
                              fontSize: 9,
                            }}
                          />
                          <span style={{ color: '#6b7280', fontSize: 8 }}>Gap:</span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={group.gapAfter}
                            onChange={(e) => {
                              const newGroups = [...section.columnGroups];
                              newGroups[idx] = { ...group, gapAfter: Math.max(0, parseInt(e.target.value) || 0) };
                              onUpdateSectionColumnGroups(section.id, newGroups);
                            }}
                            style={{
                              width: 35,
                              padding: '1px 3px',
                              background: '#374151',
                              border: '1px solid #4b5563',
                              borderRadius: 2,
                              color: '#fff',
                              fontSize: 9,
                            }}
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <span style={{ color: '#6b7280', fontSize: 8 }}>Align:</span>
                          {(['left', 'center', 'right'] as const).map(align => (
                            <button
                              key={align}
                              onClick={() => {
                                const newGroups = [...section.columnGroups];
                                newGroups[idx] = { ...group, alignment: align };
                                onUpdateSectionColumnGroups(section.id, newGroups);
                              }}
                              style={{
                                padding: '1px 4px',
                                background: (group.alignment || 'center') === align ? '#3b82f6' : '#374151',
                                color: '#fff',
                                border: 'none',
                                borderRadius: 2,
                                cursor: 'pointer',
                                fontSize: 8,
                              }}
                            >
                              {align === 'left' ? '◀' : align === 'right' ? '▶' : '⬤'}
                            </button>
                          ))}
                        </div>
                      </div>
                      {section.columnGroups.length > 1 && (
                        <button
                          onClick={() => {
                            const newGroups = section.columnGroups.filter((_, i) => i !== idx);
                            onUpdateSectionColumnGroups(section.id, newGroups);
                          }}
                          style={{
                            marginLeft: 'auto',
                            padding: '1px 4px',
                            background: '#ef4444',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 2,
                            cursor: 'pointer',
                            fontSize: 8,
                          }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const newGroup: ColumnGroup = {
                        id: `group-${Date.now()}`,
                        name: `Grp ${section.columnGroups.length + 1}`,
                        maxSeats: 6,
                        gapAfter: 20,
                        alignment: 'center',
                      };
                      onUpdateSectionColumnGroups(section.id, [...section.columnGroups, newGroup]);
                    }}
                    style={{
                      width: '100%',
                      padding: '4px',
                      background: 'transparent',
                      border: '1px dashed #374151',
                      borderRadius: 3,
                      color: '#6b7280',
                      cursor: 'pointer',
                      fontSize: 9,
                    }}
                  >
                    + Add Column Group
                  </button>
                </div>
              )}
            </div>

            {/* Rows */}
            {section.rows.map((row) => {
              const isEditing = editingRow?.sectionId === section.id && editingRow?.rowLabel === row.label;
              // Build seat counts by groupId - use section's column groups
              const sectionGroups = section.columnGroups || [];
              const seatCountsByGroup: Record<string, number> = {};
              sectionGroups.forEach((g: ColumnGroup) => { seatCountsByGroup[g.id] = 0; });
              row.seats.forEach(s => {
                if (seatCountsByGroup[s.groupId] !== undefined) {
                  seatCountsByGroup[s.groupId]++;
                }
              });
              const totalSeats = row.seats.length;
              const isSelected = selectedRowLabel === row.label;

              return (
                <div key={row.label}>
                  <div
                    onClick={() => onSelectRow(section.id, row.label)}
                    style={{
                      padding: '6px 12px',
                      background: isSelected ? 'rgba(59, 130, 246, 0.2)' : 'transparent',
                      borderLeft: isSelected ? '3px solid #3b82f6' : '3px solid transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{
                        color: '#fff',
                        fontSize: 12,
                        fontWeight: 'bold',
                        width: 24,
                      }}>
                        {row.label}
                      </span>
                      <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                        {sectionGroups.map((group: ColumnGroup) => {
                          const count = seatCountsByGroup[group.id] || 0;
                          if (count === 0) return null;
                          return (
                            <span key={group.id} style={{
                              background: '#4a90d9',
                              color: '#fff',
                              fontSize: 8,
                              padding: '1px 3px',
                              borderRadius: 2,
                            }}>
                              {group.name.substring(0, 3)}:{count}
                            </span>
                          );
                        })}
                      </div>
                      {row.alignment && row.alignment !== 'center' && (
                        <span style={{
                          color: '#f59e0b',
                          fontSize: 9,
                        }}>
                          {row.alignment === 'left' ? '◀' : '▶'}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ color: '#6b7280', fontSize: 10 }}>{totalSeats}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEdit(section.id, row);
                        }}
                        style={{
                          background: '#374151',
                          border: 'none',
                          color: '#9ca3af',
                          padding: '2px 6px',
                          borderRadius: 2,
                          cursor: 'pointer',
                          fontSize: 10,
                        }}
                      >
                        ✎
                      </button>
                    </div>
                  </div>

                  {/* Inline Edit Form */}
                  {isEditing && (
                    <div style={{
                      padding: '8px 12px',
                      background: '#1f2937',
                      borderLeft: '3px solid #3b82f6',
                    }}>
                      {/* Dynamic column group inputs - use section's column groups */}
                      <div style={{ marginBottom: 8 }}>
                        <div style={{ color: '#9ca3af', fontSize: 9, marginBottom: 4 }}>Seats per Column Group</div>
                        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(sectionGroups.length, 4)}, 1fr)`, gap: 4 }}>
                          {sectionGroups.map((group: ColumnGroup) => (
                            <div key={group.id}>
                              <label style={{ color: '#6b7280', fontSize: 8, display: 'block' }}>{group.name}</label>
                              <input
                                type="number"
                                min={0}
                                max={group.maxSeats}
                                value={editValues[group.id] || 0}
                                onChange={(e) => setEditValues(prev => ({ ...prev, [group.id]: Math.min(group.maxSeats, parseInt(e.target.value) || 0) }))}
                                style={{
                                  width: '100%',
                                  padding: '3px 4px',
                                  background: '#374151',
                                  border: '1px solid #4b5563',
                                  borderRadius: 3,
                                  color: '#fff',
                                  fontSize: 11,
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Note: Alignment is now per column group - edit via ⚙ Groups button in section header */}

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                        <input
                          type="checkbox"
                          id={`pathway-edit-${row.label}`}
                          checked={row.isPathwayAfter || false}
                          onChange={() => onTogglePathway(section.id, row.label)}
                          style={{
                            width: 16,
                            height: 16,
                            accentColor: '#3b82f6',
                            cursor: 'pointer',
                            appearance: 'auto',
                            WebkitAppearance: 'checkbox',
                            border: '2px solid #6b7280',
                            borderRadius: 3,
                            backgroundColor: row.isPathwayAfter ? '#3b82f6' : 'transparent',
                          }}
                        />
                        <label htmlFor={`pathway-edit-${row.label}`} style={{ color: '#9ca3af', fontSize: 10, cursor: 'pointer' }}>
                          Pathway after
                        </label>
                      </div>
                      {/* Insert row buttons */}
                      <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
                        <button
                          onClick={() => onAddRow(section.id, row.label, 'before')}
                          style={{
                            flex: 1,
                            padding: '4px 6px',
                            background: '#10b981',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 3,
                            cursor: 'pointer',
                            fontSize: 9,
                          }}
                        >
                          + Insert Before
                        </button>
                        <button
                          onClick={() => onAddRow(section.id, row.label, 'after')}
                          style={{
                            flex: 1,
                            padding: '4px 6px',
                            background: '#10b981',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 3,
                            cursor: 'pointer',
                            fontSize: 9,
                          }}
                        >
                          + Insert After
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          onClick={handleApplyEdit}
                          style={{
                            flex: 1,
                            padding: '4px 8px',
                            background: '#3b82f6',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 3,
                            cursor: 'pointer',
                            fontSize: 10,
                          }}
                        >
                          Apply
                        </button>
                        <button
                          onClick={() => setEditingRow(null)}
                          style={{
                            padding: '4px 8px',
                            background: '#374151',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 3,
                            cursor: 'pointer',
                            fontSize: 10,
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => {
                            onDeleteRow(section.id, row.label);
                            setEditingRow(null);
                          }}
                          style={{
                            padding: '4px 8px',
                            background: '#ef4444',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 3,
                            cursor: 'pointer',
                            fontSize: 10,
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Pathway indicator */}
                  {row.isPathwayAfter && (
                    <div style={{
                      height: 2,
                      background: '#374151',
                      margin: '4px 12px',
                    }} />
                  )}
                </div>
              );
            })}

            {/* Add Row Button */}
            <button
              onClick={() => onAddRow(section.id)}
              style={{
                width: 'calc(100% - 24px)',
                margin: '4px 12px',
                padding: '6px',
                background: 'transparent',
                border: '1px dashed #374151',
                color: '#6b7280',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 11,
              }}
            >
              + Add Row
            </button>
          </div>
        ))}
      </div>

      {/* Add Section Button */}
      <div style={{ padding: '8px 12px', borderTop: '1px solid #374151' }}>
        <button
          onClick={onAddSection}
          style={{
            width: '100%',
            padding: '8px 12px',
            background: '#10b981',
            color: '#fff',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            fontSize: 12,
          }}
        >
          + Add Section
        </button>
      </div>
    </div>
  );
}

// ============================================
// Seat Component
// ============================================

interface SeatProps {
  seat: CinemaSeat;
  x: number;
  y: number;
  isSelected: boolean;
  isEditing: boolean;
  seatSize: number;
  onClick: (seat: CinemaSeat, e: Konva.KonvaEventObject<MouseEvent>) => void;
  onContextMenu: (seat: CinemaSeat, e: Konva.KonvaEventObject<MouseEvent>) => void;
}

function Seat({ seat, x, y, isSelected, isEditing, seatSize, onClick, onContextMenu }: SeatProps) {
  const colors = isSelected ? SEAT_COLORS.selected : SEAT_COLORS[seat.type];
  const [isHovered, setIsHovered] = useState(false);

  return (
    <Group
      x={x}
      y={y}
      onClick={(e) => onClick(seat, e)}
      onContextMenu={(e) => onContextMenu(seat, e)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ cursor: 'pointer' }}
    >
      {/* Seat back */}
      <Rect
        x={0}
        y={0}
        width={seatSize}
        height={seatSize * 0.4}
        fill={colors.fill}
        stroke={colors.stroke}
        strokeWidth={1}
        cornerRadius={3}
        shadowColor={isHovered ? '#fff' : undefined}
        shadowBlur={isHovered ? 4 : 0}
      />
      {/* Seat bottom */}
      <Rect
        x={2}
        y={seatSize * 0.35}
        width={seatSize - 4}
        height={seatSize * 0.5}
        fill={colors.fill}
        stroke={colors.stroke}
        strokeWidth={1}
        cornerRadius={2}
      />
      {/* Wheelchair icon - centered within seat bounds */}
      {seat.type === 'wheelchair' && (
        <Text
          x={seatSize / 2}
          y={seatSize * 0.45}
          text="♿"
          fontSize={Math.max(6, seatSize * 0.35)}
          fill="#fff"
          align="center"
          verticalAlign="middle"
          offsetX={4}
          offsetY={4}
        />
      )}
      {/* Edit indicator */}
      {isEditing && isHovered && (
        <Rect
          x={-2}
          y={-2}
          width={seatSize + 4}
          height={seatSize + 4}
          stroke="#fff"
          strokeWidth={2}
          dash={[4, 2]}
          fill="transparent"
        />
      )}
    </Group>
  );
}


// ============================================
// Screen Component
// ============================================

interface ScreenProps {
  x: number;
  y: number;
  width: number;
}

function Screen({ x, y, width }: ScreenProps) {
  return (
    <Group x={x} y={y}>
      {/* Screen as a curved line representing the screen/stage */}
      <Line
        points={[
          0, SCREEN_HEIGHT / 2,
          width * 0.1, SCREEN_HEIGHT / 2 - 8,
          width * 0.3, SCREEN_HEIGHT / 2 - 12,
          width * 0.5, SCREEN_HEIGHT / 2 - 14,
          width * 0.7, SCREEN_HEIGHT / 2 - 12,
          width * 0.9, SCREEN_HEIGHT / 2 - 8,
          width, SCREEN_HEIGHT / 2,
        ]}
        stroke="#6b7280"
        strokeWidth={4}
        lineCap="round"
        lineJoin="round"
        tension={0.3}
      />
      {/* Glow effect line */}
      <Line
        points={[
          0, SCREEN_HEIGHT / 2,
          width * 0.1, SCREEN_HEIGHT / 2 - 8,
          width * 0.3, SCREEN_HEIGHT / 2 - 12,
          width * 0.5, SCREEN_HEIGHT / 2 - 14,
          width * 0.7, SCREEN_HEIGHT / 2 - 12,
          width * 0.9, SCREEN_HEIGHT / 2 - 8,
          width, SCREEN_HEIGHT / 2,
        ]}
        stroke="#9ca3af"
        strokeWidth={2}
        lineCap="round"
        lineJoin="round"
        tension={0.3}
      />
    </Group>
  );
}

// ============================================
// Main Component
// ============================================

export function CinemaLayoutEditor({
  initialData,
  width = 900,
  height = 700,
  editable = true,
  onLayoutChange,
  onSeatSelect,
  selectedSeats: externalSelectedSeats,
  occupiedSeats = [],
}: CinemaLayoutEditorProps) {
  const stageRef = useRef<Konva.Stage>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [layoutData, setLayoutData] = useState<CinemaLayoutData>(
    initialData || generateDefaultLayout()
  );
  const [selectedSeats, setSelectedSeats] = useState<Set<string>>(
    new Set(externalSelectedSeats?.map(s => s.id) || [])
  );
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [editMode, setEditMode] = useState<'select' | 'add' | 'remove' | 'type' | 'row'>('select');
  const [selectedSeatType, setSelectedSeatType] = useState<SeatType>('standard');
  // Context menu state for right-click actions (for future use)
  const [, setContextMenu] = useState<{ x: number; y: number; seat: CinemaSeat } | null>(null);
  // Row configuration panel state
  const [selectedRowConfig, setSelectedRowConfig] = useState<{ row: CinemaRow; sectionId: string } | null>(null);
  // Show layout sidebar
  const [showLayoutSidebar, setShowLayoutSidebar] = useState(false);
  // Selected row in sidebar
  const [selectedRowLabel, setSelectedRowLabel] = useState<string | null>(null);
  // Fullscreen mode
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Sync internal layoutData with initialData prop when it changes (for external sample buttons)
  // Use refs to prevent infinite loops with onLayoutChange
  const isSyncingFromExternalRef = useRef(false);
  const prevInitialDataRef = useRef<CinemaLayoutData | undefined>(initialData);
  useEffect(() => {
    if (initialData && initialData !== prevInitialDataRef.current) {
      prevInitialDataRef.current = initialData;
      isSyncingFromExternalRef.current = true;
      setLayoutData(initialData);
      // Reset the flag after a short delay to allow the state update to complete
      requestAnimationFrame(() => {
        isSyncingFromExternalRef.current = false;
      });
    }
  }, [initialData]);

  // Handle escape key to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  // Calculate fullscreen dimensions
  const getCanvasDimensions = useCallback(() => {
    if (isFullscreen) {
      const padding = 100; // Leave some padding for toolbar
      return {
        width: typeof window !== 'undefined' ? window.innerWidth - (showLayoutSidebar ? 296 : 0) - 40 : width,
        height: typeof window !== 'undefined' ? window.innerHeight - padding : height,
      };
    }
    return {
      width: showLayoutSidebar ? width - 296 : width,
      height,
    };
  }, [isFullscreen, showLayoutSidebar, width, height]);

  const canvasDimensions = getCanvasDimensions();



  // Handle seat click
  const handleSeatClick = useCallback((seat: CinemaSeat, e: Konva.KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;

    if (editMode === 'remove') {
      // Remove seat
      setLayoutData(prev => ({
        ...prev,
        sections: prev.sections.map(section => ({
          ...section,
          rows: section.rows.map(row => ({
            ...row,
            seats: row.seats.filter(s => s.id !== seat.id),
          })),
        })),
      }));
      return;
    }

    if (editMode === 'type') {
      // Change seat type
      setLayoutData(prev => ({
        ...prev,
        sections: prev.sections.map(section => ({
          ...section,
          rows: section.rows.map(row => ({
            ...row,
            seats: row.seats.map(s =>
              s.id === seat.id ? { ...s, type: selectedSeatType } : s
            ),
          })),
        })),
      }));
      return;
    }

    // Select mode
    const isShiftKey = e.evt.shiftKey;
    setSelectedSeats(prev => {
      const next = new Set(isShiftKey ? prev : []);
      if (next.has(seat.id)) {
        next.delete(seat.id);
      } else {
        next.add(seat.id);
      }
      return next;
    });
  }, [editMode, selectedSeatType]);

  // Handle context menu
  const handleContextMenu = useCallback((seat: CinemaSeat, e: Konva.KonvaEventObject<MouseEvent>) => {
    e.evt.preventDefault();
    e.cancelBubble = true;

    if (!editable) return;

    const stage = stageRef.current;
    if (!stage) return;

    const pos = stage.getPointerPosition();
    if (pos) {
      setContextMenu({ x: pos.x, y: pos.y, seat });
    }
  }, [editable]);



  // Notify parent of layout changes (skip when syncing from external initialData to prevent loops)
  useEffect(() => {
    if (!isSyncingFromExternalRef.current) {
      onLayoutChange?.(layoutData);
    }
  }, [layoutData, onLayoutChange]);

  // Notify parent of selection changes
  useEffect(() => {
    if (onSeatSelect) {
      const allSeats: CinemaSeat[] = [];
      layoutData.sections.forEach(section => {
        section.rows.forEach(row => {
          row.seats.forEach(seat => {
            if (selectedSeats.has(seat.id)) {
              allSeats.push(seat);
            }
          });
        });
      });
      onSeatSelect(allSeats);
    }
  }, [selectedSeats, layoutData, onSeatSelect]);

  // Add row handler - supports 'before' or 'after' position relative to reference row
  const handleAddRow = useCallback((sectionId: string, referenceRowLabel?: string, position: 'before' | 'after' = 'after') => {
    setLayoutData(prev => ({
      ...prev,
      sections: prev.sections.map(section => {
        if (section.id !== sectionId) return section;

        // Find reference row index
        const refIdx = referenceRowLabel
          ? section.rows.findIndex(r => r.label === referenceRowLabel)
          : -1;

        // Calculate insert index
        let insertIdx: number;
        if (refIdx === -1) {
          insertIdx = section.rows.length; // Add at end if no reference
        } else if (position === 'before') {
          insertIdx = refIdx;
        } else {
          insertIdx = refIdx + 1;
        }

        // Generate new unique label
        const existingLabels = new Set(section.rows.map(r => r.label));
        let newLabel = 'A';
        // Find first available letter
        for (let i = 0; i < 26; i++) {
          const candidate = String.fromCharCode(65 + i);
          if (!existingLabels.has(candidate)) {
            newLabel = candidate;
            break;
          }
        }
        // If all single letters used, use double letters
        if (existingLabels.has(newLabel)) {
          for (let i = 0; i < 26; i++) {
            const candidate = String.fromCharCode(65 + i) + String.fromCharCode(65 + i);
            if (!existingLabels.has(candidate)) {
              newLabel = candidate;
              break;
            }
          }
        }

        // Use the first column group from the section as default
        const sectionGroups = section.columnGroups || [];
        const defaultGroupId = sectionGroups[0]?.id || 'center';

        const newRow: CinemaRow = {
          label: newLabel,
          alignment: 'center',
          seats: Array.from({ length: 10 }, (_, i) => ({
            id: `${newLabel}-${i + 1}`,
            row: newLabel,
            col: i + 1,
            groupId: defaultGroupId,
            type: 'standard' as SeatType,
          })),
        };

        const newRows = [...section.rows];
        newRows.splice(insertIdx, 0, newRow);

        return { ...section, rows: newRows };
      }),
    }));
  }, []);

  // Update row configuration handler (now uses dynamic column groups)
  const handleUpdateRow = useCallback((sectionId: string, rowLabel: string, seatCounts: Record<string, number>) => {
    setLayoutData(prev => ({
      ...prev,
      sections: prev.sections.map(section => {
        if (section.id !== sectionId) return section;

        return {
          ...section,
          rows: section.rows.map(row => {
            if (row.label !== rowLabel) return row;

            // Group existing seats by groupId for type preservation
            const existingSeatsByGroup: Record<string, CinemaSeat[]> = {};
            row.seats.forEach(seat => {
              if (!existingSeatsByGroup[seat.groupId]) {
                existingSeatsByGroup[seat.groupId] = [];
              }
              existingSeatsByGroup[seat.groupId].push(seat);
            });

            // Generate new seats based on counts, preserving existing seat types
            const newSeats: CinemaSeat[] = [];

            // Use section's column groups
            const sectionGroups = section.columnGroups || [];
            sectionGroups.forEach((group: ColumnGroup) => {
              const count = seatCounts[group.id] || 0;
              const existingSeats = existingSeatsByGroup[group.id] || [];

              for (let i = 0; i < count; i++) {
                // Preserve existing seat if it exists at this position
                const existingSeat = existingSeats[i];
                newSeats.push({
                  id: `${rowLabel}-${group.id}-${i + 1}`,
                  row: rowLabel,
                  col: i + 1,
                  groupId: group.id,
                  type: existingSeat?.type || 'standard',
                });
              }
            });

            return { ...row, seats: newSeats };
          }),
        };
      }),
    }));
  }, []);

  // Delete row handler
  const handleDeleteRow = useCallback((sectionId: string, rowLabel: string) => {
    setLayoutData(prev => ({
      ...prev,
      sections: prev.sections.map(section => {
        if (section.id !== sectionId) return section;
        return {
          ...section,
          rows: section.rows.filter(row => row.label !== rowLabel),
        };
      }),
    }));
  }, []);

  // Toggle pathway after row handler
  const handleTogglePathway = useCallback((sectionId: string, rowLabel: string) => {
    setLayoutData(prev => ({
      ...prev,
      sections: prev.sections.map(section => {
        if (section.id !== sectionId) return section;
        return {
          ...section,
          rows: section.rows.map(row => {
            if (row.label !== rowLabel) return row;
            return { ...row, isPathwayAfter: !row.isPathwayAfter };
          }),
        };
      }),
    }));
  }, []);

  // Update column groups handler for a specific section
  const handleUpdateSectionColumnGroups = useCallback((sectionId: string, groups: ColumnGroup[]) => {
    setLayoutData(prev => ({
      ...prev,
      sections: prev.sections.map(section =>
        section.id === sectionId ? { ...section, columnGroups: groups } : section
      ),
    }));
  }, []);

  // Add section handler
  const handleAddSection = useCallback(() => {
    setLayoutData(prev => {
      const newId = `section-${Date.now()}`;
      // New sections get default column groups
      const newColumnGroups: ColumnGroup[] = [
        { id: 'left', name: 'Left', maxSeats: 6, gapAfter: 30, alignment: 'right' },
        { id: 'center', name: 'Center', maxSeats: 16, gapAfter: 30, alignment: 'center' },
        { id: 'right', name: 'Right', maxSeats: 6, gapAfter: 0, alignment: 'left' },
      ];
      const defaultGroupId = newColumnGroups[0]?.id || 'center';
      const newSection: CinemaSection = {
        id: newId,
        name: 'New Section',
        rows: [{
          label: 'A',
          alignment: 'center',
          seats: Array.from({ length: 10 }, (_, i) => ({
            id: `${newId}-A-${i + 1}`,
            row: 'A',
            col: i + 1,
            groupId: defaultGroupId,
            type: 'standard' as SeatType,
          })),
        }],
        position: 'main',
        columnGroups: newColumnGroups,
      };
      return {
        ...prev,
        sections: [...prev.sections, newSection],
      };
    });
  }, []);

  // Update section name handler
  const handleUpdateSectionName = useCallback((sectionId: string, name: string) => {
    setLayoutData(prev => ({
      ...prev,
      sections: prev.sections.map(section =>
        section.id === sectionId ? { ...section, name } : section
      ),
    }));
  }, []);

  // Select row handler
  const handleSelectRow = useCallback((_sectionId: string, rowLabel: string) => {
    setSelectedRowLabel(prev => prev === rowLabel ? null : rowLabel);
  }, []);

  // Calculate max row width for proper centering
  const calculateMaxRowWidth = useCallback(() => {
    const currentSeatSize = layoutData.seatSize ?? DEFAULT_SEAT_SIZE;
    const currentSeatGap = layoutData.seatGap ?? DEFAULT_SEAT_GAP;
    let maxWidth = 0;
    layoutData.sections.forEach((section) => {
      const sectionGroups = section.columnGroups || [];
      section.rows.forEach((row) => {
        const seatsByGroup: Record<string, CinemaSeat[]> = {};
        sectionGroups.forEach((g: ColumnGroup) => { seatsByGroup[g.id] = []; });
        row.seats.forEach(s => {
          if (seatsByGroup[s.groupId]) {
            seatsByGroup[s.groupId].push(s);
          }
        });

        let totalRowWidth = 0;
        let lastGroupHadSeats = false;
        sectionGroups.forEach((group: ColumnGroup, idx: number) => {
          const seats = seatsByGroup[group.id] || [];
          if (seats.length > 0) {
            if (lastGroupHadSeats && idx > 0) {
              const prevGroup = sectionGroups[idx - 1];
              totalRowWidth += prevGroup.gapAfter;
            }
            totalRowWidth += seats.length * (currentSeatSize + currentSeatGap);
            lastGroupHadSeats = true;
          }
        });

        maxWidth = Math.max(maxWidth, totalRowWidth);
      });
    });
    return maxWidth;
  }, [layoutData]);

  // Auto-fit content to view when layout changes
  useEffect(() => {
    const maxRowWidth = calculateMaxRowWidth();
    const contentWidth = maxRowWidth + ROW_LABEL_WIDTH * 2 + 60;
    const visibleWidth = showLayoutSidebar ? width - 296 : width;

    if (contentWidth > visibleWidth) {
      // Calculate zoom to fit content with some padding
      const fitZoom = Math.max(0.5, (visibleWidth - 20) / contentWidth);
      setZoom(fitZoom);
      // Center the content
      setOffset({ x: (visibleWidth - contentWidth * fitZoom) / 2, y: 0 });
    } else {
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    }
  }, [layoutData, calculateMaxRowWidth, showLayoutSidebar, width]);

  // Get display settings from layout data (with defaults)
  const seatSize = layoutData.seatSize ?? DEFAULT_SEAT_SIZE;
  const seatGap = layoutData.seatGap ?? DEFAULT_SEAT_GAP;
  const rowGap = layoutData.rowGap ?? DEFAULT_ROW_GAP;
  const rowHeight = seatSize + rowGap;

  // Render the seating layout using column groups
  const renderLayout = () => {
    const elements: React.ReactElement[] = [];
    let currentY = SCREEN_TOP_MARGIN + SCREEN_HEIGHT + 40;

    // Calculate content width - use max of prop width and max row width + margins
    const maxRowWidth = calculateMaxRowWidth();
    const contentWidth = Math.max(width, maxRowWidth + ROW_LABEL_WIDTH * 2 + 40);
    const centerX = contentWidth / 2;

    // Screen
    elements.push(
      <Screen
        key="screen"
        x={centerX - layoutData.screenWidth / 2}
        y={SCREEN_TOP_MARGIN}
        width={layoutData.screenWidth}
      />
    );

    layoutData.sections.forEach((section, sectionIdx) => {
      // Section gap
      if (sectionIdx > 0) currentY += 40;

      // Section header with name and row count
      elements.push(
        <Group key={`section-header-${section.id}`} x={0} y={currentY}>
          {/* Section name background */}
          <Rect
            x={centerX - 100}
            y={0}
            width={200}
            height={24}
            fill="rgba(59, 130, 246, 0.15)"
            cornerRadius={4}
          />
          {/* Section name */}
          <Text
            x={centerX}
            y={6}
            text={section.name}
            fontSize={12}
            fill="#9ca3af"
            fontStyle="bold"
            align="center"
            offsetX={50}
            width={100}
          />
          {/* Row count on the right */}
          <Text
            x={centerX + 55}
            y={6}
            text={`${section.rows.length} rows`}
            fontSize={10}
            fill="#6b7280"
          />
        </Group>
      );
      currentY += 32;

      // Use section-specific column groups
      const sectionGroups = section.columnGroups || [];

      section.rows.forEach((row) => {
        // Group seats by their groupId
        const seatsByGroup: Record<string, CinemaSeat[]> = {};
        sectionGroups.forEach((g: ColumnGroup) => { seatsByGroup[g.id] = []; });
        row.seats.forEach(s => {
          if (seatsByGroup[s.groupId]) {
            seatsByGroup[s.groupId].push(s);
          }
        });

        // Calculate total layout width using maxSeats for each column group
        // This ensures consistent column widths across all rows
        let totalLayoutWidth = 0;
        sectionGroups.forEach((group: ColumnGroup, idx: number) => {
          totalLayoutWidth += group.maxSeats * (seatSize + seatGap);
          if (idx < sectionGroups.length - 1) {
            totalLayoutWidth += group.gapAfter;
          }
        });

        // Calculate starting X (center the entire layout)
        const startX = centerX - totalLayoutWidth / 2;

        // Row label left (clickable in row edit mode)
        elements.push(
          <Group
            key={`label-l-${section.id}-${row.label}`}
            x={5}
            y={currentY}
            onClick={() => {
              if (editable && editMode === 'row') {
                setSelectedRowConfig({ row, sectionId: section.id });
              }
            }}
          >
            <Rect
              x={0}
              y={0}
              width={25}
              height={seatSize}
              fill={editMode === 'row' ? 'rgba(59, 130, 246, 0.2)' : 'transparent'}
              cornerRadius={3}
            />
            <Text
              x={2}
              y={seatSize / 2 - 6}
              text={row.label}
              fontSize={12}
              fill={editMode === 'row' ? '#3b82f6' : '#9ca3af'}
              fontStyle="bold"
            />
          </Group>
        );

        // Row label right (positioned at end of layout)
        const rowEndX = startX + totalLayoutWidth;
        elements.push(
          <Text
            key={`label-r-${section.id}-${row.label}`}
            x={rowEndX + 8}
            y={currentY + seatSize / 2 - 6}
            text={row.label}
            fontSize={12}
            fill="#9ca3af"
            fontStyle="bold"
          />
        );

        // Render seats by column group with per-group alignment
        let groupStartX = startX;
        sectionGroups.forEach((group: ColumnGroup, groupIdx: number) => {
          const seats = seatsByGroup[group.id] || [];
          const groupWidth = group.maxSeats * (seatSize + seatGap);
          const seatsWidth = seats.length * (seatSize + seatGap);
          const alignment = group.alignment || 'center';

          // Calculate seat offset within the group based on alignment
          let seatOffsetX: number;
          if (alignment === 'left') {
            seatOffsetX = 0;
          } else if (alignment === 'right') {
            seatOffsetX = groupWidth - seatsWidth;
          } else {
            // center
            seatOffsetX = (groupWidth - seatsWidth) / 2;
          }

          // Render seats within this group
          let seatX = groupStartX + seatOffsetX;
          seats.forEach((seat) => {
            const actualType = occupiedSeats.includes(seat.id) ? 'occupied' : seat.type;
            elements.push(
              <Seat
                key={seat.id}
                seat={{ ...seat, type: actualType }}
                x={seatX}
                y={currentY}
                isSelected={selectedSeats.has(seat.id)}
                isEditing={editable && editMode !== 'select'}
                seatSize={seatSize}
                onClick={handleSeatClick}
                onContextMenu={handleContextMenu}
              />
            );
            seatX += seatSize + seatGap;
          });

          // Move to next group (groupWidth + gap)
          groupStartX += groupWidth;
          if (groupIdx < sectionGroups.length - 1) {
            groupStartX += group.gapAfter;
          }
        });

        currentY += rowHeight;

        // Pathway after row
        if (row.isPathwayAfter) {
          currentY += 15;
        }
      });
    });

    return elements;
  };

  // Handle zoom
  const handleZoomIn = () => setZoom(z => Math.min(z + 0.1, 2));
  const handleZoomOut = () => setZoom(z => Math.max(z - 0.1, 0.5));

  // Handle wheel zoom
  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const scaleBy = 1.05;
    const stage = stageRef.current;
    if (!stage) return;

    const oldScale = zoom;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - offset.x) / oldScale,
      y: (pointer.y - offset.y) / oldScale,
    };

    const newScale = e.evt.deltaY < 0
      ? Math.min(oldScale * scaleBy, 2)
      : Math.max(oldScale / scaleBy, 0.5);

    setZoom(newScale);
    setOffset({
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    });
  };

  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        ...(isFullscreen ? {
          position: 'fixed',
          inset: 0,
          zIndex: 50,
          background: '#0a0a0a',
          padding: 16,
        } : {}),
      }}
    >
      {/* Fullscreen header with close button */}
      {isFullscreen && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 0',
        }}>
          <h2 style={{ color: '#fff', margin: 0, fontSize: 18, fontWeight: 600 }}>
            Theatre Layout Editor
          </h2>
          <button
            onClick={() => setIsFullscreen(false)}
            style={{
              padding: '8px 16px',
              background: '#374151',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            ✕ Exit Fullscreen (Esc)
          </button>
        </div>
      )}

      {/* Toolbar */}
      {editable && (
        <div style={{
          display: 'flex',
          gap: 8,
          padding: '8px 12px',
          background: '#1f2937',
          borderRadius: 8,
          alignItems: 'center',
          flexWrap: 'wrap',
        }}>
          <span style={{ color: '#9ca3af', fontSize: 12, marginRight: 8 }}>Mode:</span>
          {(['select', 'row', 'remove', 'type'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setEditMode(mode)}
              style={{
                padding: '6px 12px',
                background: editMode === mode ? '#3b82f6' : '#374151',
                color: '#fff',
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 12,
                textTransform: 'capitalize',
              }}
            >
              {mode === 'type' ? 'Seat Type' : mode === 'row' ? 'Edit Row' : mode}
            </button>
          ))}

          {editMode === 'type' && (
            <>
              <span style={{ color: '#9ca3af', fontSize: 12, marginLeft: 16 }}>Seat Type:</span>
              {(['standard', 'dbox', 'wheelchair', 'unavailable'] as SeatType[]).map(type => (
                <button
                  key={type}
                  onClick={() => setSelectedSeatType(type)}
                  style={{
                    padding: '6px 12px',
                    background: selectedSeatType === type ? SEAT_COLORS[type].fill : '#374151',
                    color: '#fff',
                    border: selectedSeatType === type ? `2px solid ${SEAT_COLORS[type].stroke}` : 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                    fontSize: 12,
                    textTransform: 'capitalize',
                  }}
                >
                  {type === 'dbox' ? 'D-BOX' : type}
                </button>
              ))}
            </>
          )}

          {editMode === 'row' && (
            <span style={{ color: '#6b7280', fontSize: 11, marginLeft: 8 }}>
              Click a row label (A, B, C...) to configure
            </span>
          )}

          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              onClick={() => setShowLayoutSidebar(!showLayoutSidebar)}
              style={{
                padding: '6px 12px',
                background: showLayoutSidebar ? '#3b82f6' : '#374151',
                color: '#fff',
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              📋 Layout
            </button>
            <button
              onClick={() => handleAddRow('orchestra')}
              style={{
                padding: '6px 12px',
                background: '#10b981',
                color: '#fff',
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              + Add Row
            </button>
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              style={{
                padding: '6px 12px',
                background: isFullscreen ? '#3b82f6' : '#374151',
                color: '#fff',
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 12,
              }}
              title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Fullscreen'}
            >
              {isFullscreen ? '⛶' : '⛶'}
            </button>
          </div>
        </div>
      )}

      {/* Main content area with optional sidebar */}
      <div style={{ display: 'flex', gap: 16, flex: isFullscreen ? 1 : undefined, minHeight: 0 }}>
        {/* Layout Editor Sidebar */}
        {editable && showLayoutSidebar && (
          <LayoutEditorSidebar
            layoutData={layoutData}
            selectedRowLabel={selectedRowLabel}
            onSelectRow={handleSelectRow}
            onUpdateRow={handleUpdateRow}
            onDeleteRow={handleDeleteRow}
            onTogglePathway={handleTogglePathway}
            onAddRow={handleAddRow}
            onAddSection={handleAddSection}
            onUpdateSectionName={handleUpdateSectionName}
            onUpdateSectionColumnGroups={handleUpdateSectionColumnGroups}
          />
        )}

        {/* Canvas */}
        <div style={{
          flex: 1,
          background: '#0a0a0a',
          borderRadius: isFullscreen ? 0 : 8,
          overflow: 'hidden',
          position: 'relative',
        }}>
          <Stage
            ref={stageRef}
            width={canvasDimensions.width}
            height={canvasDimensions.height}
            scaleX={zoom}
            scaleY={zoom}
            x={offset.x}
            y={offset.y}
            draggable
            onWheel={handleWheel}
            onClick={() => setContextMenu(null)}
          >
            <Layer>
              {renderLayout()}
            </Layer>
          </Stage>

        {/* Zoom controls */}
        <div style={{
          position: 'absolute',
          bottom: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          background: 'rgba(0,0,0,0.7)',
          padding: '8px 16px',
          borderRadius: 20,
        }}>
          <button
            onClick={handleZoomOut}
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'transparent',
              border: '2px solid #9ca3af',
              color: '#9ca3af',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
            }}
          >
            −
          </button>
          <span style={{ color: '#9ca3af', fontSize: 14, minWidth: 50, textAlign: 'center' }}>
            Zoom
          </span>
          <button
            onClick={handleZoomIn}
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'transparent',
              border: '2px solid #9ca3af',
              color: '#9ca3af',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
            }}
          >
            +
          </button>
        </div>

        {/* Display Settings - Seat Size & Spacing (bottom-left, collapsible) */}
        {editable && (
          <div style={{
            position: 'absolute',
            bottom: 16,
            left: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            background: 'linear-gradient(135deg, rgba(17,24,39,0.95) 0%, rgba(31,41,55,0.95) 100%)',
            padding: '14px 18px',
            borderRadius: 12,
            minWidth: 200,
            boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
            border: '1px solid rgba(75,85,99,0.3)',
          }}>
            {/* Header with icon */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
              <span style={{ fontSize: 14 }}>⚙️</span>
              <span style={{ color: '#e5e7eb', fontSize: 12, fontWeight: 600, letterSpacing: '0.5px' }}>Display Settings</span>
            </div>

            {/* Seat Size - expanded range 10-60 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ color: '#9ca3af', fontSize: 11, width: 75, display: 'flex', alignItems: 'center', gap: 4 }}>
                <span>📐</span> Seat Size
              </span>
              <input
                type="range"
                min="10"
                max="60"
                value={seatSize}
                onChange={(e) => {
                  const newSize = parseInt(e.target.value);
                  setLayoutData(prev => ({ ...prev, seatSize: newSize }));
                }}
                style={{
                  flex: 1,
                  cursor: 'pointer',
                  height: 4,
                  borderRadius: 2,
                  appearance: 'none',
                  background: 'linear-gradient(to right, #3b82f6, #8b5cf6)',
                }}
              />
              <span style={{
                color: '#fff',
                fontSize: 11,
                width: 36,
                textAlign: 'right',
                background: 'rgba(59,130,246,0.2)',
                padding: '2px 6px',
                borderRadius: 4,
              }}>{seatSize}px</span>
            </div>

            {/* Seat Gap - expanded range 0-24 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ color: '#9ca3af', fontSize: 11, width: 75, display: 'flex', alignItems: 'center', gap: 4 }}>
                <span>↔️</span> Seat Gap
              </span>
              <input
                type="range"
                min="0"
                max="24"
                value={seatGap}
                onChange={(e) => {
                  const newGap = parseInt(e.target.value);
                  setLayoutData(prev => ({ ...prev, seatGap: newGap }));
                }}
                style={{
                  flex: 1,
                  cursor: 'pointer',
                  height: 4,
                  borderRadius: 2,
                }}
              />
              <span style={{
                color: '#fff',
                fontSize: 11,
                width: 36,
                textAlign: 'right',
                background: 'rgba(59,130,246,0.2)',
                padding: '2px 6px',
                borderRadius: 4,
              }}>{seatGap}px</span>
            </div>

            {/* Row Gap - expanded range 0-40 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ color: '#9ca3af', fontSize: 11, width: 75, display: 'flex', alignItems: 'center', gap: 4 }}>
                <span>↕️</span> Row Gap
              </span>
              <input
                type="range"
                min="0"
                max="40"
                value={rowGap}
                onChange={(e) => {
                  const newGap = parseInt(e.target.value);
                  setLayoutData(prev => ({ ...prev, rowGap: newGap }));
                }}
                style={{
                  flex: 1,
                  cursor: 'pointer',
                  height: 4,
                  borderRadius: 2,
                }}
              />
              <span style={{
                color: '#fff',
                fontSize: 11,
                width: 36,
                textAlign: 'right',
                background: 'rgba(59,130,246,0.2)',
                padding: '2px 6px',
                borderRadius: 4,
              }}>{rowGap}px</span>
            </div>

            {/* Preset buttons */}
            <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
              <button
                onClick={() => {
                  setLayoutData(prev => ({ ...prev, seatSize: 18, seatGap: 2, rowGap: 6 }));
                }}
                style={{
                  flex: 1,
                  padding: '5px 8px',
                  background: 'rgba(59,130,246,0.2)',
                  color: '#93c5fd',
                  border: '1px solid rgba(59,130,246,0.3)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 10,
                  fontWeight: 500,
                }}
                title="Compact layout for large venues"
              >
                🔍 Compact
              </button>
              <button
                onClick={() => {
                  setLayoutData(prev => ({
                    ...prev,
                    seatSize: DEFAULT_SEAT_SIZE,
                    seatGap: DEFAULT_SEAT_GAP,
                    rowGap: DEFAULT_ROW_GAP,
                  }));
                }}
                style={{
                  flex: 1,
                  padding: '5px 8px',
                  background: 'rgba(34,197,94,0.2)',
                  color: '#86efac',
                  border: '1px solid rgba(34,197,94,0.3)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 10,
                  fontWeight: 500,
                }}
                title="Default balanced layout"
              >
                ✓ Default
              </button>
              <button
                onClick={() => {
                  setLayoutData(prev => ({ ...prev, seatSize: 32, seatGap: 8, rowGap: 16 }));
                }}
                style={{
                  flex: 1,
                  padding: '5px 8px',
                  background: 'rgba(168,85,247,0.2)',
                  color: '#c4b5fd',
                  border: '1px solid rgba(168,85,247,0.3)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 10,
                  fontWeight: 500,
                }}
                title="Spacious layout for better visibility"
              >
                🔎 Spacious
              </button>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Legend - Improved with better styling and responsiveness */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: 16,
        padding: '14px 20px',
        background: 'linear-gradient(135deg, #111827 0%, #1f2937 100%)',
        borderRadius: 12,
        flexWrap: 'wrap',
        boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
      }}>
        <LegendItem color={SEAT_COLORS.standard.fill} label="🪑 Standard" />
        <LegendItem color={SEAT_COLORS.dbox.fill} label="🎬 D-BOX" />
        <LegendItem color={SEAT_COLORS.wheelchair.fill} label="♿ Wheelchair" />
        <LegendItem color={SEAT_COLORS.occupied.fill} label="🚫 Occupied" />
        {selectedSeats.size > 0 && (
          <LegendItem color={SEAT_COLORS.selected.fill} label="✓ Selected" />
        )}
      </div>

      {/* Selection info - Improved styling */}
      {selectedSeats.size > 0 && (
        <div style={{
          padding: '14px 20px',
          background: 'linear-gradient(135deg, #065f46 0%, #047857 100%)',
          borderRadius: 12,
          color: '#fff',
          fontSize: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          boxShadow: '0 2px 8px rgba(16,185,129,0.3)',
        }}>
          <span style={{
            background: 'rgba(255,255,255,0.2)',
            padding: '4px 12px',
            borderRadius: 20,
            fontWeight: 'bold',
            fontSize: 16,
          }}>
            {selectedSeats.size}
          </span>
          <span>
            seat{selectedSeats.size > 1 ? 's' : ''} selected:{' '}
            <span style={{ opacity: 0.9 }}>
              {Array.from(selectedSeats).slice(0, 8).join(', ')}
              {selectedSeats.size > 8 && ` +${selectedSeats.size - 8} more`}
            </span>
          </span>
        </div>
      )}

      {/* Row Configuration Panel */}
      {selectedRowConfig && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          zIndex: 99,
        }}>
          <RowConfigPanel
            row={selectedRowConfig.row}
            sectionId={selectedRowConfig.sectionId}
            columnGroups={layoutData.sections.find(s => s.id === selectedRowConfig.sectionId)?.columnGroups || []}
            onUpdateRow={handleUpdateRow}
            onDeleteRow={handleDeleteRow}
            onTogglePathway={handleTogglePathway}
            onClose={() => setSelectedRowConfig(null)}
          />
        </div>
      )}
    </div>
  );
}

// ============================================
// Legend Item Component
// ============================================

interface LegendItemProps {
  color: string;
  label: string;
  icon?: string;
}

function LegendItem({ color, label }: LegendItemProps) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '6px 12px',
      background: 'rgba(255,255,255,0.05)',
      borderRadius: 8,
      transition: 'all 0.2s ease',
    }}>
      <div style={{
        width: 20,
        height: 16,
        background: color,
        borderRadius: 4,
        boxShadow: `0 2px 4px ${color}40`,
      }} />
      <span style={{ color: '#e5e7eb', fontSize: 13, fontWeight: 500 }}>{label}</span>
    </div>
  );
}

export default CinemaLayoutEditor;