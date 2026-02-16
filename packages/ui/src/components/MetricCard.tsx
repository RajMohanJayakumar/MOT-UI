/**
 * MetricCard Component
 * Premium metric display card with gradient backgrounds
 * Phase 7: Premium UI/UX Design System
 */

'use client';

import React from 'react';

export interface MetricCardProps {
  title: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
  gradient?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'gold';
  loading?: boolean;
  subtitle?: string;
  onClick?: () => void;
  className?: string;
}

const gradientClasses = {
  primary: 'from-blue-500 to-blue-600',
  secondary: 'from-purple-500 to-purple-600',
  success: 'from-emerald-500 to-emerald-600',
  warning: 'from-amber-500 to-amber-600',
  error: 'from-red-500 to-red-600',
  gold: 'from-amber-400 to-amber-500',
};

const trendColors = {
  up: 'text-emerald-600 bg-emerald-50',
  down: 'text-red-600 bg-red-50',
  neutral: 'text-text-muted bg-gray-50',
};

const trendIcons = {
  up: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
    </svg>
  ),
  down: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
    </svg>
  ),
  neutral: (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
    </svg>
  ),
};

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  change,
  trend = 'neutral',
  icon,
  gradient = 'primary',
  loading = false,
  subtitle,
  onClick,
  className = '',
}) => {
  if (loading) {
    return (
      <div className={`overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm ${className}`}>
        <div className="p-6">
          <div className="mb-4 h-4 w-24 animate-pulse rounded bg-gray-200" />
          <div className="mb-2 h-8 w-32 animate-pulse rounded bg-gray-200" />
          <div className="h-3 w-16 animate-pulse rounded bg-gray-200" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
      onClick={onClick}
    >
      {/* Gradient Header */}
      <div className={`bg-gradient-to-r ${gradientClasses[gradient]} px-6 py-4`}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text/90">{title}</h3>
          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/20 text-text backdrop-blur-sm">
              {icon}
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-3xl font-bold text-text">{value}</p>
            {subtitle && <p className="mt-1 text-sm text-text-muted">{subtitle}</p>}
          </div>

          {change && (
            <div className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${trendColors[trend]}`}>
              {trendIcons[trend]}
              <span>{change}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * MetricCardSkeleton - Loading state
 */
export const MetricCardSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm ${className}`}>
      <div className="h-16 animate-pulse bg-gradient-to-r from-gray-200 to-gray-300" />
      <div className="p-6">
        <div className="mb-2 h-8 w-32 animate-pulse rounded bg-gray-200" />
        <div className="h-3 w-16 animate-pulse rounded bg-gray-200" />
      </div>
    </div>
  );
};

/**
 * StatsGrid - Grid layout for metric cards
 */
export interface StatsGridProps {
  children: React.ReactNode;
  columns?: 1 | 2 | 3 | 4;
  className?: string;
}

export const StatsGrid: React.FC<StatsGridProps> = ({
  children,
  columns = 4,
  className = '',
}) => {
  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
  };

  return (
    <div className={`grid gap-6 ${gridCols[columns]} ${className}`}>
      {children}
    </div>
  );
};

/**
 * CompactMetricCard - Smaller version for dense layouts
 */
export interface CompactMetricCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  color?: 'blue' | 'purple' | 'emerald' | 'amber' | 'red';
  className?: string;
}

export const CompactMetricCard: React.FC<CompactMetricCardProps> = ({
  label,
  value,
  icon,
  color = 'blue',
  className = '',
}) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };

  return (
    <div className={`flex items-center gap-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm ${className}`}>
      {icon && (
        <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
      )}
      <div className="flex-1">
        <p className="text-sm font-medium text-text-muted">{label}</p>
        <p className="text-2xl font-bold text-text">{value}</p>
      </div>
    </div>
  );
};

/**
 * MetricCardGroup - Group of related metrics
 */
export interface MetricCardGroupProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export const MetricCardGroup: React.FC<MetricCardGroupProps> = ({
  title,
  description,
  children,
  className = '',
}) => {
  return (
    <div className={`rounded-xl border border-gray-200 bg-white p-6 shadow-sm ${className}`}>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-text">{title}</h2>
        {description && <p className="mt-1 text-sm text-text-muted">{description}</p>}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {children}
      </div>
    </div>
  );
};

