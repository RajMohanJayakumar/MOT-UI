'use client';

import { CompactThemeToggle } from '@mot/ui';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-text">
      <header className="border-b border-border/60 bg-surface/80 backdrop-blur">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="MOT Logo" className="h-8 w-auto" />
            <span className="text-lg font-semibold">Make On Time</span>
          </div>
          <CompactThemeToggle />
        </div>
      </header>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-600 to-secondary-600 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            Skip the Queue,<br />Save Your Time
          </h1>
          <p className="text-xl md:text-2xl mb-8 text-white/90">
            Order ahead, arrive on time, skip the wait
          </p>
          <div className="flex gap-4 justify-center">
            <a
              href="http://localhost:3001"
              className="px-8 py-4 bg-white text-primary-600 rounded-lg font-semibold hover:bg-muted transition"
            >
              Get Started
            </a>
            <a
              href="http://localhost:3002"
              className="px-8 py-4 border-2 border-white text-white rounded-lg font-semibold hover:bg-white/10 transition"
            >
              For Businesses
            </a>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-12">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🔍</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Discover</h3>
              <p className="text-text-muted">
                Find restaurants, clinics, salons near you
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📱</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Order Ahead</h3>
              <p className="text-text-muted">
                Place your order or book appointment online
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">⚡</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Skip the Queue</h3>
              <p className="text-text-muted">
                Arrive on time, get served immediately
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-surface">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-6">
            Ready to Save Time?
          </h2>
          <p className="text-xl text-text-muted mb-8">
            Join thousands of users who skip the queue every day
          </p>
          <a
            href="http://localhost:3001"
            className="px-8 py-4 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition inline-block"
          >
            Start Now - It&apos;s Free
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-text-muted">
            © 2025 Make On Time. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}

