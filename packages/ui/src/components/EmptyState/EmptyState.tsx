/**
 * Premium Empty State Component
 * Illustrated empty states with CTAs
 */

'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';

export interface EmptyStateProps {
  icon?: LucideIcon;
  emoji?: string;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  emoji,
  title,
  description,
  action,
  secondaryAction,
  className,
}) => {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center text-center py-12 px-4',
        className
      )}
    >
      {/* Icon or Emoji */}
      <div className="mb-6">
        {Icon ? (
          <div className="h-20 w-20 rounded-full bg-surface flex items-center justify-center">
            <Icon className="h-10 w-10 text-text-tertiary" />
          </div>
        ) : emoji ? (
          <div className="text-6xl mb-4 animate-fade-in">
            {emoji}
          </div>
        ) : null}
      </div>

      {/* Title */}
      <h3 className="text-xl font-display font-bold text-text-primary mb-2">
        {title}
      </h3>

      {/* Description */}
      <p className="text-text-secondary max-w-md mb-6">
        {description}
      </p>

      {/* Actions */}
      {(action || secondaryAction) && (
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {action && (
            <button
              onClick={action.onClick}
              className="px-6 py-3 rounded-xl bg-gradient-primary text-text font-semibold hover:shadow-lg hover:scale-105 transition-all duration-base"
            >
              {action.label}
            </button>
          )}
          {secondaryAction && (
            <button
              onClick={secondaryAction.onClick}
              className="px-6 py-3 rounded-xl bg-surface text-text-primary font-semibold hover:bg-border transition-all duration-base"
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

EmptyState.displayName = 'EmptyState';

