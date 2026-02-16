/**
 * Auth Layout
 * Layout for authentication pages (login, register, etc.)
 * Does NOT include BusinessGuard to prevent redirect loops
 */

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

