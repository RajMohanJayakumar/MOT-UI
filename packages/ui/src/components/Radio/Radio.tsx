/**
 * Radio Component
 * Reusable radio button with label and validation states
 */

import React, { forwardRef, InputHTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface RadioProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: string;
  error?: string;
  helperText?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(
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
    const radioId = id || `radio-${Math.random().toString(36).substr(2, 9)}`;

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
              id={radioId}
              type="radio"
              disabled={disabled}
              className={clsx(
                'border-gray-300 text-primary transition-colors focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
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
                htmlFor={radioId}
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

Radio.displayName = 'Radio';

// RadioGroup component for managing multiple radio buttons
export interface RadioGroupProps {
  name: string;
  value?: string;
	  onChange?: (_value: string) => void;
  children: React.ReactNode;
  error?: string;
  label?: string;
  required?: boolean;
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
  name,
  value,
  onChange,
  children,
  error,
  label,
  required,
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="mb-2 block text-sm font-medium text-gray-700">
          {label}
          {required && <span className="ml-1 text-red-500">*</span>}
        </label>
      )}
      
      <div className="space-y-2">
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child)) {
            const childProps = child.props as { value?: string; onChange?: (_e: React.ChangeEvent<HTMLInputElement>) => void };
            return React.cloneElement(child as React.ReactElement<Record<string, unknown>>, {
              name,
              checked: childProps.value === value,
              onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                if (onChange) {
                  onChange(e.target.value);
                }
                if (childProps.onChange) {
                  childProps.onChange(e);
                }
              },
            });
          }
          return child;
        })}
      </div>
      
      {error && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

RadioGroup.displayName = 'RadioGroup';

