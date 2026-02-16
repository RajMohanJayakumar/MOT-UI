/**
 * Premium Loading Skeleton Component
 * Shimmer loading states for content placeholders
 */

'use client';

import React from 'react';
import { clsx } from 'clsx';

export interface LoadingSkeletonProps {
  variant?: 'text' | 'circular' | 'rectangular' | 'card' | 'avatar' | 'button';
  width?: string | number;
  height?: string | number;
  className?: string;
  count?: number;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  variant = 'rectangular',
  width,
  height,
  className,
  count = 1,
}) => {
  const baseClasses = 'bg-surface shimmer';

  const variantClasses = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
    card: 'rounded-2xl h-64',
    avatar: 'rounded-full h-12 w-12',
    button: 'rounded-xl h-12',
  };

  const style: React.CSSProperties = {};
  if (width) style.width = typeof width === 'number' ? `${width}px` : width;
  if (height) style.height = typeof height === 'number' ? `${height}px` : height;

  const skeletonElement = (
    <div
      className={clsx(baseClasses, variantClasses[variant], className)}
      style={style}
    />
  );

  if (count === 1) {
    return skeletonElement;
  }

  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="mb-3 last:mb-0">
          {skeletonElement}
        </div>
      ))}
    </>
  );
};

LoadingSkeleton.displayName = 'LoadingSkeleton';

// Preset Skeleton Layouts
export const SkeletonCard: React.FC<{ className?: string }> = ({ className }) => (
  <div className={clsx('bg-white rounded-2xl shadow-md p-6 space-y-4', className)}>
    <LoadingSkeleton variant="rectangular" height={200} />
    <LoadingSkeleton variant="text" width="60%" />
    <LoadingSkeleton variant="text" width="80%" />
    <LoadingSkeleton variant="text" width="40%" />
  </div>
);

export const SkeletonList: React.FC<{ items?: number; className?: string }> = ({
  items = 3,
  className,
}) => (
  <div className={clsx('space-y-4', className)}>
    {Array.from({ length: items }).map((_, index) => (
      <div key={index} className="flex items-center space-x-4">
        <LoadingSkeleton variant="circular" width={48} height={48} />
        <div className="flex-1 space-y-2">
          <LoadingSkeleton variant="text" width="70%" />
          <LoadingSkeleton variant="text" width="40%" />
        </div>
      </div>
    ))}
  </div>
);

export const SkeletonTable: React.FC<{ rows?: number; columns?: number; className?: string }> = ({
  rows = 5,
  columns = 4,
  className,
}) => (
  <div className={clsx('space-y-3', className)}>
    {/* Header */}
    <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {Array.from({ length: columns }).map((_, index) => (
        <LoadingSkeleton key={index} variant="text" height={20} />
      ))}
    </div>
    {/* Rows */}
    {Array.from({ length: rows }).map((_, rowIndex) => (
      <div
        key={rowIndex}
        className="grid gap-4"
        style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
      >
        {Array.from({ length: columns }).map((_, colIndex) => (
          <LoadingSkeleton key={colIndex} variant="text" height={16} />
        ))}
      </div>
    ))}
  </div>
);

export const SkeletonProfile: React.FC<{ className?: string }> = ({ className }) => (
  <div className={clsx('bg-white rounded-2xl shadow-md p-6', className)}>
    {/* Header */}
    <div className="flex items-center space-x-4 mb-6">
      <LoadingSkeleton variant="circular" width={80} height={80} />
      <div className="flex-1 space-y-2">
        <LoadingSkeleton variant="text" width="40%" height={24} />
        <LoadingSkeleton variant="text" width="60%" />
      </div>
    </div>
    {/* Content */}
    <div className="space-y-4">
      <LoadingSkeleton variant="text" width="100%" />
      <LoadingSkeleton variant="text" width="80%" />
      <LoadingSkeleton variant="text" width="90%" />
    </div>
  </div>
);

