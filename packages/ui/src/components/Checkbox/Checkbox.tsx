/**
 * Checkbox Component
 * Reusable checkbox with label and validation states
 */

import { forwardRef, InputHTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: string;
  error?: string;
  helperText?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      disabled,
      id,
      size = 'md',
      ...props
    },
    ref
  ) => {
    const checkboxId = id || `checkbox-${Math.random().toString(36).substr(2, 9)}`;

    const sizeClasses = {
      sm: 'h-4 w-4',
      md: 'h-5 w-5',
      lg: 'h-6 w-6',
    };

    return (
      <div className="w-full">
        <div className="flex items-start">
          <div className="flex h-6 items-center">
            <input
              ref={ref}
              id={checkboxId}
              type="checkbox"
              disabled={disabled}
              className={clsx(
                'rounded border-gray-300 text-primary transition-colors focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
                sizeClasses[size],
                error && 'border-red-500 focus:ring-red-500',
                className
              )}
              {...props}
            />
          </div>
          
          {label && (
            <div className="ml-3 flex-1">
              <label
                htmlFor={checkboxId}
                className={clsx(
                  'font-medium text-gray-700',
                  size === 'sm' && 'text-sm',
                  size === 'md' && 'text-base',
                  size === 'lg' && 'text-lg',
                  disabled && 'cursor-not-allowed opacity-50'
                )}
              >
                {label}
                {props.required && <span className="ml-1 text-red-500">*</span>}
              </label>
              
              {helperText && !error && (
                <p className="mt-1 text-sm text-text-muted">{helperText}</p>
              )}
            </div>
          )}
        </div>
        
        {error && (
          <p className="mt-1 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Checkbox.displayName = 'Checkbox';

