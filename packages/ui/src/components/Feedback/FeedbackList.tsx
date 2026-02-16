/**
 * Feedback List Component
 * Displays a list of feedback items with filtering
 */

'use client';

import React from 'react';
import { clsx } from 'clsx';
import { RatingStars } from './RatingStars';
import { Badge } from '../Badge';
import { Card } from '../Card';
import { Select } from '../Select';
import { Input } from '../Input';
import { MessageCircle, User, Calendar, Eye, EyeOff } from 'lucide-react';

export type FeedbackType = 'suggestion' | 'complaint' | 'compliment' | 'question' | 'general';
export type FeedbackStatus = 'pending' | 'in_review' | 'resolved' | 'closed' | 'archived';
export type FeedbackPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface FeedbackItem {
  id: number;
  feedbackType: FeedbackType;
  subject?: string;
  message: string;
  overallRating?: number;
  status: FeedbackStatus;
  priority: FeedbackPriority;
  isAnonymous: boolean;
  isPublic: boolean;
  userName?: string;
  businessName?: string;
  createdAt: string;
  responsesCount?: number;
}

export interface FeedbackListProps {
  items: FeedbackItem[];
	  onItemClick?: (_item: FeedbackItem) => void;
	  onFilterChange?: (_filters: FeedbackFilters) => void;
  filters?: FeedbackFilters;
  showFilters?: boolean;
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
}

export interface FeedbackFilters {
  status?: FeedbackStatus;
  type?: FeedbackType;
  priority?: FeedbackPriority;
  search?: string;
}

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_review', label: 'In Review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'suggestion', label: 'Suggestion' },
  { value: 'complaint', label: 'Complaint' },
  { value: 'compliment', label: 'Compliment' },
  { value: 'question', label: 'Question' },
  { value: 'general', label: 'General' },
];

const getStatusBadgeVariant = (status: FeedbackStatus): 'default' | 'success' | 'warning' | 'error' => {
  switch (status) {
    case 'resolved': return 'success';
    case 'in_review': return 'warning';
    case 'pending': return 'default';
    case 'closed': return 'default';
    default: return 'default';
  }
};

const getTypeBadgeVariant = (type: FeedbackType): 'default' | 'success' | 'warning' | 'error' => {
  switch (type) {
    case 'compliment': return 'success';
    case 'complaint': return 'error';
    case 'suggestion': return 'warning';
    default: return 'default';
  }
};

export const FeedbackList: React.FC<FeedbackListProps> = ({
  items,
  onItemClick,
  onFilterChange,
  filters = {},
  showFilters = true,
  isLoading = false,
  emptyMessage = 'No feedback found',
  className,
}) => {
  const handleFilterChange = (key: keyof FeedbackFilters, value: string) => {
    onFilterChange?.({ ...filters, [key]: value || undefined });
  };

  return (
    <div className={clsx('space-y-4', className)}>
      {/* Filters */}
      {showFilters && (
        <div className="flex flex-wrap gap-3" data-testid="feedback-filters">
          <div className="w-48">
            <Select
              name="status"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              options={STATUS_OPTIONS}
              placeholder="Filter by status"
              data-testid="status-filter"
            />
          </div>
          <div className="w-48">
            <Select
              name="feedback_type"
              value={filters.type || ''}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              options={TYPE_OPTIONS}
              placeholder="Filter by type"
              data-testid="type-filter"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <Input
              name="search"
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search feedback..."
              data-testid="feedback-search"
            />
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      )}

      {/* Empty State */}
      {!isLoading && items.length === 0 && (
        <div className="text-center py-12 text-text-muted">
          <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>{emptyMessage}</p>
        </div>
      )}

      {/* Feedback Items */}
      {!isLoading && items.length > 0 && (
        <div className="space-y-3" data-testid="feedback-list">
          {items.map((item) => (
            <FeedbackListItem key={item.id} item={item} onClick={onItemClick} />
          ))}
        </div>
      )}
    </div>
  );
};

// Individual Feedback Item
interface FeedbackListItemProps {
  item: FeedbackItem;
	  onClick?: (_item: FeedbackItem) => void;
}

const FeedbackListItem: React.FC<FeedbackListItemProps> = ({ item, onClick }) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <Card
      className={clsx('p-4 transition-colors feedback-card', onClick && 'cursor-pointer hover:bg-gray-50')}
      onClick={() => onClick?.(item)}
      data-testid="feedback-card"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Badge variant={getTypeBadgeVariant(item.feedbackType)}>
              {item.feedbackType}
            </Badge>
            <Badge variant={getStatusBadgeVariant(item.status)}>
              {item.status.replace('_', ' ')}
            </Badge>
            {item.isPublic ? (
              <span title="Public"><Eye className="w-4 h-4 text-text-muted" /></span>
            ) : (
              <span title="Private"><EyeOff className="w-4 h-4 text-text-muted" /></span>
            )}
          </div>

          {/* Subject/Message */}
          {item.subject && (
            <h4 className="font-medium text-text mb-1 truncate">{item.subject}</h4>
          )}
          <p className="text-sm text-text-muted line-clamp-2">{item.message}</p>

          {/* Meta */}
          <div className="flex items-center gap-4 mt-3 text-xs text-text-muted">
            {!item.isAnonymous && item.userName && (
              <span className="flex items-center gap-1">
                <User className="w-3 h-3" />
                {item.userName}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatDate(item.createdAt)}
            </span>
            {item.responsesCount !== undefined && item.responsesCount > 0 && (
              <span className="flex items-center gap-1">
                <MessageCircle className="w-3 h-3" />
                {item.responsesCount} response{item.responsesCount !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Rating */}
        {item.overallRating !== undefined && item.overallRating > 0 && (
          <div className="flex-shrink-0">
            <RatingStars value={item.overallRating} readonly size="sm" />
          </div>
        )}
      </div>
    </Card>
  );
};

FeedbackList.displayName = 'FeedbackList';

