/**
 * Auth Layout
 * Layout for authentication pages (login, register, etc.)
 * Does NOT include AdminGuard to prevent redirect loops
 * Does NOT include AdminNavigation to keep auth pages clean
 */

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

