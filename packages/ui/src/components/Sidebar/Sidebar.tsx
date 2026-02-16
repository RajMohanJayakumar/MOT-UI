/**
 * Sidebar Component
 * Enhanced navigation sidebar with:
 * - Role-based menu items
 * - Active route highlighting
 * - Section grouping
 * - Mobile responsive drawer
 * - Smooth animations
 * - Badge support
 */

'use client';

import React, { useState, ComponentType } from 'react';
import { clsx } from 'clsx';

// Define UserRole enum locally to avoid external dependency
export enum SidebarUserRole {
  CUSTOMER = 'customer',
  STAFF = 'staff',
  BUSINESS_OWNER = 'business_owner',
  BUSINESS_MANAGER = 'business_manager',
  BUSINESS_STAFF = 'business_staff',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

export interface SidebarMenuItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: SidebarUserRole[];
  badge?: string | number;
  section?: string;
}

// Link component props for framework-agnostic linking
export interface SidebarLinkProps {
  href: string;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}

export interface SidebarProps {
  /** Current active user role */
  activeRole: string;
  /** Whether the sidebar is open (for mobile) */
  isOpen: boolean;
  /** Callback to toggle sidebar */
  onToggle: () => void;
  /** Current pathname for active state */
  pathname: string;
  /** Optional custom menu items (if not provided, uses default) */
  menuItems?: SidebarMenuItem[];
  /** Link component (e.g., Next.js Link or React Router Link) */
  LinkComponent?: ComponentType<SidebarLinkProps>;
  /** Additional class names */
  className?: string;
}

// Default link component (standard anchor)
const DefaultLink: React.FC<SidebarLinkProps> = ({ href, className, onClick, children }) => (
  <a href={href} className={className} onClick={onClick}>
    {children}
  </a>
);

// Re-export for backward compatibility
type MenuItem = SidebarMenuItem;
const UserRole = SidebarUserRole;

const defaultMenuItems: MenuItem[] = [
  // Customer Menu
  {
    label: 'Home',
    href: '/customer',
    section: 'Main',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
    roles: [UserRole.CUSTOMER],
  },
  {
    label: 'Restaurants',
    href: '/customer/restaurants',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
    roles: [UserRole.CUSTOMER],
  },
  {
    label: 'My Bookings',
    href: '/customer/orders',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
      </svg>
    ),
    roles: [UserRole.CUSTOMER],
  },
  {
    label: 'Profile',
    href: '/customer/profile',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
    roles: [UserRole.CUSTOMER],
  },
  // Business Menu
  {
    label: 'Dashboard',
    href: '/business',
    section: 'Main',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
    roles: [UserRole.BUSINESS_OWNER, UserRole.BUSINESS_MANAGER, UserRole.BUSINESS_STAFF],
  },
  {
    label: 'Orders',
    href: '/business/orders',
    section: 'Operations',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
    roles: [UserRole.BUSINESS_OWNER, UserRole.BUSINESS_MANAGER, UserRole.BUSINESS_STAFF],
  },
  {
    label: 'Operations',
    href: '/business/resource-model',
    section: 'Operations',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
    roles: [UserRole.BUSINESS_OWNER, UserRole.BUSINESS_MANAGER, UserRole.BUSINESS_STAFF],
  },
  {
    label: 'Items',
    href: '/business/items',
    section: 'Operations',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ),
    roles: [UserRole.BUSINESS_OWNER, UserRole.BUSINESS_MANAGER],
  },
  {
    label: 'Branches',
    href: '/business/branches',
    section: 'Management',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
    roles: [UserRole.BUSINESS_OWNER],
  },
  {
    label: 'Analytics',
    href: '/business/analytics',
    section: 'Insights',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
    roles: [UserRole.BUSINESS_OWNER, UserRole.BUSINESS_MANAGER],
  },
  {
    label: 'Settings',
    href: '/business/settings',
    section: 'Settings',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    roles: [UserRole.BUSINESS_OWNER, UserRole.BUSINESS_MANAGER],
  },
  // Admin Menu
  {
    label: 'Admin Dashboard',
    href: '/admin',
    icon: (
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
    roles: [UserRole.SUPER_ADMIN],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeRole,
  isOpen,
  onToggle,
  pathname,
  menuItems: customMenuItems,
  LinkComponent = DefaultLink,
  className,
}) => {
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const Link = LinkComponent;

  // Use custom menu items if provided, otherwise use default
  const itemsToUse = customMenuItems || defaultMenuItems;

  const filteredMenuItems = itemsToUse.filter((item) =>
    item.roles.includes(activeRole as SidebarUserRole)
  );

  // Group items by section
  const groupedItems = filteredMenuItems.reduce((acc, item) => {
    const section = item.section || 'Other';
    if (!acc[section]) {
      acc[section] = [];
    }
    acc[section].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);

  const toggleSection = (section: string) => {
    setCollapsedSections((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(section)) {
        newSet.delete(section);
      } else {
        newSet.add(section);
      }
      return newSet;
    });
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onToggle}
          aria-label="Close sidebar"
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 w-64 transform border-r border-gray-200 bg-white transition-transform duration-300 ease-in-out lg:static lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          className
        )}
      >
        <nav className="flex h-full flex-col overflow-y-auto p-4">
          <div className="space-y-6">
            {Object.entries(groupedItems).map(([section, items]) => (
              <div key={section}>
                {/* Section Header */}
                <button
                  onClick={() => toggleSection(section)}
                  className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider text-text-muted hover:text-gray-700 transition-colors"
                >
                  <span>{section}</span>
                  <svg
                    className={clsx(
                      'h-4 w-4 transition-transform',
                      collapsedSections.has(section) && 'rotate-180'
                    )}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {/* Section Items */}
                {!collapsedSections.has(section) && (
                  <div className="mt-1 space-y-1">
                    {items.map((item) => {
                      const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => {
                            if (window.innerWidth < 1024) {
                              onToggle();
                            }
                          }}
                          className={clsx(
                            'flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all',
                            isActive
                              ? 'bg-button-primary text-text shadow-md'
                              : 'text-gray-700 hover:bg-gray-100 hover:text-text'
                          )}
                        >
                          <div className="flex items-center gap-3">
                            {item.icon}
                            <span>{item.label}</span>
                          </div>
                          {item.badge && (
                            <span
                              className={clsx(
                                'rounded-full px-2 py-0.5 text-xs font-medium',
                                isActive
                                  ? 'bg-white/20 text-text'
                                  : 'bg-blue-100 text-blue-600'
                              )}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </nav>
      </aside>
    </>
  );
};

