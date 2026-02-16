/**
 * Admin Revenue Analytics Page
 * 
 * Displays revenue trends and charts
 */

'use client';

import { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { useAdminPlatformMetrics } from '@mot/api-client/hooks';
import { useLogAction } from '@mot/audit-log';
import { RevenueChart, DateRangeSelector } from '../../../../components/analytics';
import Link from 'next/link';
import { subDays, format } from '@mot/utils';

export default function RevenueAnalyticsPage() {
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>('day');

  const { data: metrics, isLoading } = useAdminPlatformMetrics({
    start_date: startDate,
    end_date: endDate,
    granularity,
  });

  const logAction = useLogAction();

  // Log analytics view
  useEffect(() => {
    logAction({
      event_type: 'generic.read',
      severity: 'info',
      action: 'Viewed revenue analytics',
      target_type: 'analytics',
      metadata: { start_date: startDate, end_date: endDate, granularity },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate, granularity]);

  const handleExport = () => {
    // Export logic here
    logAction({
      event_type: 'generic.read',
      severity: 'info',
      action: 'Exported revenue data',
      target_type: 'analytics',
      metadata: { start_date: startDate, end_date: endDate },
    });
  };

  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:px-6 sm:py-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text">Revenue Analytics</h1>
            <p className="text-text-muted mt-1">Track revenue trends and performance</p>
          </div>
          <button
            onClick={handleExport}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
          >
            <Download className="w-5 h-5" />
            Export Data
          </button>
        </div>

        {/* Quick Links */}
        <div className="flex gap-3 overflow-x-auto pb-2">
          <Link
            href="/analytics"
            className="px-4 py-2 bg-muted text-text-muted hover:bg-muted/80 border border-border/60 rounded-lg font-medium whitespace-nowrap transition-colors"
          >
            Overview
          </Link>
          <Link
            href="/analytics/revenue"
            className="px-4 py-2 rounded-lg font-medium whitespace-nowrap bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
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

        {/* Date Range Selector */}
        <DateRangeSelector
          startDate={startDate}
          endDate={endDate}
          granularity={granularity}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onGranularityChange={setGranularity}
        />

        {/* Revenue Chart */}
        <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
          <h2 className="text-lg font-semibold text-text mb-4">Revenue Trend</h2>
          {isLoading ? (
            <div className="flex items-center justify-center h-96">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <RevenueChart data={metrics?.revenue_trend || []} />
          )}
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
            <p className="text-sm font-medium text-text-muted">Total Revenue</p>
            <p className="text-2xl font-bold text-text mt-2">
              ${(metrics?.revenue_trend?.reduce((sum, item) => sum + item.amount, 0) || 0).toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
            <p className="text-sm font-medium text-text-muted">Average Daily Revenue</p>
            <p className="text-2xl font-bold text-text mt-2">
              ${((metrics?.revenue_trend?.reduce((sum, item) => sum + item.amount, 0) || 0) / (metrics?.revenue_trend?.length || 1)).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface/80 p-6 shadow-sm shadow-black/5">
            <p className="text-sm font-medium text-text-muted">Peak Revenue Day</p>
            <p className="text-2xl font-bold text-text mt-2">
              ${Math.max(...(metrics?.revenue_trend?.map(item => item.amount) || [0])).toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

