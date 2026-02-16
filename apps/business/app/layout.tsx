import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { QueryProvider, WebSocketProvider } from '@mot/api-client';
import { ThemeProvider, ToastProvider, themeScript } from '@mot/ui';
import { I18nProvider } from '@mot/i18n';
import { BusinessGuard, BusinessNavigation } from '../components';
import { NotificationSync } from '../components/NotificationSync';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Make On Time - Business',
  description: 'Manage your business, orders, services, and staff',
  keywords: ['business management', 'order management', 'service management', 'staff management', 'queue management'],
  icons: {
    icon: '/favicon.png',
    apple: '/logo.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function BusinessLayout({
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
                  <BusinessGuard>
                    <div className="min-h-screen bg-background">
                      {/* Notification Sync */}
                      <NotificationSync />

                      {/* Navigation */}
                      <BusinessNavigation />

                      {/* Main Content */}
                      <main className="pb-20 md:pb-0">{children}</main>
                    </div>
                  </BusinessGuard>
                </ToastProvider>
              </WebSocketProvider>
            </I18nProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

