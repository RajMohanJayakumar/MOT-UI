'use client';

import Link from 'next/link';
import { Home, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-background px-4 py-16 text-text">
      {/* Ambient gradients */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -right-32 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-32 h-72 w-72 rounded-full bg-secondary-500/10 blur-3xl" />
      </div>

      <div className="max-w-lg w-full rounded-3xl border border-border/60 bg-surface/80 backdrop-blur-xl shadow-xl shadow-black/10 p-8 md:p-10">
        <div className="mb-8">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-text-muted">
            This line is closed
          </p>
          <h1 className="mt-3 text-6xl md:text-7xl font-black leading-none bg-clip-text text-transparent bg-gradient-to-br from-primary-500 to-secondary-500">
            404
          </h1>
          <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-border/60 bg-background/60 px-4 py-2 text-sm text-text-muted">
            <Search className="h-4 w-4" />
            <span>We couldn&apos;t find this page in the queue.</span>
          </div>
        </div>

        <div className="space-y-4 mb-8">
          <h2 className="text-2xl font-semibold">Page not found</h2>
          <p className="text-text-muted">
            The page you&apos;re looking for may have moved, been removed, or is temporarily unavailable.
            Let&apos;s get you back to discovering nearby businesses.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/discover"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 text-white px-6 py-3 text-sm font-medium shadow-sm shadow-primary/30 transition hover:-translate-y-0.5 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Home className="h-4 w-4" />
            <span>Go to home</span>
          </Link>
          <Link
            href="/discover"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-6 py-3 text-sm font-medium text-text hover:bg-muted transition"
          >
            <Search className="h-4 w-4" />
            <span>Discover businesses</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

