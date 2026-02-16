'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@mot/auth';
import {
  Search,
  ShoppingBag,
  Calendar,
  Heart,
  HelpCircle,
  AlertTriangle,
  UserX,
} from 'lucide-react';
import { cn, UserProfile, CompactThemeToggle } from '@mot/ui';
import { NotificationBell, NotificationCenter } from '@mot/notifications';
import { LanguageSwitcher } from '@mot/i18n';
import { useCartStore } from '../store/cart.store';

/**
 * CustomerNavigation - Mobile-first navigation component
 * 
 * Mobile: Bottom navigation bar (iOS/Android style)
 * Tablet/Desktop: Top navigation bar with sidebar
 * 
 * Features:
 * - Touch-friendly (44px minimum touch targets)
 * - Active state indicators
 * - User profile dropdown
 * - Notifications badge
 * - Responsive layout
 */
export function CustomerNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isImpersonating, impersonationInfo, stopImpersonation } = useAuth();
  const cartItemCount = useCartStore((state: { getItemCount: () => number }) => state.getItemCount());
  const [isStoppingImpersonation, setIsStoppingImpersonation] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  const handleStopImpersonation = async () => {
    try {
      setIsStoppingImpersonation(true);
      await stopImpersonation();
      // stopImpersonation handles redirect
    } catch (error) {
      console.error('Failed to stop impersonation:', error);
      setIsStoppingImpersonation(false);
    }
  };

  const handleProfileClick = () => {
    router.push('/profile');
  };

  const handleSettingsClick = () => {
    router.push('/settings');
  };

  const navItems = [
    { href: '/discover', label: 'Discover', icon: Search },
    { href: '/orders', label: 'Orders', icon: ShoppingBag },
    { href: '/bookings', label: 'Bookings', icon: Calendar },
    { href: '/favorites', label: 'Favorites', icon: Heart },
    { href: '/help', label: 'Help', icon: HelpCircle },
  ];

  const isActive = (href: string) => pathname?.startsWith(href);

  return (
    <>
      {/* Impersonation Banner - Fixed at top */}
      {isImpersonating && impersonationInfo && (
        <div className="fixed top-0 left-0 right-0 z-[60] bg-amber-500 text-amber-950 px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <AlertTriangle className="w-4 h-4" />
              <span>
                Admin viewing as: <strong>{user?.name || user?.email}</strong>
              </span>
            </div>
            <button
              onClick={handleStopImpersonation}
              disabled={isStoppingImpersonation}
              className="flex items-center gap-1 px-3 py-1 bg-amber-700 hover:bg-amber-800 text-white text-sm font-medium rounded-md transition-colors disabled:opacity-50"
            >
              <UserX className="w-4 h-4" />
              {isStoppingImpersonation ? 'Stopping...' : 'Return to Admin'}
            </button>
          </div>
        </div>
      )}

      {/* Desktop/Tablet Navigation - Top Bar */}
      <nav className={cn(
        "hidden md:block bg-surface/95 border-b border-border sticky z-40 backdrop-blur",
        isImpersonating ? "top-[40px]" : "top-0"
      )}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/discover" className="flex items-center gap-2">
              <img src="/logo.png" alt="MOT Logo" className="h-8 w-auto" />
              <span className="text-xl font-bold text-text">Make On Time</span>
            </Link>

            {/* Desktop Nav Items */}
            <div className="flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors',
                    'min-h-touch',
                    isActive(item.href)
                      ? 'bg-primary/10 text-primary font-medium'
                      : 'text-text-muted hover:bg-muted hover:text-text'
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>

            {/* User Menu */}
            <div className="flex items-center gap-3">
              <LanguageSwitcher variant="compact" />
              <CompactThemeToggle />
              <NotificationBell className="text-text-muted hover:text-text" />
              <UserProfile
                user={user}
                onLogout={handleLogout}
                onProfileClick={handleProfileClick}
                onSettingsClick={handleSettingsClick}
              />
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation - Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-border z-50 safe-bottom">
        <div className="grid grid-cols-4 gap-1 px-2 py-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 py-2 rounded-lg transition-colors',
                'min-h-touch touch-target',
                isActive(item.href)
                  ? 'text-primary'
                  : 'text-text-muted active:bg-muted'
              )}
            >
              <item.icon className={cn('w-6 h-6', isActive(item.href) && 'fill-primary-100')} />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* Mobile Top Bar - Logo and Menu */}
      <div className={cn(
        "md:hidden bg-surface/95 border-b border-border sticky z-40 safe-top backdrop-blur",
        isImpersonating ? "top-[40px]" : "top-0"
      )}>
        <div className="flex items-center justify-between h-14 px-4">
          <Link href="/discover" className="flex items-center gap-2">
            <img src="/logo.png" alt="MOT Logo" className="h-8 w-auto" />
            <span className="text-lg font-bold text-text">MOT</span>
          </Link>

          <div className="flex items-center gap-2">
            <CompactThemeToggle />
            <NotificationBell className="text-text-muted" />
            <Link href="/cart" className="p-2 text-text-muted hover:text-text min-w-touch min-h-touch relative">
              <ShoppingBag className="w-5 h-5" />
              {cartItemCount > 0 && (
                <span
                  data-testid="cart-badge"
                  className="absolute -top-1 -right-1 bg-primary-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center"
                >
                  {cartItemCount}
                </span>
              )}
            </Link>
            <UserProfile
              user={user}
              onLogout={handleLogout}
              onProfileClick={handleProfileClick}
              onSettingsClick={handleSettingsClick}
            />
          </div>
        </div>
      </div>

      {/* Notification Center Modal */}
      <NotificationCenter />

      {/* Spacer for mobile bottom nav */}
      <div className="md:hidden h-20"></div>
    </>
  );
}

