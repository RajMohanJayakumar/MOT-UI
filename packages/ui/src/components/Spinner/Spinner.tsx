/**
 * Spinner Component
 * Loading indicator
 */

import React, { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';

const spinnerVariants = cva('animate-spin rounded-full border-2 border-current', {
  variants: {
    size: {
      sm: 'h-4 w-4 border-2',
      md: 'h-8 w-8 border-2',
      lg: 'h-12 w-12 border-3',
      xl: 'h-16 w-16 border-4',
    },
    variant: {
      default: 'border-gray-300 border-t-gray-900',
      primary: 'border-primary/30 border-t-primary',
      white: 'border-white/30 border-t-white',
    },
  },
  defaultVariants: {
    size: 'md',
    variant: 'default',
  },
});

export interface SpinnerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    VariantProps<typeof spinnerVariants> {
  label?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({
  className,
  size,
  variant,
  label = 'Loading...',
  ...props
}) => {
  return (
    <div
      role="status"
      className={clsx('inline-block', className)}
      {...props}
    >
      <div className={spinnerVariants({ size, variant })} />
      <span className="sr-only">{label}</span>
    </div>
  );
};

Spinner.displayName = 'Spinner';

