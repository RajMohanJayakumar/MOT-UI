/**
 * Business Register Page
 * Registration form for new business owners
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Mail, Lock, User, Phone, AlertCircle, ArrowLeft, Check, X } from 'lucide-react';
import { cn } from '@mot/ui/lib/utils';
import { useAuthStore, SSOButtons, useSSO } from '@mot/auth';
import type { SSOProvider } from '@mot/auth';
import { apiClient } from '@mot/api-client';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export default function BusinessRegisterPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const validateUser = useAuthStore((state) => state.validateUser);
  const { ssoLogin } = useSSO();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Handle SSO signup
  const handleSSOSuccess = async (provider: SSOProvider, idToken: string) => {
    setErrors({});
    const result = await ssoLogin(provider, idToken, '/dashboard');
    if (!result.success && result.error) {
      setErrors({ submit: result.error });
    }
  };

  const handleSSOError = (errorMessage: string) => {
    setErrors({ submit: errorMessage });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const calculatePasswordStrength = (pwd: string): { score: number; label: string; color: string } => {
    let score = 0;
    if (!pwd) return { score: 0, label: '', color: '' };

    if (pwd.length >= 8) score += 1;
    if (pwd.length >= 12) score += 1;
    if (/[a-z]/.test(pwd)) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^a-zA-Z\d]/.test(pwd)) score += 1;

    if (score <= 2) return { score, label: 'Weak', color: 'bg-destructive' };
    if (score <= 4) return { score, label: 'Fair', color: 'bg-yellow-500' };
    if (score <= 5) return { score, label: 'Good', color: 'bg-blue-500' };
    return { score, label: 'Strong', color: 'bg-green-500' };
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name) {
      newErrors.name = 'Name is required';
    } else if (formData.name.length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    if (formData.phone && !/^\+?[\d\s-()]+$/.test(formData.phone)) {
      newErrors.phone = 'Invalid phone number';
    }

    // Password validation (respects DEV_MODE)
    const isDevMode = process.env.NEXT_PUBLIC_DEV_MODE === 'true';

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (!isDevMode && formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.acceptTerms) {
      newErrors.acceptTerms = 'You must accept the terms and conditions';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      // Call register API with customer and business_owner roles
      const response = await apiClient.post<{
        user: any;
        available_roles: any[];
        active_role: any;
      }>('/auth/register', {
        name: formData.name,
        email: formData.email,
        phone_number: formData.phone,
        password: formData.password,
        roles: ['customer', 'business_owner'],
      });

      if (!response.user) {
        throw new Error('Registration failed');
      }

      // Set auth state
      setAuth(
        response.user,
        response.available_roles || [],
        response.active_role || null
      );

      // Fetch business contexts from /auth/me endpoint
      // This is needed because registration response doesn't include business_contexts
      // The backend creates a placeholder business during registration for business_owner role
      await validateUser();

      // Wait for Zustand persist middleware to save to localStorage
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Redirect to dashboard - business owners can access without a business
      // They can create their business, add services, add staff, etc.
      // The business will be in "pending" status until admin approves it
      router.push('/dashboard');
    } catch (err: any) {
      setErrors({ submit: err.message || 'Registration failed. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const passwordStrength = calculatePasswordStrength(formData.password);

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-500/5 via-background to-red-500/10 flex items-center justify-center p-4 py-8">
      {/* Back Button - Mobile Only */}
      <button
        onClick={() => router.push('/')}
        className="lg:hidden fixed top-4 left-4 p-2 bg-card border border-border rounded-lg hover:bg-muted transition-colors touch-manipulation z-10"
        style={{ minHeight: '44px', minWidth: '44px' }}
      >
        <ArrowLeft className="h-5 w-5" />
      </button>

      <div className="w-full max-w-lg">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <img src="/logo.png" alt="MOT Logo" className="mx-auto h-16 w-auto mb-4" />
          <h1 className="text-3xl lg:text-4xl font-bold mb-2">Create Business Account</h1>
          <p className="text-muted-foreground">Start managing your business with MOT</p>
        </div>

        {/* Register Card */}
        <div className="bg-card border border-border rounded-xl lg:rounded-2xl p-6 lg:p-8 shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error Message */}
            {errors.submit && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">{errors.submit}</p>
              </div>
            )}

            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium mb-2">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className={cn(
                    "w-full pl-10 pr-4 py-3 lg:py-3.5 border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-base bg-background",
                    errors.name ? 'border-destructive' : 'border-border'
                  )}
                  placeholder="John Doe"
                  style={{ minHeight: '48px' }}
                />
              </div>
              {errors.name && (
                <p className="mt-1 text-sm text-destructive flex items-center gap-1">
                  <X className="h-3 w-3" />
                  {errors.name}
                </p>
              )}
            </div>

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
                  className={cn(
                    "w-full pl-10 pr-4 py-3 lg:py-3.5 border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-base bg-background",
                    errors.email ? 'border-destructive' : 'border-border'
                  )}
                  placeholder="you@business.com"
                  style={{ minHeight: '48px' }}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-sm text-destructive flex items-center gap-1">
                  <X className="h-3 w-3" />
                  {errors.email}
                </p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium mb-2">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  className={cn(
                    "w-full pl-10 pr-4 py-3 lg:py-3.5 border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-base bg-background",
                    errors.phone ? 'border-destructive' : 'border-border'
                  )}
                  placeholder="+1 (555) 123-4567"
                  style={{ minHeight: '48px' }}
                />
              </div>
              {errors.phone && (
                <p className="mt-1 text-sm text-destructive flex items-center gap-1">
                  <X className="h-3 w-3" />
                  {errors.phone}
                </p>
              )}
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
                  autoComplete="new-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className={cn(
                    "w-full pl-10 pr-12 py-3 lg:py-3.5 border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-base bg-background",
                    errors.password ? 'border-destructive' : 'border-border'
                  )}
                  placeholder="Create a strong password"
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
              {errors.password && (
                <p className="mt-1 text-sm text-destructive flex items-center gap-1">
                  <X className="h-3 w-3" />
                  {errors.password}
                </p>
              )}
              {/* Password Strength */}
              {formData.password && !errors.password && (
                <div className="mt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-muted-foreground">Password Strength:</span>
                    <span className={cn("text-xs font-medium", passwordStrength.label === 'Weak' && 'text-destructive', passwordStrength.label === 'Fair' && 'text-yellow-600', passwordStrength.label === 'Good' && 'text-blue-600', passwordStrength.label === 'Strong' && 'text-green-600')}>
                      {passwordStrength.label}
                    </span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className={cn("h-full transition-all", passwordStrength.color)}
                      style={{ width: `${(passwordStrength.score / 6) * 100}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={cn(
                    "w-full pl-10 pr-12 py-3 lg:py-3.5 border rounded-lg lg:rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-base bg-background",
                    errors.confirmPassword ? 'border-destructive' : 'border-border'
                  )}
                  placeholder="Confirm your password"
                  style={{ minHeight: '48px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-sm text-destructive flex items-center gap-1">
                  <X className="h-3 w-3" />
                  {errors.confirmPassword}
                </p>
              )}
              {formData.confirmPassword && formData.password === formData.confirmPassword && (
                <p className="mt-1 text-sm text-green-600 flex items-center gap-1">
                  <Check className="h-3 w-3" />
                  Passwords match
                </p>
              )}
            </div>

            {/* Terms and Conditions */}
            <div>
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="acceptTerms"
                  name="acceptTerms"
                  checked={formData.acceptTerms}
                  onChange={handleChange}
                  className="mt-1 h-4 w-4 rounded border-border text-orange-500 focus:ring-2 focus:ring-orange-500 cursor-pointer"
                />
                <label htmlFor="acceptTerms" className="text-sm text-muted-foreground cursor-pointer">
                  I agree to the{' '}
                  <Link
                    href="/terms"
                    className="text-orange-600 hover:underline"
                    onClick={(e) => e.stopPropagation()}
                    target="_blank"
                  >
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link
                    href="/privacy"
                    className="text-orange-600 hover:underline"
                    onClick={(e) => e.stopPropagation()}
                    target="_blank"
                  >
                    Privacy Policy
                  </Link>
                </label>
              </div>
              {errors.acceptTerms && (
                <p className="mt-1 text-sm text-destructive flex items-center gap-1">
                  <X className="h-3 w-3" />
                  {errors.acceptTerms}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className={cn(
                "w-full py-3 px-4 rounded-lg lg:rounded-xl font-medium transition-all",
                "bg-gradient-to-r from-orange-500 to-red-600 text-white hover:from-orange-600 hover:to-red-700",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                "focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
              )}
              style={{ minHeight: '48px' }}
            >
              {isLoading ? 'Creating Account...' : 'Create Business Account'}
            </button>
          </form>

          {/* SSO Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-card text-muted-foreground">Or sign up with</span>
            </div>
          </div>

          {/* SSO Buttons */}
          <SSOButtons
            onSuccess={handleSSOSuccess}
            onError={handleSSOError}
            disabled={isLoading}
            variant="business"
          />

          {/* Sign In Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-card text-muted-foreground">Already have an account?</span>
            </div>
          </div>

          {/* Sign In Link */}
          <Link href="/auth/login">
            <button
              type="button"
              className="w-full py-3 px-4 rounded-lg lg:rounded-xl font-medium border border-border hover:bg-muted transition-colors"
              style={{ minHeight: '48px' }}
            >
              Sign In
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}


