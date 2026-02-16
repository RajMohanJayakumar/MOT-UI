/**
 * Button Component - MOT UI Foundation
 * Based on ui-foundation/docs/component-tokens-map.md
 *
 * Semantic Tokens:
 * - Primary: button.primary.bg, button.primary.text, button.primary.hover
 * - Secondary: button.secondary.bg, button.secondary.text
 * - Focus ring: focus.ring
 * - Radius: radius.md (10px)
 * - Elevation: e2 on hover
 */

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';

const buttonVariants = cva(
  // Base styles - using ui-foundation semantic tokens
  'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        primary: 'bg-button-primary-bg text-button-primary-text hover:bg-button-primary-hover hover:shadow-e2 active:scale-[0.98]',
        secondary: 'bg-button-secondary-bg text-button-secondary-text border border-input-border hover:bg-table-row-hover active:scale-[0.98]',
        success: 'bg-button-success-bg text-button-success-text hover:bg-button-success-hover hover:shadow-e2 active:scale-[0.98]',
        danger: 'bg-button-danger-bg text-button-danger-text hover:bg-button-danger-hover hover:shadow-e2 active:scale-[0.98]',
        warning: 'bg-button-warning-bg text-button-warning-text hover:bg-button-warning-hover hover:shadow-e2 active:scale-[0.98]',
        outline: 'border-2 border-primary text-primary hover:bg-primary hover:text-text active:scale-[0.98]',
        ghost: 'text-primary hover:bg-table-row-hover active:scale-[0.98]',
        // Legacy aliases for backward compatibility
        default: 'bg-button-primary-bg text-button-primary-text hover:bg-button-primary-hover hover:shadow-e2 active:scale-[0.98]',
        destructive: 'bg-button-danger-bg text-button-danger-text hover:bg-button-danger-hover hover:shadow-e2 active:scale-[0.98]',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 px-3 text-sm rounded-md',
        md: 'h-10 px-4 text-base rounded-md',
        lg: 'h-12 px-6 text-lg rounded-lg',
        xl: 'h-14 px-8 text-xl rounded-lg',
        icon: 'h-10 w-10 p-0',
        // Legacy alias
        default: 'h-10 px-4 text-base rounded-md',
      },
      fullWidth: {
        true: 'w-full',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      fullWidth,
      loading,
      isLoading,
      leftIcon,
      rightIcon,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const showLoading = loading || isLoading;

    return (
      <button
        ref={ref}
        className={clsx(buttonVariants({ variant, size, fullWidth }), className)}
        disabled={disabled || showLoading}
        {...props}
      >
        {showLoading ? (
          <>
            <svg
              className="animate-spin h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              data-testid="button-spinner"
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
            Loading...
          </>
        ) : (
          <>
            {leftIcon && <span className="inline-flex">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="inline-flex">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export { Button, buttonVariants };

