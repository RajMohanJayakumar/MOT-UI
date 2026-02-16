/**
 * Switch Component
 * Toggle switch for boolean values
 */

import { forwardRef, InputHTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: string;
  description?: string;
  error?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  (
    {
      className,
      label,
      description,
      error,
      disabled,
      checked,
      id,
      size = 'md',
      ...props
    },
    ref
  ) => {
    const switchId = id || `switch-${Math.random().toString(36).substr(2, 9)}`;

    const sizeClasses = {
      sm: {
        track: 'h-5 w-9',
        thumb: 'h-4 w-4',
        translate: 'translate-x-4',
      },
      md: {
        track: 'h-6 w-11',
        thumb: 'h-5 w-5',
        translate: 'translate-x-5',
      },
      lg: {
        track: 'h-7 w-14',
        thumb: 'h-6 w-6',
        translate: 'translate-x-7',
      },
    };

    return (
      <div className="w-full">
        <div className="flex items-start">
          <div className="flex items-center">
            <input
              ref={ref}
              id={switchId}
              type="checkbox"
              role="switch"
              checked={checked}
              disabled={disabled}
              className="sr-only"
              {...props}
            />
            <label
              htmlFor={switchId}
              className={clsx(
                'relative inline-flex cursor-pointer items-center rounded-full transition-colors',
                sizeClasses[size].track,
                checked ? 'bg-primary' : 'bg-gray-200',
                disabled && 'cursor-not-allowed opacity-50',
                error && 'ring-2 ring-red-500',
                className
              )}
            >
              <span
                className={clsx(
                  'inline-block transform rounded-full bg-white shadow-sm transition-transform',
                  sizeClasses[size].thumb,
                  checked ? sizeClasses[size].translate : 'translate-x-1'
                )}
              />
            </label>
          </div>

          {(label || description) && (
            <div className="ml-3 flex-1">
              {label && (
                <label
                  htmlFor={switchId}
                  className={clsx(
                    'block font-medium text-gray-700',
                    size === 'sm' && 'text-sm',
                    size === 'md' && 'text-base',
                    size === 'lg' && 'text-lg',
                    disabled && 'cursor-not-allowed opacity-50'
                  )}
                >
                  {label}
                  {props.required && <span className="ml-1 text-red-500">*</span>}
                </label>
              )}
              {description && (
                <p className="mt-0.5 text-sm text-text-muted">{description}</p>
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

Switch.displayName = 'Switch';

