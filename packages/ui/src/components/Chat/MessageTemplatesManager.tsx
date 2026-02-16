'use client';

import React, { useState } from 'react';
import { Plus, Edit2, Trash2, X, Check, MessageSquare, Tag, Zap } from 'lucide-react';
import { Button } from '../Button';

export interface MessageTemplate {
  id: number;
  business_id?: number;
  user_id?: number;
  user_type: 'business' | 'customer' | 'admin';
  title: string;
  message: string;
  category?: string;
  shortcut?: string;
  is_system: boolean;
  is_shared: boolean;
  is_active: boolean;
  sort_order: number;
  use_count: number;
  last_used_at?: string;
  created_at: string;
  updated_at: string;
}

export interface MessageTemplatesManagerProps {
  templates: MessageTemplate[];
  onUseTemplate: (template: MessageTemplate) => void;
  onCreateTemplate?: (data: { title: string; message: string; category?: string; shortcut?: string }) => void;
  onUpdateTemplate?: (id: number, data: Partial<MessageTemplate>) => void;
  onDeleteTemplate?: (id: number) => void;
  canManage?: boolean;
  loading?: boolean;
  className?: string;
}

const CATEGORIES = ['greeting', 'closing', 'support', 'order', 'booking', 'general'];

export const MessageTemplatesManager: React.FC<MessageTemplatesManagerProps> = ({
  templates,
  onUseTemplate,
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  canManage = true,
  loading = false,
  className = '',
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ title: '', message: '', category: '', shortcut: '' });
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const handleCreate = () => {
    if (formData.title.trim() && formData.message.trim() && onCreateTemplate) {
      onCreateTemplate({
        title: formData.title.trim(),
        message: formData.message.trim(),
        category: formData.category || undefined,
        shortcut: formData.shortcut || undefined,
      });
      setFormData({ title: '', message: '', category: '', shortcut: '' });
      setShowAddForm(false);
    }
  };

  const handleUpdate = () => {
    if (editingId && formData.title.trim() && formData.message.trim() && onUpdateTemplate) {
      onUpdateTemplate(editingId, {
        title: formData.title.trim(),
        message: formData.message.trim(),
        category: formData.category || undefined,
        shortcut: formData.shortcut || undefined,
      });
      setEditingId(null);
      setFormData({ title: '', message: '', category: '', shortcut: '' });
    }
  };

  const startEdit = (template: MessageTemplate) => {
    setEditingId(template.id);
    setFormData({
      title: template.title,
      message: template.message,
      category: template.category || '',
      shortcut: template.shortcut || '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({ title: '', message: '', category: '', shortcut: '' });
    setShowAddForm(false);
  };

  const filteredTemplates = selectedCategory
    ? templates.filter(t => t.category === selectedCategory)
    : templates;

  const groupedTemplates = filteredTemplates.reduce((acc, template) => {
    const category = template.category || 'general';
    if (!acc[category]) acc[category] = [];
    acc[category].push(template);
    return acc;
  }, {} as Record<string, MessageTemplate[]>);

  if (loading) {
    return (
      <div className={`p-4 text-center text-text-muted ${className}`}>
        Loading templates...
      </div>
    );
  }

  return (
    <div className={`bg-surface border border-border rounded-lg ${className}`}>
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <MessageSquare size={18} className="text-primary" />
          <h3 className="font-medium">Message Templates</h3>
          <span className="text-xs text-text-muted">({templates.length})</span>
        </div>
        {canManage && onCreateTemplate && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAddForm(true)}
            disabled={showAddForm || editingId !== null}
          >
            <Plus size={14} className="mr-1" />
            Add Template
          </Button>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2 p-3 border-b border-border bg-background/50">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-2 py-1 text-xs rounded-full transition-colors ${
            selectedCategory === null
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-text-muted hover:bg-gray-200'
          }`}
        >
          All
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-2 py-1 text-xs rounded-full capitalize transition-colors ${
              selectedCategory === cat
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-text-muted hover:bg-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Add/Edit Form */}
      {(showAddForm || editingId !== null) && (
        <div className="p-4 border-b border-border bg-primary/5">
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Template title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <textarea
              placeholder="Template message"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
            <div className="flex gap-2">
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="flex-1 px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Select category</option>
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="/shortcut"
                value={formData.shortcut}
                onChange={(e) => setFormData({ ...formData, shortcut: e.target.value })}
                className="w-24 px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={cancelEdit}>
                <X size={14} className="mr-1" />
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={editingId !== null ? handleUpdate : handleCreate}
                disabled={!formData.title.trim() || !formData.message.trim()}
              >
                <Check size={14} className="mr-1" />
                {editingId !== null ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Templates List */}
      <div className="max-h-80 overflow-y-auto">
        {Object.entries(groupedTemplates).map(([category, catTemplates]) => (
          <div key={category}>
            <div className="px-4 py-2 bg-background/50 text-xs font-medium text-text-muted uppercase flex items-center gap-1">
              <Tag size={12} />
              {category}
            </div>
            {catTemplates.map((template) => (
              <div
                key={template.id}
                className="p-3 border-b border-border hover:bg-gray-50 transition-colors group"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => onUseTemplate(template)}
                    className="flex-1 text-left"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">{template.title}</span>
                      {template.is_system && (
                        <span className="px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-700 rounded">System</span>
                      )}
                      {template.shortcut && (
                        <span className="px-1.5 py-0.5 text-[10px] bg-gray-100 text-gray-600 rounded font-mono">
                          {template.shortcut}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-text-muted line-clamp-2">{template.message}</p>
                    {template.use_count > 0 && (
                      <p className="text-[10px] text-text-muted mt-1 flex items-center gap-1">
                        <Zap size={10} />
                        Used {template.use_count} times
                      </p>
                    )}
                  </button>
                  {canManage && !template.is_system && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {onUpdateTemplate && (
                        <button
                          onClick={() => startEdit(template)}
                          className="p-1 text-text-muted hover:text-primary transition-colors"
                          title="Edit template"
                        >
                          <Edit2 size={14} />
                        </button>
                      )}
                      {onDeleteTemplate && (
                        <button
                          onClick={() => onDeleteTemplate(template.id)}
                          className="p-1 text-text-muted hover:text-error transition-colors"
                          title="Delete template"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
        {filteredTemplates.length === 0 && (
          <div className="p-8 text-center text-text-muted text-sm">
            No templates found
          </div>
        )}
      </div>
    </div>
  );
};

