/**
 * ContactCard Component - MOT UI Foundation
 * Displays contact information for customers, branches, and business users
 * with action buttons for calling, emailing, and viewing history.
 */

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';
import type { ContactCard as ContactCardType, ContactCardProps } from '@mot/types';

const contactCardVariants = cva(
  'bg-card-bg border border-card-border rounded-lg transition-all duration-200',
  {
    variants: {
      variant: {
        default: 'shadow-e1 p-4',
        compact: 'shadow-none p-3',
        inline: 'shadow-none p-2 flex items-center gap-3',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface ContactCardComponentProps
  extends Omit<ContactCardProps, 'contact'>,
    VariantProps<typeof contactCardVariants> {
  contact: ContactCardType;
  className?: string;
}

// Icon components (inline SVGs for simplicity)
const PhoneIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
  </svg>
);

const EmailIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

const HistoryIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-10 h-10 text-text-muted" fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
  </svg>
);

export const ContactCard = React.forwardRef<HTMLDivElement, ContactCardComponentProps>(
  (
    {
      contact,
      variant,
      showCallButton = true,
      showEmailButton = true,
      showHistoryButton = true,
      onCall,
      onEmail,
      onViewHistory,
      compact,
      className,
      ...props
    },
    ref
  ) => {
    const effectiveVariant = compact ? 'compact' : variant;

    const handleCall = () => {
      if (contact.primaryPhone) {
        if (onCall) {
          onCall(contact.primaryPhone);
        } else {
          window.location.href = `tel:${contact.primaryPhone}`;
        }
      }
    };

    const handleEmail = () => {
      if (contact.email) {
        if (onEmail) {
          onEmail(contact.email);
        } else {
          window.location.href = `mailto:${contact.email}`;
        }
      }
    };

    const handleViewHistory = () => {
      if (onViewHistory) {
        onViewHistory(contact.id, contact.type);
      }
    };

    return (
      <div
        ref={ref}
        className={clsx(contactCardVariants({ variant: effectiveVariant }), className)}
        {...props}
      >
        {/* Avatar and Name Section */}
        <div className={clsx('flex items-center gap-3', effectiveVariant !== 'inline' && 'mb-3')}>
          {contact.avatarUrl ? (
            <img
              src={contact.avatarUrl}
              alt={contact.displayName}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-surface-muted flex items-center justify-center">
              <UserIcon />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-text truncate">{contact.displayName}</h4>
            <p className="text-xs text-text-muted capitalize">{contact.type.replace('_', ' ')}</p>
          </div>
        </div>

        {/* Contact Details */}
        {effectiveVariant !== 'inline' && (
          <div className="space-y-1 mb-3">
            {contact.primaryPhone && (
              <p className="text-sm text-text-muted flex items-center gap-2">
                <PhoneIcon />
                <span>{contact.primaryPhone}</span>
              </p>
            )}
            {contact.email && (
              <p className="text-sm text-text-muted flex items-center gap-2">
                <EmailIcon />
                <span className="truncate">{contact.email}</span>
              </p>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className={clsx('flex gap-2', effectiveVariant === 'inline' ? 'ml-auto' : 'pt-2 border-t border-card-border')}>
          {showCallButton && contact.primaryPhone && (
            <button
              onClick={handleCall}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-primary bg-primary/10 rounded-md hover:bg-primary/20 transition-colors"
              title={`Call ${contact.primaryPhone}`}
            >
              <PhoneIcon />
              {effectiveVariant !== 'inline' && <span>Call</span>}
            </button>
          )}
          {showEmailButton && contact.email && (
            <button
              onClick={handleEmail}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-primary bg-primary/10 rounded-md hover:bg-primary/20 transition-colors"
              title={`Email ${contact.email}`}
            >
              <EmailIcon />
              {effectiveVariant !== 'inline' && <span>Email</span>}
            </button>
          )}
          {showHistoryButton && onViewHistory && (
            <button
              onClick={handleViewHistory}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-text-muted bg-surface-muted rounded-md hover:bg-surface-muted/80 transition-colors"
              title="View history"
            >
              <HistoryIcon />
              {effectiveVariant !== 'inline' && <span>History</span>}
            </button>
          )}
        </div>
      </div>
    );
  }
);

ContactCard.displayName = 'ContactCard';

