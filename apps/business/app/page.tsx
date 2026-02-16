'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Business Root Page
 * Client-side redirect to /dashboard
 *
 * The /dashboard page handles:
 * - Displaying business overview and metrics
 * - Setup wizard for new business owners
 * - Business selector in navigation for multi-business users
 */
export default function BusinessRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard');
  }, [router]);

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-background px-4 py-16 text-text">
      {/* Ambient gradients */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -right-32 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-32 h-72 w-72 rounded-full bg-secondary-500/10 blur-3xl" />
      </div>

      <div className="max-w-sm w-full rounded-3xl border border-border/60 bg-surface/80 backdrop-blur-xl shadow-xl shadow-black/10 p-6 md:p-8 text-center">
        <div className="mx-auto h-12 w-12 rounded-full border-2 border-primary-500/40 border-t-primary-500 animate-spin" />
        <p className="mt-4 text-sm md:text-base text-text-muted">Redirecting...</p>
      </div>
    </div>
  );
}

