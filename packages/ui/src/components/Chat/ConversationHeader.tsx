'use client';

import React from 'react';
import { ArrowLeft, Search, MoreVertical, Phone, Video, X } from 'lucide-react';
import { Button } from '../Button';
import { Badge } from '../Badge';

export interface ConversationHeaderProps {
  title: string;
  subtitle?: string;
  avatarUrl?: string;
  status?: 'active' | 'closed' | 'archived';
  isOnline?: boolean;
  onBack?: () => void;
  onSearch?: () => void;
  onClose?: () => void;
  onCall?: () => void;
  onVideoCall?: () => void;
  onMoreOptions?: () => void;
  showBackButton?: boolean;
  showSearchButton?: boolean;
  showCallButtons?: boolean;
  showCloseButton?: boolean;
  showMoreOptions?: boolean;
  className?: string;
}

export const ConversationHeader: React.FC<ConversationHeaderProps> = ({
  title,
  subtitle,
  avatarUrl,
  status,
  isOnline,
  onBack,
  onSearch,
  onClose,
  onCall,
  onVideoCall,
  onMoreOptions,
  showBackButton = true,
  showSearchButton = true,
  showCallButtons = false,
  showCloseButton = false,
  showMoreOptions = true,
  className = '',
}) => {
  const getStatusBadge = () => {
    if (!status) return null;
    const variants: Record<string, 'default' | 'success' | 'warning' | 'danger'> = {
      active: 'success',
      closed: 'default',
      archived: 'warning',
    };
    return (
      <Badge variant={variants[status]} size="sm">
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  return (
    <div className={`flex items-center justify-between px-4 py-3 bg-surface border-b border-border ${className}`}>
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {showBackButton && onBack && (
          <Button variant="ghost" size="sm" onClick={onBack} className="shrink-0">
            <ArrowLeft size={20} />
          </Button>
        )}

        {avatarUrl ? (
          <div className="relative shrink-0">
            <img src={avatarUrl} alt={title} className="w-10 h-10 rounded-full object-cover" />
            {isOnline !== undefined && (
              <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
            )}
          </div>
        ) : (
          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
              {title.charAt(0).toUpperCase()}
            </div>
            {isOnline !== undefined && (
              <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
            )}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-text truncate">{title}</h3>
            {getStatusBadge()}
          </div>
          {subtitle && <p className="text-sm text-text-muted truncate">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {showCallButtons && onCall && (
          <Button variant="ghost" size="sm" onClick={onCall}>
            <Phone size={18} />
          </Button>
        )}
        {showCallButtons && onVideoCall && (
          <Button variant="ghost" size="sm" onClick={onVideoCall}>
            <Video size={18} />
          </Button>
        )}
        {showSearchButton && onSearch && (
          <Button variant="ghost" size="sm" onClick={onSearch}>
            <Search size={18} />
          </Button>
        )}
        {showCloseButton && onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X size={18} />
          </Button>
        )}
        {showMoreOptions && onMoreOptions && (
          <Button variant="ghost" size="sm" onClick={onMoreOptions}>
            <MoreVertical size={18} />
          </Button>
        )}
      </div>
    </div>
  );
};

