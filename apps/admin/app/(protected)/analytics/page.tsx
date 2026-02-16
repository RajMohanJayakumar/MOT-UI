/**
 * Admin Analytics Overview Page
 *
 * Displays platform overview metrics and key statistics
 */

'use client';

import { Users, Building2, ShoppingCart, DollarSign, TrendingUp, TrendingDown, Activity, BarChart3 } from 'lucide-react';
import { useAdminDashboardStats } from '@mot/api-client/hooks';
import { useLogAction } from '@mot/audit-log';
import { useEffect } from 'react';
import Link from 'next/link';

export default function AnalyticsOverviewPage() {
  const { data: stats, isLoading } = useAdminDashboardStats();
  const logAction = useLogAction();

  // Log analytics view
  useEffect(() => {
    logAction({
      event_type: 'generic.read',
      severity: 'info',
      action: 'Viewed analytics overview',
      target_type: 'analytics',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background px-4 py-6 sm:px-6 sm:py-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Users',
      value: stats?.total_users || 0,
      change: stats?.users_growth || 0,
      icon: Users,
      color: 'bg-blue-500',
      link: '/users',
    },
    {
      title: 'Total Businesses',
      value: stats?.total_businesses || 0,
      change: stats?.businesses_growth || 0,
      icon: Building2,
      color: 'bg-green-500',
      link: '/businesses',
    },
    {
      title: 'Total Orders',
      value: stats?.total_orders || 0,
      change: stats?.orders_growth || 0,
      icon: ShoppingCart,
      color: 'bg-purple-500',
    },
    {
      title: 'Total Revenue',
      value: `$${(stats?.total_revenue || 0).toLocaleString()}`,
      change: stats?.revenue_growth || 0,
      icon: DollarSign,
      color: 'bg-amber-500',
      link: '/analytics/revenue',
    },
    {
      title: 'Active Users',
      value: stats?.active_users || 0,
      icon: Activity,
      color: 'bg-teal-500',
    },
    {
      title: 'Active Businesses',
      value: stats?.active_businesses || 0,
      icon: Building2,
      color: 'bg-indigo-500',
    },
  ];

  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:px-6 sm:py-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text">Analytics Overview</h1>
          <p className="text-text-muted mt-1">Platform performance and key metrics</p>
        </div>

        {/* Quick Links */}
        <div className="flex gap-3 overflow-x-auto pb-2">
          <Link
            href="/analytics"
            className="px-4 py-2 rounded-lg font-medium whitespace-nowrap bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
          >
            Overview
          </Link>
          <Link
            href="/analytics/revenue"
            className="px-4 py-2 bg-muted text-text-muted hover:bg-muted/80 border border-border/60 rounded-lg font-medium whitespace-nowrap transition-colors"
          >
            Revenue
          </Link>
          <Link
            href="/analytics/users"
            className="px-4 py-2 bg-muted text-text-muted hover:bg-muted/80 border border-border/60 rounded-lg font-medium whitespace-nowrap transition-colors"
          >
            User Growth
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            const hasChange = stat.change !== undefined;
            const isPositive = (stat.change || 0) >= 0;

            const CardContent = (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-text-muted">{stat.title}</p>
                    <p className="text-2xl font-bold text-text mt-2">{stat.value}</p>
                    {hasChange && (
                      <div className={`flex items-center gap-1 mt-2 text-sm font-medium ${
                        isPositive ? 'text-emerald-500' : 'text-red-500'
                      }`}>
                        {isPositive ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                        <span>{Math.abs(stat.change || 0)}%</span>
                      </div>
                    )}
                  </div>
                  <div className={`p-3 rounded-lg ${stat.color}`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </>
            );

            return stat.link ? (
              <Link
                key={index}
                href={stat.link}
                className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5 hover:shadow-md transition-shadow"
              >
                {CardContent}
              </Link>
            ) : (
              <div
                key={index}
                className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5"
              >
                {CardContent}
              </div>
            );
          })}
        </div>

        {/* Platform Health Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* System Health */}
          <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-emerald-500" />
              <h3 className="font-semibold text-text">Platform Health</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-muted/50 rounded-lg p-4 text-center">
                <p className="text-2xl font-bold text-emerald-600">{stats?.active_businesses || 0}</p>
                <p className="text-xs text-text-muted mt-1">Active Businesses</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4 text-center">
                <p className="text-2xl font-bold text-blue-600">{stats?.active_users || 0}</p>
                <p className="text-xs text-text-muted mt-1">Active Users</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4 text-center">
                <p className="text-2xl font-bold text-purple-600">{stats?.total_orders || 0}</p>
                <p className="text-xs text-text-muted mt-1">Total Orders</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4 text-center">
                <p className="text-2xl font-bold text-amber-600">${((stats?.total_revenue || 0) / 1000).toFixed(1)}K</p>
                <p className="text-xs text-text-muted mt-1">Total Revenue</p>
              </div>
            </div>
          </div>

          {/* Growth Trends */}
          <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-blue-500" />
              <h3 className="font-semibold text-text">Growth Trends (30 days)</h3>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-text-muted">User Growth</span>
                  <span className={`text-sm font-medium ${(stats?.users_growth || 0) >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {(stats?.users_growth || 0) >= 0 ? '+' : ''}{stats?.users_growth || 0}%
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${(stats?.users_growth || 0) >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                    style={{ width: `${Math.min(Math.abs(stats?.users_growth || 0), 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-text-muted">Business Growth</span>
                  <span className={`text-sm font-medium ${(stats?.businesses_growth || 0) >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {(stats?.businesses_growth || 0) >= 0 ? '+' : ''}{stats?.businesses_growth || 0}%
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${(stats?.businesses_growth || 0) >= 0 ? 'bg-blue-500' : 'bg-red-500'}`}
                    style={{ width: `${Math.min(Math.abs(stats?.businesses_growth || 0), 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-text-muted">Revenue Growth</span>
                  <span className={`text-sm font-medium ${(stats?.revenue_growth || 0) >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {(stats?.revenue_growth || 0) >= 0 ? '+' : ''}{stats?.revenue_growth || 0}%
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${(stats?.revenue_growth || 0) >= 0 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${Math.min(Math.abs(stats?.revenue_growth || 0), 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-text-muted">Order Growth</span>
                  <span className={`text-sm font-medium ${(stats?.orders_growth || 0) >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {(stats?.orders_growth || 0) >= 0 ? '+' : ''}{stats?.orders_growth || 0}%
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${(stats?.orders_growth || 0) >= 0 ? 'bg-purple-500' : 'bg-red-500'}`}
                    style={{ width: `${Math.min(Math.abs(stats?.orders_growth || 0), 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="rounded-2xl border border-border bg-gradient-to-r from-primary-50 to-surface p-6 shadow-sm shadow-black/5">
          <h3 className="font-semibold text-text mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link
              href="/users"
              className="flex items-center gap-2 p-3 bg-surface rounded-lg border border-border hover:border-primary transition-colors"
            >
              <Users className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium">Manage Users</span>
            </Link>
            <Link
              href="/businesses"
              className="flex items-center gap-2 p-3 bg-surface rounded-lg border border-border hover:border-primary transition-colors"
            >
              <Building2 className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium">Manage Businesses</span>
            </Link>
            <Link
              href="/analytics/revenue"
              className="flex items-center gap-2 p-3 bg-surface rounded-lg border border-border hover:border-primary transition-colors"
            >
              <DollarSign className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-medium">Revenue Details</span>
            </Link>
            <Link
              href="/analytics/users"
              className="flex items-center gap-2 p-3 bg-surface rounded-lg border border-border hover:border-primary transition-colors"
            >
              <TrendingUp className="w-4 h-4 text-purple-500" />
              <span className="text-sm font-medium">User Analytics</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

