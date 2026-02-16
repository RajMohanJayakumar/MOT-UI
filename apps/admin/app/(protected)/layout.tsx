/**
 * Protected Layout for Admin App
 *
 * Wraps all protected admin routes with:
 * - AdminGuard (Authentication & Authorization)
 * - AdminNavigation (Sidebar navigation)
 * - NotificationSync (Real-time notifications)
 * - AdminApiErrorHandler (Global 401/403 error handling)
 */

import { AdminGuard, AdminNavigation, AdminApiErrorHandler } from '../../components';
import { NotificationSync } from '../../components/NotificationSync';

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminGuard>
      <div className="min-h-screen bg-background">
        {/* Global API Error Handler for 401/403 */}
        <AdminApiErrorHandler />

        {/* Notification Sync */}
        <NotificationSync />

        {/* Sidebar Navigation */}
        <AdminNavigation />

        {/* Main Content - with left margin for sidebar on desktop */}
        <main className="lg:ml-64 pt-[57px] lg:pt-0">
          {children}
        </main>
      </div>
    </AdminGuard>
  );
}

