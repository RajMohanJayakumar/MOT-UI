/**
 * CustomerNotesList Component - MOT UI Foundation
 * Displays a list of customer notes with type badges
 */

import React from 'react';
import { clsx } from 'clsx';
import type { CustomerNote, CustomerNoteType } from '@mot/types';

export interface CustomerNotesListProps {
  notes: CustomerNote[];
	  onNoteClick?: (_note: CustomerNote) => void;
	  onEditNote?: (_note: CustomerNote) => void;
	  onDeleteNote?: (_note: CustomerNote) => void;
  className?: string;
  showActions?: boolean;
}

const noteTypeConfig: Record<CustomerNoteType, { color: string; label: string }> = {
  general: { color: 'bg-gray-100 text-gray-800', label: 'General' },
  preference: { color: 'bg-blue-100 text-blue-800', label: 'Preference' },
  warning: { color: 'bg-red-100 text-red-800', label: 'Warning' },
  medical: { color: 'bg-purple-100 text-purple-800', label: 'Medical' },
  allergy: { color: 'bg-orange-100 text-orange-800', label: 'Allergy' },
  vip: { color: 'bg-yellow-100 text-yellow-800', label: 'VIP' },
  other: { color: 'bg-gray-100 text-gray-800', label: 'Other' },
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const PinIcon = () => (
  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
    <path d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" />
  </svg>
);

const EditIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
);

const DeleteIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

export const CustomerNotesList: React.FC<CustomerNotesListProps> = ({
  notes,
  onNoteClick,
  onEditNote,
  onDeleteNote,
  className,
  showActions = true,
}) => {
  if (notes.length === 0) {
    return (
      <div className={clsx('text-center py-8 text-text-muted', className)}>
        <p className="text-sm">No notes found</p>
      </div>
    );
  }

  // Sort notes: pinned first, then by date
  const sortedNotes = [...notes].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className={clsx('space-y-3', className)}>
      {sortedNotes.map((note) => {
        const config = noteTypeConfig[note.noteType] || noteTypeConfig.other;

        return (
          <div
            key={note.id}
            className={clsx(
              'bg-card-bg border border-card-border rounded-lg p-3',
              note.isPinned && 'border-l-4 border-l-primary',
              onNoteClick && 'cursor-pointer hover:shadow-md transition-shadow'
            )}
            onClick={() => onNoteClick?.(note)}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {note.isPinned && (
                    <span className="text-primary" title="Pinned">
                      <PinIcon />
                    </span>
                  )}
                  <span className={clsx('text-xs px-2 py-0.5 rounded-full', config.color)}>
                    {config.label}
                  </span>
                  {note.isInternal && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
                      Internal
                    </span>
                  )}
                </div>
                <p className="text-sm text-text whitespace-pre-wrap">{note.note}</p>
                <div className="mt-2 flex items-center gap-2 text-xs text-text-muted">
                  <span>{formatDate(note.createdAt)}</span>
                  {note.creator && <span>by {note.creator.name}</span>}
                </div>
              </div>

              {showActions && (onEditNote || onDeleteNote) && (
                <div className="flex items-center gap-1">
                  {onEditNote && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditNote(note);
                      }}
                      className="p-1 text-text-muted hover:text-primary transition-colors"
                      title="Edit note"
                    >
                      <EditIcon />
                    </button>
                  )}
                  {onDeleteNote && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteNote(note);
                      }}
                      className="p-1 text-text-muted hover:text-error transition-colors"
                      title="Delete note"
                    >
                      <DeleteIcon />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

CustomerNotesList.displayName = 'CustomerNotesList';

