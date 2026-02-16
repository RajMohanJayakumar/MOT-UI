import React from 'react';
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { QueryProvider, WebSocketProvider } from '@mot/api-client';
import { ThemeProvider, ToastProvider, themeScript } from '@mot/ui';
import { I18nProvider } from '@mot/i18n';
import { CustomerGuard, CustomerNavigation } from '../components';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Make On Time - Customer',
  description: 'Discover businesses, order ahead, skip the queue',
  keywords: ['queue management', 'order ahead', 'skip the line', 'restaurant ordering', 'appointment booking'],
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

export default function CustomerLayout({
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
                  <CustomerGuard>
                  <div className="min-h-screen bg-background">
                    {/* Navigation */}
                    <CustomerNavigation />

                    {/* Main Content */}
                    <main className="pb-20 md:pb-0">{children}</main>

                    {/* Footer - Hidden on mobile, shown on desktop */}
                    <footer className="hidden md:block bg-surface border-t border-border mt-12">
                      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
                          <div>
                            <h3 className="text-lg font-bold text-text mb-4">
                              Make On Time
                            </h3>
                            <p className="text-sm text-text-muted">
                              Skip the queue, save your time. Book appointments, order food, and manage your schedule all in one place.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-text mb-3">Quick Links</h4>
                            <ul className="space-y-2 text-sm text-text-muted">
                              <li><a href="/discover" className="hover:text-primary transition-colors">Discover</a></li>
                              <li><a href="/orders" className="hover:text-primary transition-colors">My Orders</a></li>
                              <li><a href="/bookings" className="hover:text-primary transition-colors">Bookings</a></li>
                              <li><a href="/favorites" className="hover:text-primary transition-colors">Favorites</a></li>
                            </ul>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-text mb-3">Support</h4>
                            <ul className="space-y-2 text-sm text-text-muted">
                              <li><a href="/help" className="hover:text-primary transition-colors">Help Center</a></li>
                              <li><a href="/settings" className="hover:text-primary transition-colors">Settings</a></li>
                              <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
                              <li><a href="#" className="hover:text-primary transition-colors">Terms of Service</a></li>
                            </ul>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-text mb-3">Connect</h4>
                            <ul className="space-y-2 text-sm text-text-muted">
                              <li><a href="#" className="hover:text-primary transition-colors">Twitter</a></li>
                              <li><a href="#" className="hover:text-primary transition-colors">Facebook</a></li>
                              <li><a href="#" className="hover:text-primary transition-colors">Instagram</a></li>
                              <li><a href="#" className="hover:text-primary transition-colors">LinkedIn</a></li>
                            </ul>
                          </div>
                        </div>
                        <div className="border-t border-border pt-6">
                          <p className="text-center text-text-muted text-sm">
                            © 2024 Make On Time. All rights reserved.
                          </p>
                        </div>
                      </div>
                    </footer>
                  </div>
                  </CustomerGuard>
                </ToastProvider>
              </WebSocketProvider>
            </I18nProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

