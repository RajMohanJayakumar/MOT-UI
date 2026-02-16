'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Zap, Plus, X, Edit2 } from 'lucide-react';
import { Button } from '../Button';

export interface QuickReply {
  id: string;
  title: string;
  message: string;
  category?: string;
  isCustom?: boolean;
}

export interface QuickRepliesProps {
  replies: QuickReply[];
  onSelect: (reply: QuickReply) => void;
  onAdd?: (reply: Omit<QuickReply, 'id'>) => void;
  onRemove?: (id: string) => void;
  onEdit?: (reply: QuickReply) => void;
  showAddButton?: boolean;
  showEditButtons?: boolean;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  className?: string;
}

const DEFAULT_QUICK_REPLIES: QuickReply[] = [
  { id: 'greeting', title: 'Greeting', message: 'Hello! How can I help you today?' },
  { id: 'thanks', title: 'Thanks', message: 'Thank you for reaching out!' },
  { id: 'wait', title: 'Please Wait', message: "I'm looking into this for you. Please hold on a moment." },
  { id: 'followup', title: 'Follow Up', message: 'Is there anything else I can help you with?' },
  { id: 'resolved', title: 'Resolved', message: 'I\'m glad I could help! Have a great day!' },
];

export const QuickReplies: React.FC<QuickRepliesProps> = ({
  replies = DEFAULT_QUICK_REPLIES,
  onSelect,
  onAdd,
  onRemove,
  onEdit,
  showAddButton = false,
  showEditButtons = false,
  collapsible = true,
  defaultExpanded = false,
  className = '',
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMessage, setNewMessage] = useState('');

  const handleAdd = () => {
    if (newTitle.trim() && newMessage.trim() && onAdd) {
      onAdd({ title: newTitle.trim(), message: newMessage.trim(), isCustom: true });
      setNewTitle('');
      setNewMessage('');
      setShowAddForm(false);
    }
  };

  const groupedReplies = replies.reduce((acc, reply) => {
    const category = reply.category || 'General';
    if (!acc[category]) acc[category] = [];
    acc[category].push(reply);
    return acc;
  }, {} as Record<string, QuickReply[]>);

  const hasMultipleCategories = Object.keys(groupedReplies).length > 1;

  return (
    <div className={`bg-surface border-t border-border ${className}`}>
      {collapsible && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between px-4 py-2 text-sm text-text-muted hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-primary" />
            <span>Quick Replies</span>
          </div>
          {isExpanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>
      )}

      {(!collapsible || isExpanded) && (
        <div className="p-3">
          {hasMultipleCategories ? (
            Object.entries(groupedReplies).map(([category, categoryReplies]) => (
              <div key={category} className="mb-3 last:mb-0">
                <p className="text-xs font-medium text-text-muted mb-2">{category}</p>
                <div className="flex flex-wrap gap-2">
                  {categoryReplies.map((reply) => (
                    <QuickReplyButton key={reply.id} reply={reply} onSelect={onSelect} onRemove={onRemove} onEdit={onEdit} showEditButtons={showEditButtons} />
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-wrap gap-2">
              {replies.map((reply) => (
                <QuickReplyButton key={reply.id} reply={reply} onSelect={onSelect} onRemove={onRemove} onEdit={onEdit} showEditButtons={showEditButtons} />
              ))}
            </div>
          )}

          {showAddButton && onAdd && (
            <>
              {showAddForm ? (
                <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Title (e.g., Greeting)"
                    className="w-full mb-2 px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Message text..."
                    rows={2}
                    className="w-full mb-2 px-3 py-2 text-sm border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>Cancel</Button>
                    <Button size="sm" onClick={handleAdd} disabled={!newTitle.trim() || !newMessage.trim()}>Add</Button>
                  </div>
                </div>
              ) : (
                <Button variant="ghost" size="sm" onClick={() => setShowAddForm(true)} className="mt-2 w-full">
                  <Plus size={16} className="mr-1" /> Add Quick Reply
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

interface QuickReplyButtonProps {
  reply: QuickReply;
  onSelect: (reply: QuickReply) => void;
  onRemove?: (id: string) => void;
  onEdit?: (reply: QuickReply) => void;
  showEditButtons?: boolean;
}

const QuickReplyButton: React.FC<QuickReplyButtonProps> = ({ reply, onSelect, onRemove, onEdit, showEditButtons }) => (
  <div className="group relative">
    <button
      onClick={() => onSelect(reply)}
      className="px-3 py-1.5 text-sm bg-primary/10 text-primary rounded-full hover:bg-primary/20 transition-colors"
      title={reply.message}
    >
      {reply.title}
    </button>
    {showEditButtons && reply.isCustom && (
      <div className="absolute -top-1 -right-1 hidden group-hover:flex gap-0.5">
        {onEdit && (
          <button onClick={() => onEdit(reply)} className="w-4 h-4 flex items-center justify-center bg-blue-500 text-white rounded-full text-xs">
            <Edit2 size={10} />
          </button>
        )}
        {onRemove && (
          <button onClick={() => onRemove(reply.id)} className="w-4 h-4 flex items-center justify-center bg-red-500 text-white rounded-full text-xs">
            <X size={10} />
          </button>
        )}
      </div>
    )}
  </div>
);

