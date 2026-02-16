/**
 * Customer Login Page
 * Responsive login form for customer authentication
 *
 * Responsive Design:
 * Mobile (50%): Full-screen form, large inputs
 * Tablet (20%): Centered card, medium inputs
 * Desktop (30%): Centered card with illustration, larger form
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Mail, Lock, AlertCircle, ArrowLeft } from 'lucide-react';
import { cn } from '@mot/ui/lib/utils';
import { useAuthStore, SSOButtons, useSSO } from '@mot/auth';
import type { SSOProvider } from '@mot/auth';
import { apiClient } from '@mot/api-client';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { ssoLogin } = useSSO();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Handle SSO login
  const handleSSOSuccess = async (provider: SSOProvider, idToken: string) => {
    setError('');
    const result = await ssoLogin(provider, idToken, '/discover');
    if (!result.success && result.error) {
      setError(result.error);
    }
  };

  const handleSSOError = (errorMessage: string) => {
    setError(errorMessage);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // Call login API - response is now the inner data object (user, available_roles, etc.)
      const response = await apiClient.post<{
        user: any;
        available_roles: any[];
        active_role: any;
      }>('/auth/login', formData);

      if (!response.user) {
        throw new Error('Login failed');
      }

      // Set auth state
      setAuth(
        response.user,
        response.available_roles || [],
        response.active_role || null
      );

      // Wait for persistence
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Redirect to discover page
      router.push('/discover');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/10 flex items-center justify-center p-4">
      {/* Back Button - Mobile Only */}
      <button
        onClick={() => router.push('/')}
        className="lg:hidden fixed top-4 left-4 p-2 bg-card border border-border rounded-lg hover:bg-muted transition-colors touch-manipulation z-10"
        style={{ minHeight: '44px', minWidth: '44px' }}
      >
        <ArrowLeft className="h-5 w-5" />
      </button>

      <div className="w-full max-w-md">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <img src="/logo.png" alt="MOT Logo" className="mx-auto h-16 w-auto mb-4" />
          <h1 className="text-3xl lg:text-4xl font-bold mb-2">Welcome Back</h1>
          <p className="text-muted-foreground">Sign in to your account</p>
        </div>

        {/* Login Card */}
        <div className="bg-card border border-border rounded-xl lg:rounded-2xl p-6 lg:p-8 shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error Message */}
            {error && (
              <div role="alert" className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-3 lg:py-3.5 border border-border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-base bg-background"
                  placeholder="you@example.com"
                  style={{ minHeight: '48px' }}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-12 py-3 lg:py-3.5 border border-border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-base bg-background"
                  placeholder="Enter your password"
                  style={{ minHeight: '48px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* Forgot Password */}
            <div className="flex items-center justify-end">
              <Link
                href="/auth/forgot-password"
                className="text-sm text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className={cn(
                "w-full py-3 px-4 rounded-lg lg:rounded-xl font-medium transition-all",
                "bg-primary text-primary-foreground hover:bg-primary/90",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              )}
              style={{ minHeight: '48px' }}
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* SSO Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-card text-muted-foreground">Or continue with</span>
            </div>
          </div>

          {/* SSO Buttons */}
          <SSOButtons
            onSuccess={handleSSOSuccess}
            onError={handleSSOError}
            disabled={isLoading}
            variant="customer"
          />

          {/* Sign Up Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-card text-muted-foreground">Don&apos;t have an account?</span>
            </div>
          </div>

          {/* Sign Up Link */}
          <Link href="/auth/register">
            <button
              type="button"
              className={cn(
                "w-full py-3 px-4 rounded-lg lg:rounded-xl font-medium transition-all",
                "bg-background border border-border hover:bg-muted",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              )}
              style={{ minHeight: '48px' }}
            >
              Create Account
            </button>
          </Link>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-muted-foreground mt-6">
          By signing in, you agree to our{' '}
          <Link href="/terms" className="text-primary hover:underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-primary hover:underline">
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}


