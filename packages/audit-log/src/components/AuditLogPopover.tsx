/**
 * Audit Log Popover Component
 * 
 * Displays audit logs in a compact popover
 */

'use client';

import React, { useRef, useEffect } from 'react';
import { X, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import type { AuditLogEntry } from '../types';
import { getAuditEventIcon, getAuditSeverityColor, getAuditEventLabel } from '../utils/audit-helpers';

interface AuditLogPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  logs: AuditLogEntry[];
  isLoading?: boolean;
  onViewAll?: () => void;
  maxItems?: number;
  anchorEl?: HTMLElement | null;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

export function AuditLogPopover({
  isOpen,
  onClose,
  logs,
  isLoading = false,
  onViewAll,
  maxItems = 10,
  anchorEl,
  position = 'bottom-right',
}: AuditLogPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node) &&
        anchorEl &&
        !anchorEl.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, anchorEl]);

  if (!isOpen) return null;

  const displayLogs = logs.slice(0, maxItems);

  const positionClasses = {
    'bottom-right': 'top-full right-0 mt-2',
    'bottom-left': 'top-full left-0 mt-2',
    'top-right': 'bottom-full right-0 mb-2',
    'top-left': 'bottom-full left-0 mb-2',
  };

  return (
    <div
      ref={popoverRef}
      className={`absolute ${positionClasses[position]} w-96 bg-white border border-gray-200 rounded-lg shadow-xl z-50`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-gray-900">Recent Activity</h3>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="max-h-96 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
          </div>
        ) : displayLogs.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-gray-500">
            No recent activity
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {displayLogs.map((log) => {
              const eventType = log.event_type || 'generic.read';
              return (
              <div key={log.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                <div className="flex items-start gap-3">
                  <span className="text-lg mt-0.5">{getAuditEventIcon(eventType)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-gray-900">
                        {getAuditEventLabel(eventType)}
                      </span>
                      <span className={`inline-flex px-1.5 py-0.5 text-xs font-medium rounded ${getAuditSeverityColor(log.severity)}`}>
                        {log.severity}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mb-1 line-clamp-2">
                      {log.description || log.action}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span>{log.actor_name || log.actor_email || `User #${log.actor_id}`}</span>
                      <span>•</span>
                      <span>{format(new Date(log.occurred_at), 'MMM d, HH:mm')}</span>
                    </div>
                  </div>
                </div>
              </div>
            );})}
          </div>
        )}
      </div>

      {/* Footer */}
      {onViewAll && logs.length > 0 && (
        <div className="px-4 py-3 border-t border-gray-200">
          <button
            onClick={onViewAll}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-lg transition-colors"
          >
            <span>View All Logs</span>
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

