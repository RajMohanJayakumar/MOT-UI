/**
 * Badge Component - MOT UI Foundation
 * Small status indicator or label using semantic tokens
 */

import React, { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';

const badgeVariants = cva(
  'inline-flex items-center rounded-full font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-muted text-text',
        primary: 'bg-primary/10 text-primary',
        success: 'bg-success-bg text-success-text',
        error: 'bg-error-bg text-error-text',
        warning: 'bg-warning-bg text-warning-text',
        info: 'bg-primary/10 text-primary',
        outline: 'border border-input-border bg-transparent text-text',
      },
      size: {
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-2.5 py-0.5 text-sm',
        lg: 'px-3 py-1 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant,
  size,
  dot = false,
  children,
  ...props
}) => {
  return (
    <span className={clsx(badgeVariants({ variant, size }), className)} {...props}>
      {dot && (
        <span className="mr-1 h-1.5 w-1.5 rounded-full bg-current" />
      )}
      {children}
    </span>
  );
};

Badge.displayName = 'Badge';

