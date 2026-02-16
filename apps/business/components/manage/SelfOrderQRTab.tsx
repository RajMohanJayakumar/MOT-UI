'use client';

import { useState } from 'react';
import { useAuth } from '@mot/auth';
import { cn } from '@mot/ui';
import { QrCode, Plus, Copy, Clock, Table2, Loader2, Check, X, Printer } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { selfOrderTokenService, type SelfOrderToken } from '@mot/api-client';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';

// Only static token types for manage page (handover_ticket moved to Operations)
type StaticTokenType = 'branch_self_order' | 'table_order';

interface SelfOrderQRTabProps {
  branchId?: number;
}

/**
 * SelfOrderQRTab Component
 *
 * Manages static self-order QR codes:
 * - Static branch QR codes for "Scan to Order" displays
 * - Table-specific QR codes for dine-in ordering
 *
 * Note: Handover tickets are generated from Operations > Customer Activity
 */
export function SelfOrderQRTab({ branchId }: SelfOrderQRTabProps) {
  const { businessId } = useAuth();
  const queryClient = useQueryClient();
  const isBranchContext = !!branchId;

  // State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedToken, setSelectedToken] = useState<SelfOrderToken | null>(null);
  const [createType, setCreateType] = useState<StaticTokenType>('branch_self_order');
  const [tableNumber, setTableNumber] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Fetch tokens
  const { data: tokensData, isLoading } = useQuery({
    queryKey: ['self-order-tokens', businessId, branchId],
    queryFn: async () => {
      if (!businessId) return { data: [], total: 0 };
      return selfOrderTokenService.list({
        business_id: businessId,
        page: 1,
        page_size: 100,
      });
    },
    enabled: !!businessId,
  });

  // Handle various response formats:
  // 1. Direct array: SelfOrderToken[]
  // 2. Paginated response: { data: SelfOrderToken[], total, ... }
  // 3. Nested data: { data: { data: SelfOrderToken[], ... } }
  const extractTokens = (data: unknown): SelfOrderToken[] => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as SelfOrderToken[];
    if (obj.data && typeof obj.data === 'object' && Array.isArray((obj.data as Record<string, unknown>).data)) {
      return (obj.data as Record<string, unknown>).data as SelfOrderToken[];
    }
    return [];
  };
  const tokens = extractTokens(tokensData);

  // Filter tokens by branch if in branch context
  const filteredTokens = isBranchContext
    ? tokens.filter((t) => t.branch_id === branchId)
    : tokens;

  // Create token mutation (only static tokens - branch_self_order and table_order)
  const createMutation = useMutation({
    mutationFn: async () => {
      if (!businessId) throw new Error('No business selected');

      if (createType === 'branch_self_order') {
        return selfOrderTokenService.generateBranchToken({
          business_id: businessId,
          branch_id: branchId,
        });
      } else {
        // table_order
        if (!tableNumber.trim()) throw new Error('Table number is required');
        return selfOrderTokenService.generateTableToken({
          business_id: businessId,
          branch_id: branchId,
          table_number: tableNumber.trim(),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['self-order-tokens'] });
      setShowCreateModal(false);
      setTableNumber('');
    },
  });

  // Cancel token mutation
  const cancelMutation = useMutation({
    mutationFn: async (id: number) => {
      await selfOrderTokenService.cancel(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['self-order-tokens'] });
      setShowDeleteModal(false);
      setSelectedToken(null);
    },
  });

  // Copy code to clipboard
  const handleCopyCode = async (token: SelfOrderToken) => {
    await navigator.clipboard.writeText(token.code);
    setCopiedId(token.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Get token type label
  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'branch_self_order':
        return 'Branch QR';
      case 'table_order':
        return 'Table QR';
      case 'handover_ticket':
        return 'Handover Ticket'; // Legacy support for existing tokens
      default:
        return type;
    }
  };

  // Get token type icon
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'branch_self_order':
        return QrCode;
      case 'table_order':
        return Table2;
      default:
        return QrCode;
    }
  };

  // Print QR code
  const handlePrint = (token: SelfOrderToken) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(token.qr_data)}`;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Code - ${getTypeLabel(token.token_type)}</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 40px; }
            .qr-container { margin: 20px auto; }
            .code { font-size: 32px; font-weight: bold; letter-spacing: 4px; margin: 20px 0; }
            .type { font-size: 18px; color: #666; margin-bottom: 10px; }
            .details { font-size: 14px; color: #888; margin-top: 20px; }
            @media print {
              body { padding: 20px; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="type">${getTypeLabel(token.token_type)}</div>
          <div class="qr-container">
            <img src="${qrUrl}" alt="QR Code" width="200" height="200" />
          </div>
          <div class="code">${token.code}</div>
          ${token.table_number ? `<div class="details">Table: ${token.table_number}</div>` : ''}
          ${token.branch_name ? `<div class="details">${token.branch_name}</div>` : ''}
          <div class="details">Scan to order</div>
          <button class="no-print" onclick="window.print()" style="margin-top: 20px; padding: 10px 20px; cursor: pointer;">Print</button>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-700';
      case 'used':
        return 'bg-gray-100 text-gray-700';
      case 'expired':
        return 'bg-amber-100 text-amber-700';
      case 'cancelled':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Self-Order QR Codes</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Generate QR codes for customer self-ordering
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>Generate QR</span>
        </button>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredTokens.length === 0 && (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
          <QrCode className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No QR codes yet</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Generate QR codes for customers to scan and order
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Generate QR Code
          </button>
        </div>
      )}

      {/* Tokens Grid */}
      {!isLoading && filteredTokens.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTokens.map((token) => {
            const TypeIcon = getTypeIcon(token.token_type);
            return (
              <div
                key={token.id}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 shadow-sm"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <TypeIcon className="w-5 h-5 text-primary-600" />
                    <span className="font-medium text-gray-900 dark:text-white">
                      {getTypeLabel(token.token_type)}
                    </span>
                  </div>
                  <span className={cn('px-2 py-0.5 text-xs font-medium rounded-full', getStatusColor(token.status))}>
                    {token.status}
                  </span>
                </div>

                {/* Code Display */}
                <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-3 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xl font-bold tracking-widest text-gray-900 dark:text-white">
                      {token.code}
                    </span>
                    <button
                      onClick={() => handleCopyCode(token)}
                      className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
                      title="Copy code"
                    >
                      {copiedId === token.id ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Token Details */}
                <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                  {token.table_number && (
                    <p>Table: {token.table_number}</p>
                  )}
                  {token.branch_name && (
                    <p>Branch: {token.branch_name}</p>
                  )}
                  {token.expires_at && (
                    <p className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Expires: {new Date(token.expires_at).toLocaleString()}
                    </p>
                  )}
                  {token.is_single_use && (
                    <p>Uses: {token.use_count} / 1</p>
                  )}
                  {token.has_pin && (
                    <p className="text-amber-600">PIN required</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                  <button
                    onClick={() => handlePrint(token)}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    Print
                  </button>
                  {token.status === 'active' && (
                    <button
                      onClick={() => {
                        setSelectedToken(token);
                        setShowDeleteModal(true);
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Generate QR Code</h3>

            {/* Type Selection */}
            <div className="space-y-3 mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Type</label>
              <div className="grid grid-cols-1 gap-2">
                {(['branch_self_order', 'table_order'] as StaticTokenType[]).map((type) => {
                  const TypeIcon = getTypeIcon(type);
                  return (
                    <button
                      key={type}
                      onClick={() => setCreateType(type)}
                      className={cn(
                        'flex items-center gap-3 p-3 rounded-lg border transition-colors text-left',
                        createType === type
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                          : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                      )}
                    >
                      <TypeIcon className={cn('w-5 h-5', createType === type ? 'text-primary-600' : 'text-gray-400')} />
                      <div>
                        <p className={cn('font-medium', createType === type ? 'text-primary-700 dark:text-primary-300' : 'text-gray-900 dark:text-white')}>
                          {getTypeLabel(type)}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {type === 'branch_self_order' && 'Static QR for "Scan to Order" displays'}
                          {type === 'table_order' && 'QR code for a specific table'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Table Number (for table_order) */}
            {createType === 'table_order' && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Table Number</label>
                <input
                  type="text"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="e.g., 1, A1, Patio-3"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => createMutation.mutate()}
                disabled={createMutation.isPending || (createType === 'table_order' && !tableNumber.trim())}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {createMutation.isPending ? 'Generating...' : 'Generate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete/Cancel Modal */}
      {showDeleteModal && selectedToken && (
        <DeleteConfirmationModal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false);
            setSelectedToken(null);
          }}
          onConfirm={async () => { await cancelMutation.mutateAsync(selectedToken.id); }}
          title="Cancel QR Code"
          message={`Are you sure you want to cancel this ${getTypeLabel(selectedToken.token_type)}? It will no longer be usable.`}
          itemName={selectedToken.code}
        />
      )}
    </div>
  );
}

