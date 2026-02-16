'use client';

import { usePlatformStats, useSystemHealth } from '@/hooks/useAdmin';
import { useAuth } from '@mot/auth';
import {
  Users,
  Building2,
  ShoppingBag,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Shield,
  Activity,
  RefreshCw,
  Database,
  Server,
  HardDrive,
  List,
} from 'lucide-react';
import { cn } from '@mot/ui';

/**
 * Admin Dashboard Page
 *
 * Platform-wide overview with:
 * - Platform statistics
 * - Real-time metrics
 * - Recent activity
 * - System health
 * - Quick actions
 */
export default function AdminDashboardPage() {
  const { activeRole } = useAuth();
  const { data: stats, isLoading, refetch } = usePlatformStats();
  const { data: systemHealth, isLoading: healthLoading } = useSystemHealth();

  const isSuperAdmin = activeRole?.role_name === 'super_admin';

  // System health status helper
  const getHealthStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600 bg-green-50';
      case 'degraded': return 'text-amber-600 bg-amber-50';
      case 'unhealthy': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getHealthIcon = (status: string) => {
    switch (status) {
      case 'healthy': return CheckCircle;
      case 'degraded': return AlertCircle;
      case 'unhealthy': return XCircle;
      default: return AlertCircle;
    }
  };

  // Platform metrics
  const metrics = [
    {
      title: 'Total Users',
      value: stats?.total_users || 0,
      change: stats?.user_growth || 0,
      icon: Users,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-100',
      textColor: 'text-blue-600',
    },
    {
      title: 'Total Businesses',
      value: stats?.total_businesses || 0,
      change: stats?.business_growth || 0,
      icon: Building2,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-100',
      textColor: 'text-purple-600',
    },
    {
      title: 'Total Orders',
      value: stats?.total_orders || 0,
      change: stats?.order_growth || 0,
      icon: ShoppingBag,
      color: 'from-emerald-500 to-emerald-600',
      bgColor: 'bg-emerald-100',
      textColor: 'text-emerald-600',
    },
    {
      title: 'Total Revenue',
      value: `$${(stats?.total_revenue || 0).toLocaleString()}`,
      change: stats?.revenue_growth || 0,
      icon: DollarSign,
      color: 'from-amber-500 to-amber-600',
      bgColor: 'bg-amber-100',
      textColor: 'text-amber-600',
    },
  ];

  // Status cards
  const statusCards = [
    {
      title: 'Active Users',
      value: stats?.active_users || 0,
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Active Businesses',
      value: stats?.active_businesses || 0,
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Pending Approvals',
      value: stats?.pending_approvals || 0,
      icon: Clock,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
    },
    {
      title: 'Flagged Reviews',
      value: stats?.flagged_reviews || 0,
      icon: AlertCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
  ];

  return (
    <div className="min-h-screen bg-background px-4 py-6 lg:px-8 lg:py-8 text-text">
      <div className="max-w-7xl mx-auto space-y-6 lg:space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 text-white shadow-sm shadow-black/20">
              {isSuperAdmin ? <Shield className="h-5 w-5" /> : <Activity className="h-5 w-5" />}
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Admin Dashboard</h1>
              <p className="mt-1 text-sm text-text-muted">
                {isSuperAdmin ? 'Super Admin' : 'Admin'} • Platform overview
              </p>
            </div>
          </div>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-muted transition"
          >
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="h-12 w-12 rounded-full border-2 border-primary-500/30 border-t-primary-500 animate-spin" />
          </div>
        )}

        {/* Metrics Grid */}
        {!isLoading && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              {metrics.map((metric, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-border bg-surface/80 p-5 shadow-sm shadow-black/5 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm text-text-muted mb-2">{metric.title}</p>
                      <p className="text-2xl lg:text-3xl font-semibold tracking-tight">
                        {metric.value}
                      </p>
                      {metric.change !== undefined && (
                        <div className="flex items-center gap-1 mt-2 text-sm">
                          {metric.change >= 0 ? (
                            <TrendingUp className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <TrendingDown className="w-4 h-4 text-red-500" />
                          )}
                          <span
                            className={cn(
                              'font-medium',
                              metric.change >= 0 ? 'text-emerald-500' : 'text-red-500'
                            )}
                          >
                            {Math.abs(metric.change)}%
                          </span>
                          <span className="text-xs text-text-muted">vs last month</span>
                        </div>
                      )}
                    </div>
                    <div className={cn('p-3 rounded-xl bg-gradient-to-br', metric.color)}>
                      <metric.icon className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Status Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {statusCards.map((card, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-border bg-surface/80 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-muted">
                      <card.icon className={cn('w-5 h-5', card.color)} />
                    </div>
                    <div>
                      <p className="text-xs text-text-muted">{card.title}</p>
                      <p className={cn('text-xl font-semibold tracking-tight', card.color)}>
                        {card.value}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* System Health */}
            <div className="rounded-2xl border border-border bg-surface/80 p-5 shadow-sm shadow-black/5">
              <h3 className="text-lg font-semibold mb-4">System Health</h3>
              {healthLoading ? (
                <div className="flex items-center justify-center py-4">
                  <div className="h-6 w-6 rounded-full border-2 border-primary-500/30 border-t-primary-500 animate-spin" />
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Database', status: systemHealth?.database?.status || 'unknown', icon: Database },
                    { label: 'API', status: systemHealth?.api?.status || 'unknown', icon: Server },
                    { label: 'Cache', status: systemHealth?.cache?.status || 'unknown', icon: List },
                    { label: 'Storage', status: systemHealth?.storage?.status || 'unknown', icon: HardDrive },
                  ].map((health, index) => {
                    const StatusIcon = getHealthIcon(health.status);
                    return (
                      <div
                        key={index}
                        className={cn(
                          'rounded-xl p-4 border border-border',
                          getHealthStatusColor(health.status)
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <health.icon className="w-5 h-5" />
                          <div>
                            <p className="text-xs opacity-80">{health.label}</p>
                            <div className="flex items-center gap-1">
                              <StatusIcon className="w-4 h-4" />
                              <span className="text-sm font-medium capitalize">{health.status}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {systemHealth && (
                <p className="text-xs text-text-muted mt-3">
                  Last checked: {new Date().toLocaleString()}
                </p>
              )}
            </div>

            {/* Quick Actions */}
            <div className="rounded-2xl border border-border bg-surface/80 p-5 shadow-sm shadow-black/5">
              <h3 className="text-lg font-semibold mb-4">Quick actions</h3>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <button className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background/60 p-4 text-sm font-medium text-text hover:bg-muted transition-colors min-h-[96px]">
                  <Building2 className="w-6 h-6 text-primary-600" />
                  <span className="text-center">Manage businesses</span>
                </button>
                <button className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background/60 p-4 text-sm font-medium text-text hover:bg-muted transition-colors min-h-[96px]">
                  <Users className="w-6 h-6 text-primary-600" />
                  <span className="text-center">Manage users</span>
                </button>
                <button className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background/60 p-4 text-sm font-medium text-text hover:bg-muted transition-colors min-h-[96px]">
                  <Clock className="w-6 h-6 text-amber-500" />
                  <span className="text-center">Pending approvals</span>
                </button>
                <button className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background/60 p-4 text-sm font-medium text-text hover:bg-muted transition-colors min-h-[96px]">
                  <AlertCircle className="w-6 h-6 text-red-500" />
                  <span className="text-center">Flagged content</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

