/**
 * Rating Stars Component
 * Interactive star rating input and display
 */

'use client';

import React, { useState } from 'react';
import { clsx } from 'clsx';
import { Star } from 'lucide-react';

export interface RatingStarsProps {
  value: number;
  onChange?: (_rating: number) => void;
  maxRating?: number;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  readonly?: boolean;
  showValue?: boolean;
  label?: string;
  className?: string;
}

export const RatingStars: React.FC<RatingStarsProps> = ({
  value,
  onChange,
  maxRating = 5,
  size = 'md',
  disabled = false,
  readonly = false,
  showValue = false,
  label,
  className,
}) => {
  const [hoverValue, setHoverValue] = useState<number | null>(null);

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  const handleClick = (rating: number) => {
    if (!readonly && !disabled && onChange) {
      onChange(rating);
    }
  };

  const handleMouseEnter = (rating: number) => {
    if (!readonly && !disabled) {
      setHoverValue(rating);
    }
  };

  const handleMouseLeave = () => {
    setHoverValue(null);
  };

  const displayValue = hoverValue ?? value;

  return (
    <div className={clsx('flex flex-col gap-1', className)}>
      {label && (
        <label className="text-sm font-medium text-text">{label}</label>
      )}
      <div
        className="flex items-center gap-1"
        onMouseLeave={handleMouseLeave}
        data-testid="rating-stars"
      >
        {Array.from({ length: maxRating }, (_, index) => {
          const starValue = index + 1;
          const isFilled = starValue <= displayValue;

          return (
            <button
              key={starValue}
              type="button"
              onClick={() => handleClick(starValue)}
              onMouseEnter={() => handleMouseEnter(starValue)}
              disabled={disabled || readonly}
              className={clsx(
                'transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 rounded',
                {
                  'cursor-pointer hover:scale-110 transform transition-transform': !readonly && !disabled,
                  'cursor-default': readonly,
                  'cursor-not-allowed opacity-50': disabled,
                }
              )}
              aria-label={`Rate ${starValue} out of ${maxRating}`}
              data-testid={`rating-star-${starValue}`}
            >
              <Star
                className={clsx(
                  sizeClasses[size],
                  isFilled ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                )}
              />
            </button>
          );
        })}
        {showValue && (
          <span className="ml-2 text-sm text-text-muted">
            {value > 0 ? `${value}/${maxRating}` : 'Not rated'}
          </span>
        )}
      </div>
    </div>
  );
};

RatingStars.displayName = 'RatingStars';

