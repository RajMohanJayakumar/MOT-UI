/**
 * Premium Button Component
 * Enhanced buttons with gradient pulse and micro-interactions
 */

'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';

export interface PremiumButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'error' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  fullWidth?: boolean;
  pulse?: boolean;
}

export const PremiumButton: React.FC<PremiumButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconPosition = 'left',
  loading = false,
  fullWidth = false,
  pulse = false,
  children,
  className,
  disabled,
  ...props
}) => {
  const baseClasses = 'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-base focus:outline-none focus:ring-2 focus:ring-offset-2';

  const variantClasses = {
    primary: 'bg-gradient-primary text-text hover:shadow-lg hover:scale-105 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100',
    secondary: 'bg-gradient-secondary text-text hover:shadow-lg hover:scale-105 focus:ring-secondary disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100',
    success: 'bg-gradient-to-r from-success to-success-light text-text hover:shadow-lg hover:scale-105 focus:ring-success disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100',
    error: 'bg-gradient-to-r from-error to-error-dark text-text hover:shadow-lg hover:scale-105 focus:ring-error disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100',
    ghost: 'bg-transparent text-primary hover:bg-primary/10 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed',
    outline: 'border-2 border-primary text-primary hover:bg-primary hover:text-text focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed',
  };

  const sizeClasses = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
  };

  const pulseClass = pulse && !disabled ? 'btn-gradient-pulse' : '';

  return (
    <button
      className={clsx(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        pulseClass,
        fullWidth && 'w-full',
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin -ml-1 mr-3 h-5 w-5"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      
      {Icon && iconPosition === 'left' && !loading && (
        <Icon className={clsx('h-5 w-5', children && 'mr-2')} />
      )}
      
      {children}
      
      {Icon && iconPosition === 'right' && !loading && (
        <Icon className={clsx('h-5 w-5', children && 'ml-2')} />
      )}
    </button>
  );
};

PremiumButton.displayName = 'PremiumButton';

