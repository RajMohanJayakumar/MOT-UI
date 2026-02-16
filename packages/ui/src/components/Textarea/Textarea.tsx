/**
 * Textarea Component
 * Reusable textarea field with variants and validation states
 */

import { forwardRef, TextareaHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';

const textareaVariants = cva(
  'w-full rounded-md border transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-y',
  {
    variants: {
      variant: {
        default:
          'border-gray-300 bg-white text-text placeholder:text-text-muted focus:border-primary focus:ring-primary',
        error:
          'border-red-500 bg-white text-text placeholder:text-text-muted focus:border-red-500 focus:ring-red-500',
        success:
          'border-green-500 bg-white text-text placeholder:text-text-muted focus:border-green-500 focus:ring-green-500',
      },
      size: {
        sm: 'min-h-[80px] px-3 py-2 text-sm',
        md: 'min-h-[120px] px-4 py-2 text-base',
        lg: 'min-h-[160px] px-5 py-3 text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'>,
    VariantProps<typeof textareaVariants> {
  label?: string;
  error?: string;
  helperText?: string;
  maxLength?: number;
  showCount?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      variant,
      size,
      label,
      error,
      helperText,
      disabled,
      id,
      maxLength,
      showCount = false,
      value,
      ...props
    },
    ref
  ) => {
    const textareaVariant = error ? 'error' : variant;
    const textareaId = id || `textarea-${Math.random().toString(36).substr(2, 9)}`;
    const currentLength = typeof value === 'string' ? value.length : 0;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={textareaId}
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {label}
            {props.required && <span className="ml-1 text-red-500">*</span>}
          </label>
        )}

        <textarea
          ref={ref}
          id={textareaId}
          disabled={disabled}
          maxLength={maxLength}
          value={value}
          className={clsx(textareaVariants({ variant: textareaVariant, size }), className)}
          {...props}
        />

        <div className="mt-1 flex items-center justify-between">
          <div className="flex-1">
            {error && (
              <p className="text-sm text-red-600" role="alert">
                {error}
              </p>
            )}
            {helperText && !error && (
              <p className="text-sm text-text-muted">{helperText}</p>
            )}
          </div>
          
          {showCount && maxLength && (
            <p className="text-sm text-text-muted">
              {currentLength}/{maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

