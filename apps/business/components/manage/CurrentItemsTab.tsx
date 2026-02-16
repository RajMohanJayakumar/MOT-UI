'use client';

/**
 * CurrentItemsTab Component
 * Unified table view for all current items (services and orders) with full details
 * Feature 26: Items Table View
 */

import { useState, useMemo } from 'react';
import { useAuth } from '@mot/auth';
import { useServices } from '../../hooks/useServices';
import { useOrderItems } from '../../hooks/useOrderItems';
import {
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Calendar,
  ShoppingCart,
  Package,
  Clock,
  Tag,
  Edit,
  Copy,
  Power,
  PowerOff,
  Eye,
  ArrowUpDown,
  List,
  Grid3x3,
} from 'lucide-react';
import { cn, Button, Spinner } from '@mot/ui';

interface CurrentItemsTabProps {
  branchId?: number;
}

type ItemType = 'all' | 'services' | 'orders';
type SortField = 'name' | 'type' | 'category' | 'price' | 'status' | 'updated_at';
type SortDirection = 'asc' | 'desc';

interface UnifiedItem {
  id: number;
  name: string;
  type: 'service' | 'order';
  category?: string;
  categoryId?: number;
  price: number;
  duration?: number;
  description?: string;
  isActive: boolean;
  autoConfirm?: boolean;
  createdAt: string;
  updatedAt: string;
  originalData: any;
}

