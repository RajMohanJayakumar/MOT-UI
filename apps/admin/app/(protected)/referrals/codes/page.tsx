'use client';

/**
 * Referral Codes Management
 * Admin view for managing referral and promo codes
 */

import { useState } from 'react';
import { Card, Button, Input, Badge, useDebounce } from '@mot/ui';
import { Plus, Edit2, Trash2, Search, RefreshCw, Gift, Copy, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { subscriptionService, ReferralCode } from '@mot/api-client';
import { ReferralCodeFormModal } from '@/components/referrals/ReferralCodeFormModal';

export default function ReferralCodesPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [showInactive, setShowInactive] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingCode, setEditingCode] = useState<ReferralCode | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Debounce search term for backend search
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const { data: codesData, isLoading, refetch } = useQuery({
    queryKey: ['admin-referral-codes', typeFilter, showInactive, page, pageSize, debouncedSearchTerm],
    queryFn: () => subscriptionService.adminGetAllReferralCodes({
      code_type: typeFilter !== 'all' ? typeFilter : undefined,
      is_active: showInactive ? undefined : true,
      search: debouncedSearchTerm || undefined,
      page,
      page_size: pageSize,
    }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => subscriptionService.adminDeleteReferralCode(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-referral-codes'] });
    },
  });

  const codes = codesData?.data || [];
  const totalPages = codesData?.total_pages || 1;
  const total = codesData?.total || 0;

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'referral': return 'bg-blue-100 text-blue-800';
      case 'promo': return 'bg-purple-100 text-purple-800';
      case 'partner': return 'bg-green-100 text-green-800';
      case 'affiliate': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Referral Codes</h1>
            <p className="text-muted-foreground mt-1">
              Manage referral, promo, and partner codes
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button size="sm" onClick={() => setIsCreating(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Code
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-2 border border-border rounded-lg bg-background"
            >
              <option value="all">All Types</option>
              <option value="referral">Referral</option>
              <option value="promo">Promo</option>
              <option value="partner">Partner</option>
              <option value="affiliate">Affiliate</option>
            </select>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm">Show inactive</span>
            </label>
          </div>
        </Card>

        {/* Codes Table */}
        <Card className="overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : codes.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium">Code</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Type</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Discount</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Usage</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Valid Until</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {codes.map((code) => (
                    <tr key={code.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Gift className="w-4 h-4 text-muted-foreground" />
                          <span className="font-mono font-medium">{code.code}</span>
                          <button
                            onClick={() => copyToClipboard(code.code)}
                            className="p-1 hover:bg-muted rounded"
                          >
                            {copiedCode === code.code ? (
                              <Check className="w-4 h-4 text-green-500" />
                            ) : (
                              <Copy className="w-4 h-4 text-muted-foreground" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(code.code_type)}`}>
                          {code.code_type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {code.discount_type === 'percentage'
                          ? `${code.discount_value}%`
                          : `₹${code.discount_value}`}
                      </td>
                      <td className="px-4 py-3">
                        {code.usage_count} / {code.usage_limit || '∞'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {code.valid_until ? formatDate(code.valid_until) : 'No expiry'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={code.is_active ? 'success' : 'default'}>
                          {code.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => setEditingCode(code)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600"
                            onClick={() => {
                              if (confirm('Delete this code?')) {
                                deleteMutation.mutate(code.id);
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Gift className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No referral codes found</p>
              <Button className="mt-4" onClick={() => setIsCreating(true)}>
                <Plus className="w-4 h-4 mr-2" /> Create First Code
              </Button>
            </div>
          )}
        </Card>

        {/* Pagination */}
        {total > 0 && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <p className="text-sm text-muted-foreground">
                Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} codes
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Rows:</span>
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

        {/* Referral Code Form Modal */}
        {(isCreating || editingCode) && (
          <ReferralCodeFormModal
            code={editingCode}
            onClose={() => {
              setIsCreating(false);
              setEditingCode(null);
            }}
          />
        )}
      </div>
    </div>
  );
}

