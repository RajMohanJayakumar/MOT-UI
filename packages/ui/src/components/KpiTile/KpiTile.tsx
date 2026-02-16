/**
 * KpiTile Component
 * Small metric tile with optional sparkline for displaying KPIs
 */

import React from 'react';
import { clsx } from 'clsx';

export interface KpiTileProps {
  label: string;
  value: string | number;
  change?: {
    value: number;
    type: 'increase' | 'decrease';
  };
  icon?: React.ReactNode;
  sparklineData?: number[];
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error';
  className?: string;
  loading?: boolean;
}

export const KpiTile = React.forwardRef<HTMLDivElement, KpiTileProps>(
  (
    {
      label,
      value,
      change,
      icon,
      sparklineData,
      variant = 'default',
      className,
      loading = false,
    },
    ref
  ) => {
    const variantClasses = {
      default: 'bg-white border-gray-200',
      primary: 'bg-primary-50 border-primary-200',
      success: 'bg-success-50 border-success-200',
      warning: 'bg-warning-50 border-warning-200',
      error: 'bg-error-50 border-error-200',
    };

    const iconColorClasses = {
      default: 'text-text-muted',
      primary: 'text-primary-600',
      success: 'text-success-600',
      warning: 'text-warning-600',
      error: 'text-error-600',
    };

    const renderSparkline = () => {
      if (!sparklineData || sparklineData.length === 0) return null;

      const max = Math.max(...sparklineData);
      const min = Math.min(...sparklineData);
      const range = max - min || 1;

      const points = sparklineData
        .map((value, index) => {
          const x = (index / (sparklineData.length - 1)) * 100;
          const y = 100 - ((value - min) / range) * 100;
          return `${x},${y}`;
        })
        .join(' ');

      return (
        <svg
          className="h-8 w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polyline
            points={points}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={iconColorClasses[variant]}
          />
        </svg>
      );
    };

    if (loading) {
      return (
        <div
          ref={ref}
          className={clsx(
            'rounded-lg border p-4 shadow-sm',
            variantClasses[variant],
            className
          )}
        >
          <div className="animate-pulse">
            <div className="h-4 w-20 rounded bg-gray-200"></div>
            <div className="mt-2 h-8 w-24 rounded bg-gray-200"></div>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={clsx(
          'rounded-lg border p-4 shadow-sm transition-shadow hover:shadow-md',
          variantClasses[variant],
          className
        )}
      >
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-text-muted">{label}</p>
            <div className="mt-1 flex items-baseline">
              <p className="text-2xl font-semibold text-text">{value}</p>
              {change && (
                <span
                  className={clsx(
                    'ml-2 flex items-center text-sm font-medium',
                    change.type === 'increase' ? 'text-success-600' : 'text-error-600'
                  )}
                >
                  {change.type === 'increase' ? (
                    <svg
                      className="mr-0.5 h-4 w-4"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="mr-0.5 h-4 w-4"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                  {Math.abs(change.value)}%
                </span>
              )}
            </div>
          </div>
          {icon && (
            <div className={clsx('flex-shrink-0', iconColorClasses[variant])}>
              {icon}
            </div>
          )}
        </div>
        {sparklineData && sparklineData.length > 0 && (
          <div className="mt-3">{renderSparkline()}</div>
        )}
      </div>
    );
  }
);

KpiTile.displayName = 'KpiTile';