export function CurrentItemsTab({ branchId }: CurrentItemsTabProps) {
  const { businessId } = useAuth();
  
  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [itemType, setItemType] = useState<ItemType>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [expandedItem, setExpandedItem] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Fetch data
  const { data: servicesData, isLoading: servicesLoading } = useServices(businessId ?? 0, { enabled: !!businessId, branchId });
  const { data: orderItemsData, isLoading: orderItemsLoading } = useOrderItems(businessId ?? 0, { enabled: !!businessId, branchId });

  const isLoading = servicesLoading || orderItemsLoading;

  // Transform and unify data
  const unifiedItems = useMemo(() => {
    const items: UnifiedItem[] = [];

    // Add services
    const services = servicesData || [];
    if (Array.isArray(services)) {
      services.forEach((service: any) => {
        items.push({
          id: service.id,
          name: service.name,
          type: 'service',
          category: service.category_name || service.category?.name,
          categoryId: service.category_id,
          price: service.price || 0,
          duration: service.duration,
          description: service.description,
          isActive: service.is_active !== false,
          autoConfirm: service.auto_confirm,
          createdAt: service.created_at,
          updatedAt: service.updated_at,
          originalData: service,
        });
      });
    }

    // Add order items
    const orderItems = orderItemsData || [];
    if (Array.isArray(orderItems)) {
      orderItems.forEach((item: any) => {
        items.push({
          id: item.id + 100000, // Offset to avoid ID collision
          name: item.name,
          type: 'order',
          category: item.category_name || item.category?.name,
          categoryId: item.category_id,
          price: item.price || 0,
          description: item.description,
          isActive: item.is_active !== false,
          createdAt: item.created_at,
          updatedAt: item.updated_at,
          originalData: item,
        });
      });
    }

    return items;
  }, [servicesData, orderItemsData]);

  // Filter and sort items
  const filteredItems = useMemo(() => {
    let result = [...unifiedItems];

    // Filter by type
    if (itemType !== 'all') {
      result = result.filter(item => 
        itemType === 'services' ? item.type === 'service' : item.type === 'order'
      );
    }

    // Filter by status
    if (statusFilter !== 'all') {
      result = result.filter(item => 
        statusFilter === 'active' ? item.isActive : !item.isActive
      );
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(item =>
        item.name.toLowerCase().includes(query) ||
        item.category?.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query)
      );
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'type':
          comparison = a.type.localeCompare(b.type);
          break;
        case 'category':
          comparison = (a.category || '').localeCompare(b.category || '');
          break;
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'status':
          comparison = (a.isActive ? 1 : 0) - (b.isActive ? 1 : 0);
          break;
        case 'updated_at':
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [unifiedItems, itemType, statusFilter, searchQuery, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const stats = useMemo(() => ({
    total: unifiedItems.length,
    services: unifiedItems.filter(i => i.type === 'service').length,
    orders: unifiedItems.filter(i => i.type === 'order').length,
    active: unifiedItems.filter(i => i.isActive).length,
    inactive: unifiedItems.filter(i => !i.isActive).length,
  }), [unifiedItems]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center gap-2 text-text-muted mb-1">
            <Package className="h-4 w-4" />
            <span className="text-xs font-medium">Total Items</span>
          </div>
          <p className="text-2xl font-bold">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
          <div className="flex items-center gap-2 text-blue-700 mb-1">
            <Calendar className="h-4 w-4" />
            <span className="text-xs font-medium">Services</span>
          </div>
          <p className="text-2xl font-bold text-blue-800">{stats.services}</p>
        </div>
        <div className="rounded-xl border border-purple-200 bg-purple-50 p-4">
          <div className="flex items-center gap-2 text-purple-700 mb-1">
            <ShoppingCart className="h-4 w-4" />
            <span className="text-xs font-medium">Order Items</span>
          </div>
          <p className="text-2xl font-bold text-purple-800">{stats.orders}</p>
        </div>
        <div className="rounded-xl border border-green-200 bg-green-50 p-4">
          <div className="flex items-center gap-2 text-green-700 mb-1">
            <Power className="h-4 w-4" />
            <span className="text-xs font-medium">Active</span>
          </div>
          <p className="text-2xl font-bold text-green-800">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
          <div className="flex items-center gap-2 text-gray-600 mb-1">
            <PowerOff className="h-4 w-4" />
            <span className="text-xs font-medium">Inactive</span>
          </div>
          <p className="text-2xl font-bold text-gray-700">{stats.inactive}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              type="text"
              placeholder="Search items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="gap-2"
            >
              <Filter className="h-4 w-4" />
              Filters
              {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
            <div className="flex rounded-lg border border-border overflow-hidden">
              <button
                onClick={() => setViewMode('table')}
                className={cn(
                  'p-2 transition-colors',
                  viewMode === 'table' ? 'bg-primary text-white' : 'bg-surface hover:bg-muted'
                )}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 transition-colors',
                  viewMode === 'grid' ? 'bg-primary text-white' : 'bg-surface hover:bg-muted'
                )}
              >
                <Grid3x3 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {showFilters && (
          <div className="p-4 rounded-xl border border-border bg-surface/50 space-y-4">
            <div>
              <label className="text-xs font-medium text-text-muted mb-2 block">Item Type</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'all', label: 'All' },
                  { value: 'services', label: 'Services' },
                  { value: 'orders', label: 'Order Items' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setItemType(opt.value as ItemType)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                      itemType === opt.value
                        ? 'bg-primary text-white'
                        : 'bg-muted hover:bg-muted/80 text-text'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-text-muted mb-2 block">Status</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'all', label: 'All' },
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setStatusFilter(opt.value as 'all' | 'active' | 'inactive')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                      statusFilter === opt.value
                        ? 'bg-primary text-white'
                        : 'bg-muted hover:bg-muted/80 text-text'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {filteredItems.length === 0 && (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center">
          <Package className="h-16 w-16 mx-auto text-text-muted/50 mb-4" />
          <h2 className="text-xl font-semibold mb-2">No items found</h2>
          <p className="text-text-muted">
            {searchQuery || itemType !== 'all' || statusFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Create your first service or order item to get started'}
          </p>
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && filteredItems.length > 0 && (
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort('name')}
                      className="flex items-center gap-1 text-xs font-semibold text-text-muted uppercase tracking-wider hover:text-text"
                    >
                      Name
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort('type')}
                      className="flex items-center gap-1 text-xs font-semibold text-text-muted uppercase tracking-wider hover:text-text"
                    >
                      Type
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort('category')}
                      className="flex items-center gap-1 text-xs font-semibold text-text-muted uppercase tracking-wider hover:text-text"
                    >
                      Category
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort('price')}
                      className="flex items-center gap-1 text-xs font-semibold text-text-muted uppercase tracking-wider hover:text-text"
                    >
                      Price
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase tracking-wider">
                    Duration
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button
                      onClick={() => handleSort('status')}
                      className="flex items-center gap-1 text-xs font-semibold text-text-muted uppercase tracking-wider hover:text-text"
                    >
                      Status
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredItems.map((item) => (
                  <tr
                    key={`${item.type}-${item.id}`}
                    className="hover:bg-muted/30 transition-colors cursor-pointer"
                    onClick={() => setExpandedItem(expandedItem === item.id ? null : item.id)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ChevronRight
                          className={cn(
                            'h-4 w-4 text-text-muted transition-transform',
                            expandedItem === item.id && 'rotate-90'
                          )}
                        />
                        <div>
                          <p className="font-medium">{item.name}</p>
                          {item.description && (
                            <p className="text-xs text-text-muted line-clamp-1">{item.description}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium',
                          item.type === 'service'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-purple-100 text-purple-700'
                        )}
                      >
                        {item.type === 'service' ? (
                          <Calendar className="h-3 w-3" />
                        ) : (
                          <ShoppingCart className="h-3 w-3" />
                        )}
                        {item.type === 'service' ? 'Service' : 'Order Item'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {item.category ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-muted">
                          <Tag className="h-3 w-3" />
                          {item.category}
                        </span>
                      ) : (
                        <span className="text-text-muted text-sm">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium">${item.price.toFixed(2)}</span>
                    </td>
                    <td className="px-4 py-3">
                      {item.duration ? (
                        <span className="inline-flex items-center gap-1 text-sm">
                          <Clock className="h-3 w-3 text-text-muted" />
                          {item.duration} min
                        </span>
                      ) : (
                        <span className="text-text-muted text-sm">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium',
                          item.isActive
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-600'
                        )}
                      >
                        {item.isActive ? (
                          <>
                            <Power className="h-3 w-3" />
                            Active
                          </>
                        ) : (
                          <>
                            <PowerOff className="h-3 w-3" />
                            Inactive
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button className="p-1.5 rounded-lg hover:bg-muted transition-colors" title="View">
                          <Eye className="h-4 w-4 text-text-muted" />
                        </button>
                        <button className="p-1.5 rounded-lg hover:bg-muted transition-colors" title="Edit">
                          <Edit className="h-4 w-4 text-text-muted" />
                        </button>
                        <button className="p-1.5 rounded-lg hover:bg-muted transition-colors" title="Duplicate">
                          <Copy className="h-4 w-4 text-text-muted" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Grid View */}
      {viewMode === 'grid' && filteredItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map((item) => (
            <div
              key={`${item.type}-${item.id}`}
              className="rounded-xl border border-border bg-surface p-4 hover:shadow-md transition-all cursor-pointer"
              onClick={() => setExpandedItem(expandedItem === item.id ? null : item.id)}
            >
              <div className="flex items-start justify-between mb-3">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium',
                    item.type === 'service'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-purple-100 text-purple-700'
                  )}
                >
                  {item.type === 'service' ? (
                    <Calendar className="h-3 w-3" />
                  ) : (
                    <ShoppingCart className="h-3 w-3" />
                  )}
                  {item.type === 'service' ? 'Service' : 'Order'}
                </span>
                <span
                  className={cn(
                    'w-2 h-2 rounded-full',
                    item.isActive ? 'bg-green-500' : 'bg-gray-400'
                  )}
                />
              </div>
              <h3 className="font-semibold mb-1 line-clamp-1">{item.name}</h3>
              {item.description && (
                <p className="text-sm text-text-muted mb-3 line-clamp-2">{item.description}</p>
              )}
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-primary">${item.price.toFixed(2)}</span>
                {item.duration && (
                  <span className="flex items-center gap-1 text-text-muted">
                    <Clock className="h-3 w-3" />
                    {item.duration} min
                  </span>
                )}
              </div>
              {item.category && (
                <div className="mt-2 pt-2 border-t border-border">
                  <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                    <Tag className="h-3 w-3" />
                    {item.category}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default CurrentItemsTab;
