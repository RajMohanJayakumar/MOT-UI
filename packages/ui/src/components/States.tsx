/**
 * State Components
 * Empty, Loading, and Error states
 * Phase 7: Premium UI/UX Design System
 */

'use client';

import React from 'react';

/**
 * EmptyState - Display when no data is available
 */
export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className = '',
}) => {
  const defaultIcon = (
    <svg
      className="h-16 w-16 text-text-muted"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
      />
    </svg>
  );

  return (
    <div className={`flex flex-col items-center justify-center py-12 text-center ${className}`}>
      <div className="mb-4">{icon || defaultIcon}</div>
      <h3 className="mb-2 text-lg font-semibold text-text">{title}</h3>
      {description && <p className="mb-6 max-w-sm text-sm text-text-muted">{description}</p>}
      {action && (
        <button
          onClick={action.onClick}
          className="rounded-lg bg-button-primary px-4 py-2 text-sm font-medium text-text transition-colors hover:bg-button-primary-hover focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          {action.label}
        </button>
      )}
    </div>
  );
};

/**
 * LoadingState - Display while data is loading
 */
export interface LoadingStateProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading...',
  size = 'md',
  className = '',
}) => {
  const spinnerSizes = {
    sm: 'h-8 w-8',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
  };

  return (
    <div className={`flex flex-col items-center justify-center py-12 ${className}`}>
      <div
        className={`animate-spin rounded-full border-4 border-gray-200 border-t-blue-600 ${spinnerSizes[size]}`}
      />
      {message && <p className="mt-4 text-sm text-text-muted">{message}</p>}
    </div>
  );
};

/**
 * ErrorState - Display when an error occurs
 */
export interface ErrorStateProps {
  title?: string;
  message: string;
  retry?: {
    label?: string;
    onClick: () => void;
  };
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message,
  retry,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-12 text-center ${className}`}>
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
        <svg
          className="h-8 w-8 text-red-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
      <h3 className="mb-2 text-lg font-semibold text-text">{title}</h3>
      <p className="mb-6 max-w-sm text-sm text-text-muted">{message}</p>
      {retry && (
        <button
          onClick={retry.onClick}
          className="rounded-lg bg-button-primary px-4 py-2 text-sm font-medium text-text transition-colors hover:bg-button-primary-hover focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          {retry.label || 'Try Again'}
        </button>
      )}
    </div>
  );
};

/**
 * SkeletonLoader - Skeleton loading placeholder
 */
export interface SkeletonLoaderProps {
  type?: 'text' | 'card' | 'table' | 'list';
  rows?: number;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  type = 'card',
  rows = 3,
  className = '',
}) => {
  if (type === 'text') {
    return (
      <div className={`space-y-3 ${className}`}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-4 animate-pulse rounded bg-gray-200" style={{ width: `${Math.random() * 30 + 70}%` }} />
        ))}
      </div>
    );
  }

  if (type === 'card') {
    return (
      <div className={`rounded-xl border border-gray-200 bg-white p-6 shadow-sm ${className}`}>
        <div className="mb-4 h-6 w-1/3 animate-pulse rounded bg-gray-200" />
        <div className="space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="h-4 animate-pulse rounded bg-gray-200" />
          ))}
        </div>
      </div>
    );
  }

  if (type === 'table') {
    return (
      <div className={`overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm ${className}`}>
        <div className="border-b border-gray-200 bg-gray-50 p-4">
          <div className="h-5 w-1/4 animate-pulse rounded bg-gray-200" />
        </div>
        <div className="divide-y divide-gray-200">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex gap-4 p-4">
              <div className="h-4 w-1/4 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-1/5 animate-pulse rounded bg-gray-200" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'list') {
    return (
      <div className={`space-y-4 ${className}`}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 rounded-lg border border-gray-200 bg-white p-4">
            <div className="h-12 w-12 animate-pulse rounded-full bg-gray-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/3 animate-pulse rounded bg-gray-200" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-gray-200" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return null;
};

/**
 * NoResults - Display when search/filter returns no results
 */
export interface NoResultsProps {
  query?: string;
  onClear?: () => void;
  className?: string;
}

export const NoResults: React.FC<NoResultsProps> = ({
  query,
  onClear,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-12 text-center ${className}`}>
      <svg
        className="mb-4 h-16 w-16 text-text-muted"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      </svg>
      <h3 className="mb-2 text-lg font-semibold text-text">No results found</h3>
      <p className="mb-6 max-w-sm text-sm text-text-muted">
        {query ? (
          <>
            We couldn&apos;t find any results for <span className="font-medium">&quot;{query}&quot;</span>
          </>
        ) : (
          'Try adjusting your search or filter to find what you&apos;re looking for.'
        )}
      </p>
      {onClear && (
        <button
          onClick={onClear}
          className="text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          Clear filters
        </button>
      )}
    </div>
  );
};

