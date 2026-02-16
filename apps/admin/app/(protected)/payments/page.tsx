'use client';

/**
 * Payment Analytics Dashboard
 * Admin view for monitoring all payments, transactions, and revenue
 */

import { useState, useMemo } from 'react';
import { Card, Button, Input, useDebounce } from '@mot/ui';
import { PaymentHistory, PaymentSummary, type PaymentHistoryItem } from '@mot/ui';
import { DollarSign, TrendingUp, RefreshCw, Download, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAdminPaymentAnalytics } from '@mot/api-client';

export default function PaymentsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending' | 'failed' | 'refunded'>('all');
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'all'>('month');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Debounce search term for backend search
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Fetch payment analytics from backend API with pagination
  const { data: paymentsData, isLoading, refetch } = useAdminPaymentAnalytics({
    date_range: dateRange,
    status: statusFilter,
    page,
    page_size: pageSize,
    search: debouncedSearchTerm || undefined,
  });

  const totalPages = paymentsData?.total_pages || 1;
  const total = paymentsData?.total || 0;

  // Transform API response to PaymentHistoryItem format expected by the component
  const transformedPayments: PaymentHistoryItem[] = useMemo(() => {
    if (!paymentsData?.payments) return [];
    return paymentsData.payments.map((p) => ({
      id: p.id,
      amount: p.amount,
      currency: 'INR',
      payment_method: p.paymentMethod || 'unknown',
      payment_status: p.paymentStatus,
      razorpay_payment_id: undefined,
      refund_status: p.paymentStatus === 'refunded' ? 'full' : 'none',
      refunded_amount: p.paymentStatus === 'refunded' ? p.amount : 0,
      created_at: p.createdAt,
      order_id: undefined,
    }));
  }, [paymentsData?.payments]);

  const metrics = [
    {
      label: 'Total Revenue',
      value: `₹${paymentsData?.metrics.totalRevenue.toLocaleString() || 0}`,
      change: '+12.5%',
      icon: DollarSign,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      label: 'This Month',
      value: `₹${paymentsData?.metrics.monthRevenue.toLocaleString() || 0}`,
      change: '+8.2%',
      icon: TrendingUp,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      label: 'Success Rate',
      value: `${paymentsData?.metrics.successRate.toFixed(1) || 0}%`,
      change: '+2.1%',
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      label: 'Avg Order Value',
      value: `₹${paymentsData?.metrics.averageOrderValue.toFixed(2) || 0}`,
      change: '+5.3%',
      icon: DollarSign,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
  ];

  const statusOptions = [
    { value: 'all', label: 'All Payments' },
    { value: 'completed', label: 'Completed' },
    { value: 'pending', label: 'Pending' },
    { value: 'failed', label: 'Failed' },
    { value: 'refunded', label: 'Refunded' },
  ];

  const dateRangeOptions = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
    { value: 'all', label: 'All Time' },
  ];

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Payment Analytics</h1>
            <p className="text-muted-foreground mt-1">
              Monitor transactions, revenue, and payment performance
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <Card key={metric.label} className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">{metric.label}</p>
                    <p className="text-2xl font-bold">{metric.value}</p>
                    <p className="text-sm text-green-600 mt-1">{metric.change}</p>
                  </div>
                  <div className={`p-3 rounded-lg ${metric.bgColor}`}>
                    <Icon className={`w-6 h-6 ${metric.color}`} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by payment ID, order ID, or customer..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="px-4 py-2 border border-border rounded-lg bg-background"
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
                className="px-4 py-2 border border-border rounded-lg bg-background"
              >
                {dateRangeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {/* Payment Summary */}
        {paymentsData?.summary && (
          <PaymentSummary
            totalAmount={paymentsData.summary.totalAmount}
            currency="INR"
            successfulPayments={paymentsData.summary.successfulPayments}
            failedPayments={paymentsData.summary.failedPayments}
            refundedAmount={paymentsData.summary.refundedAmount}
          />
        )}

        {/* Payment History */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : transformedPayments.length > 0 ? (
            <PaymentHistory payments={transformedPayments} />
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No payment transactions found</p>
              <p className="text-sm mt-2">Payments will appear here once customers start making purchases</p>
            </div>
          )}
        </Card>

        {/* Pagination */}
        {total > 0 && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <p className="text-sm text-muted-foreground">
                Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} payments
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Rows per page:</span>
                <select
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  className="px-2 py-1 border border-border rounded-md bg-background text-sm"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              <span className="text-sm">Page {page} of {totalPages}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

