'use client';

import { useState, useMemo, memo } from 'react';
import { useAuth } from '@mot/auth';
import { useStockSummary } from '../../hooks/useOrderItems';
import {
  Package,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Search,
  ArrowUpDown,
  CheckCircle2,
  XCircle,
  DollarSign,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@mot/ui';
import type { StockSummaryItem } from '@mot/api-client';

interface StockOverviewTabProps {
  branchId?: number;
}

const COLOR_CONFIG = {
  green: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
  amber: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
  red: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
  blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
};

const StatCard = memo(function StatCard({
  icon: Icon,
  label,
  value,
  subValue,
  color,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  subValue?: string;
  color: keyof typeof COLOR_CONFIG;
}) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center mb-3', COLOR_CONFIG[color])}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
      {subValue && <p className="text-xs text-gray-400 mt-0.5">{subValue}</p>}
    </div>
  );
});

const StockStatusBadge = memo(function StockStatusBadge({ status }: { status: string }) {
  const config = {
    in_stock: { label: 'In Stock', icon: CheckCircle2, className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
    low_stock: { label: 'Low Stock', icon: AlertTriangle, className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
    out_of_stock: { label: 'Out of Stock', icon: XCircle, className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  }[status] || { label: status, icon: Package, className: 'bg-gray-100 text-gray-700' };

  const Icon = config.icon;
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium', config.className)}>
      <Icon className="w-3 h-3" />
      {config.label}
    </span>
  );
});

export function StockOverviewTab({ branchId }: StockOverviewTabProps) {
  const { businessId, activeBranchId } = useAuth();
  const effectiveBranchId = branchId || activeBranchId || undefined;
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'stock' | 'sold' | 'revenue'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');

  const { data: stockSummary, isLoading, error } = useStockSummary(businessId || 0, {
    enabled: !!businessId,
    branchId: effectiveBranchId,
  });

  const filteredAndSortedItems = useMemo(() => {
    if (!stockSummary?.items) return [];

    let items = [...stockSummary.items];

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      items = items.filter(item =>
        item.name.toLowerCase().includes(query) ||
        item.sku?.toLowerCase().includes(query) ||
        item.category_name?.toLowerCase().includes(query)
      );
    }

    // Filter by status
    if (statusFilter !== 'all') {
      items = items.filter(item => item.stock_status === statusFilter);
    }

    // Sort
    items.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'name': comparison = a.name.localeCompare(b.name); break;
        case 'stock': comparison = a.current_stock - b.current_stock; break;
        case 'sold': comparison = a.total_sold - b.total_sold; break;
        case 'revenue': comparison = a.revenue - b.revenue; break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return items;
  }, [stockSummary?.items, searchQuery, statusFilter, sortBy, sortOrder]);

  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  if (!businessId) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="w-12 h-12 text-amber-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Business Required</h3>
        <p className="text-sm text-gray-500">Please select a business to view stock overview.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Error Loading Data</h3>
        <p className="text-sm text-gray-500">Failed to load stock summary. Please try again.</p>
      </div>
    );
  }

  const formatCurrency = (value: number) => `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Stock Overview</h2>
          <p className="text-sm text-gray-500 mt-1">View all items, stock levels, and sales data in one place</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard icon={Package} label="Total Items" value={stockSummary?.total_items || 0} color="blue" />
        <StatCard icon={CheckCircle2} label="In Stock" value={stockSummary?.in_stock_count || 0} color="green" />
        <StatCard icon={AlertTriangle} label="Low Stock" value={stockSummary?.low_stock_count || 0} color="amber" />
        <StatCard icon={XCircle} label="Out of Stock" value={stockSummary?.out_of_stock_count || 0} color="red" />
        <StatCard icon={DollarSign} label="Stock Value" value={formatCurrency(stockSummary?.total_value || 0)} color="purple" />
      </div>

      {/* Sales Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={TrendingUp} label="Sold Today" value={stockSummary?.total_sold_today || 0} subValue="units" color="green" />
        <StatCard icon={TrendingUp} label="Sold This Week" value={stockSummary?.total_sold_week || 0} subValue="units" color="blue" />
        <StatCard icon={TrendingUp} label="Sold This Month" value={stockSummary?.total_sold_month || 0} subValue="units" color="purple" />
        <StatCard icon={DollarSign} label="Total Revenue" value={formatCurrency(stockSummary?.total_revenue || 0)} color="green" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, SKU, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
        >
          <option value="all">All Status</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      {/* Items Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800/50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600 dark:text-gray-400">
                <button onClick={() => handleSort('name')} className="flex items-center gap-1 hover:text-gray-900 dark:hover:text-white">
                  Item {sortBy === 'name' && <ArrowUpDown className="w-3 h-3" />}
                </button>
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-600 dark:text-gray-400">Category</th>
              <th className="px-4 py-3 text-center font-medium text-gray-600 dark:text-gray-400">
                <button onClick={() => handleSort('stock')} className="flex items-center gap-1 hover:text-gray-900 dark:hover:text-white mx-auto">
                  Stock {sortBy === 'stock' && <ArrowUpDown className="w-3 h-3" />}
                </button>
              </th>
              <th className="px-4 py-3 text-center font-medium text-gray-600 dark:text-gray-400">Status</th>
              <th className="px-4 py-3 text-center font-medium text-gray-600 dark:text-gray-400">Today</th>
              <th className="px-4 py-3 text-center font-medium text-gray-600 dark:text-gray-400">Week</th>
              <th className="px-4 py-3 text-center font-medium text-gray-600 dark:text-gray-400">Month</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600 dark:text-gray-400">
                <button onClick={() => handleSort('sold')} className="flex items-center gap-1 hover:text-gray-900 dark:hover:text-white ml-auto">
                  Total Sold {sortBy === 'sold' && <ArrowUpDown className="w-3 h-3" />}
                </button>
              </th>
              <th className="px-4 py-3 text-right font-medium text-gray-600 dark:text-gray-400">
                <button onClick={() => handleSort('revenue')} className="flex items-center gap-1 hover:text-gray-900 dark:hover:text-white ml-auto">
                  Revenue {sortBy === 'revenue' && <ArrowUpDown className="w-3 h-3" />}
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredAndSortedItems.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                  {searchQuery || statusFilter !== 'all' ? 'No items match your filters' : 'No items found'}
                </td>
              </tr>
            ) : (
              filteredAndSortedItems.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{item.name}</p>
                      {item.sku && <p className="text-xs text-gray-500">SKU: {item.sku}</p>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{item.category_name || '-'}</td>
                  <td className="px-4 py-3 text-center font-medium text-gray-900 dark:text-white">{item.current_stock}</td>
                  <td className="px-4 py-3 text-center"><StockStatusBadge status={item.stock_status} /></td>
                  <td className="px-4 py-3 text-center text-gray-600 dark:text-gray-400">{item.today_sold}</td>
                  <td className="px-4 py-3 text-center text-gray-600 dark:text-gray-400">{item.week_sold}</td>
                  <td className="px-4 py-3 text-center text-gray-600 dark:text-gray-400">{item.month_sold}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900 dark:text-white">{item.total_sold}</td>
                  <td className="px-4 py-3 text-right font-medium text-green-600 dark:text-green-400">{formatCurrency(item.revenue)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

