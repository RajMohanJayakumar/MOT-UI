import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ThemeProvider, ToastProvider, themeScript } from '@mot/ui';
import { QueryProvider, WebSocketProvider } from '@mot/api-client';
import { I18nProvider } from '@mot/i18n';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'MOT Admin - Platform Management',
  description: 'Admin panel for managing the MOT platform',
  icons: {
    icon: '/favicon.png',
    apple: '/logo.png',
  },
};

/**
 * Admin App Root Layout
 *
 * Wraps the entire admin app with:
 * - QueryProvider (React Query)
 * - ThemeProvider (Dark mode support)
 * - WebSocketProvider (Real-time updates)
 * - ToastProvider (Notifications)
 * - AdminGuard (Authentication & Authorization)
 * - AdminNavigation (Sidebar navigation)
 *
 * Layout:
 * - Sidebar navigation (fixed left)
 * - Main content area (with left margin for sidebar)
 */
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#0F172A" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={inter.className}>
        <QueryProvider>
          <ThemeProvider>
            <I18nProvider>
              <WebSocketProvider>
                <ToastProvider>
                  {children}
                </ToastProvider>
              </WebSocketProvider>
            </I18nProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

