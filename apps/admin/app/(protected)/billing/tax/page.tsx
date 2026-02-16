'use client';

/**
 * Tax Configuration
 * Admin view for managing state-wise GST rates
 */

import { useState } from 'react';
import { Card, Button, Input, Badge, useDebounce } from '@mot/ui';
import { Search, RefreshCw, Save, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { subscriptionService } from '@mot/api-client';

interface StateTaxConfig {
  id: number;
  state_code: string;
  state_name: string;
  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;
  is_active: boolean;
}

export default function TaxConfigPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingState, setEditingState] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<StateTaxConfig>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Debounce search term for backend search
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const { data: taxConfigsData, isLoading, refetch } = useQuery({
    queryKey: ['admin-tax-configs', page, pageSize, debouncedSearchTerm],
    queryFn: () => subscriptionService.adminGetStateTaxConfigs({
      page,
      page_size: pageSize,
      search: debouncedSearchTerm || undefined,
    }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ stateCode, data }: { stateCode: string; data: any }) =>
      subscriptionService.adminUpdateStateTaxConfig(stateCode, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tax-configs'] });
      setEditingState(null);
    },
  });

  const configs: StateTaxConfig[] = taxConfigsData?.data || [];
  const totalPages = taxConfigsData?.total_pages || 1;
  const total = taxConfigsData?.total || 0;

  const startEditing = (config: StateTaxConfig) => {
    setEditingState(config.state_code);
    setEditForm({
      cgst_rate: config.cgst_rate,
      sgst_rate: config.sgst_rate,
      igst_rate: config.igst_rate,
      is_active: config.is_active,
    });
  };

  const saveEdit = () => {
    if (!editingState) return;
    updateMutation.mutate({
      stateCode: editingState,
      data: editForm,
    });
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Tax Configuration</h1>
            <p className="text-muted-foreground mt-1">
              Manage state-wise GST rates for India
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Info Card */}
        <Card className="p-4 bg-blue-50 border-blue-200">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-medium text-blue-800">GST Tax Structure</p>
              <p className="text-sm text-blue-600">
                CGST + SGST applies for intra-state transactions. IGST applies for inter-state transactions.
              </p>
            </div>
          </div>
        </Card>

        {/* Search */}
        <Card className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by state name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </Card>

        {/* Tax Configs Table */}
        <Card className="overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium">State</th>
                    <th className="px-4 py-3 text-center text-sm font-medium">CGST %</th>
                    <th className="px-4 py-3 text-center text-sm font-medium">SGST %</th>
                    <th className="px-4 py-3 text-center text-sm font-medium">IGST %</th>
                    <th className="px-4 py-3 text-center text-sm font-medium">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {configs.map((config: StateTaxConfig) => (
                    <tr key={config.state_code} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div>
                          <span className="font-medium">{config.state_name}</span>
                          <span className="text-sm text-muted-foreground ml-2">({config.state_code})</span>
                        </div>
                      </td>
                      {editingState === config.state_code ? (
                        <>
                          <td className="px-4 py-3 text-center">
                            <Input
                              type="number"
                              step="0.01"
                              value={editForm.cgst_rate}
                              onChange={(e) => setEditForm({ ...editForm, cgst_rate: Number(e.target.value) })}
                              className="w-20 text-center mx-auto"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Input
                              type="number"
                              step="0.01"
                              value={editForm.sgst_rate}
                              onChange={(e) => setEditForm({ ...editForm, sgst_rate: Number(e.target.value) })}
                              className="w-20 text-center mx-auto"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Input
                              type="number"
                              step="0.01"
                              value={editForm.igst_rate}
                              onChange={(e) => setEditForm({ ...editForm, igst_rate: Number(e.target.value) })}
                              className="w-20 text-center mx-auto"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={editForm.is_active}
                              onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                              className="w-4 h-4"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              <Button size="sm" onClick={saveEdit} disabled={updateMutation.isPending}>
                                <Save className="w-4 h-4" />
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => setEditingState(null)}>
                                Cancel
                              </Button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-3 text-center">{config.cgst_rate}%</td>
                          <td className="px-4 py-3 text-center">{config.sgst_rate}%</td>
                          <td className="px-4 py-3 text-center">{config.igst_rate}%</td>
                          <td className="px-4 py-3 text-center">
                            <Badge variant={config.is_active ? 'success' : 'default'}>
                              {config.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Button variant="outline" size="sm" onClick={() => startEditing(config)}>
                              Edit
                            </Button>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Pagination */}
        {total > 0 && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <p className="text-sm text-muted-foreground">
                Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} states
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

