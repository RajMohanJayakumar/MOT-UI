/**
 * Card Component - MOT UI Foundation
 * Based on ui-foundation/docs/component-tokens-map.md
 *
 * Semantic Tokens:
 * - background: card.bg
 * - border: card.border
 * - radius: radius.lg (14px)
 * - elevation: e1 (hover: e2)
 */

import React, { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';

const cardVariants = cva(
  'bg-card-bg border border-card-border rounded-lg transition-all duration-200',
  {
    variants: {
      variant: {
        default: 'shadow-e1',
        outlined: 'shadow-none',
        elevated: 'shadow-e2',
      },
      hover: {
        true: 'hover:shadow-e2 hover:-translate-y-0.5 cursor-pointer',
        false: '',
      },
      padding: {
        none: 'p-0',
        sm: 'p-3',
        md: 'p-4',
        lg: 'p-6',
        xl: 'p-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      hover: false,
      padding: 'md',
    },
  }
);

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  header?: React.ReactNode;
  footer?: React.ReactNode;
  as?: 'div' | 'article' | 'section';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      variant,
      hover,
      padding,
      header,
      footer,
      as: Component = 'div',
      children,
      ...props
    },
    ref
  ) => {
    return (
      <Component
        ref={ref}
        className={clsx(cardVariants({ variant, hover, padding }), className)}
        {...props}
      >
        {header && (
          <div className={clsx('border-b border-card-border', padding !== 'none' && 'mb-4 pb-4')}>
            {header}
          </div>
        )}

        <div>{children}</div>

        {footer && (
          <div className={clsx('border-t border-card-border', padding !== 'none' && 'mt-4 pt-4')}>
            {footer}
          </div>
        )}
      </Component>
    );
  }
);

Card.displayName = 'Card';

/**
 * Card Header Component
 */
export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const CardHeader = React.forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className, title, subtitle, action, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={clsx('flex items-start justify-between gap-4 mb-4', className)}
        {...props}
      >
        <div className="flex-1">
          {title && <h3 className="text-lg font-bold text-text">{title}</h3>}
          {subtitle && <p className="text-sm text-text-muted mt-1">{subtitle}</p>}
          {children}
        </div>
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>
    );
  }
);

CardHeader.displayName = 'CardHeader';

export const CardTitle: React.FC<HTMLAttributes<HTMLHeadingElement>> = ({
  className,
  children,
  ...props
}) => {
  return (
    <h3 className={clsx('text-lg font-bold text-text', className)} {...props}>
      {children}
    </h3>
  );
};

CardTitle.displayName = 'CardTitle';

export const CardDescription: React.FC<HTMLAttributes<HTMLParagraphElement>> = ({
  className,
  children,
  ...props
}) => {
  return (
    <p className={clsx('mt-1 text-sm text-text-muted', className)} {...props}>
      {children}
    </p>
  );
};

CardDescription.displayName = 'CardDescription';

export const CardContent: React.FC<HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div className={clsx('text-text', className)} {...props}>
      {children}
    </div>
  );
};

CardContent.displayName = 'CardContent';

export const CardFooter: React.FC<HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={clsx('flex items-center gap-2 mt-4 pt-4 border-t border-card-border', className)}
      {...props}
    >
      {children}
    </div>
  );
};

CardFooter.displayName = 'CardFooter';

