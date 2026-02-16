'use client';

import { useState, memo } from 'react';
import { useAuth } from '@mot/auth';
import { Spinner } from '@mot/ui';
import {
  Plus,
  Pencil,
  Trash2,
  Printer,
  Wifi,
  WifiOff,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  useBranchPrinters,
  useCreateBranchPrinter,
  useUpdateBranchPrinter,
  useDeleteBranchPrinter,
} from '../../hooks/useBillingConfig';
import type {
  BranchPrinter,
  PrinterType,
  PrinterConnectionStatus,
} from '@mot/api-client';

// ============================================
// MAIN COMPONENT
// ============================================

interface BranchPrintersTabProps {
  branchId?: number;
}

export function BranchPrintersTab({ branchId }: BranchPrintersTabProps) {
  useAuth(); // Hook call for auth context

  if (!branchId) {
    return (
      <div className="text-center py-8 text-text-muted">
        <Printer className="w-12 h-12 mx-auto mb-4 text-gray-400" />
        <h3 className="text-lg font-medium text-gray-900 mb-1">Branch Required</h3>
        <p className="text-sm text-gray-500">
          Printers are managed at the branch level. Please select a branch to manage printers.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Branch Printers</h2>
          <p className="text-sm text-text-muted">
            Manage printers for this branch. Assign logical keys to map to billing config templates.
          </p>
        </div>
      </div>

      {/* Content */}
      <PrintersList branchId={branchId} />
    </div>
  );
}

// ============================================
// PRINTERS LIST
// ============================================

const PrintersList = memo(function PrintersList({ branchId }: { branchId: number }) {
  const { data: printers, isLoading } = useBranchPrinters(branchId);
  const deleteMutation = useDeleteBranchPrinter();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPrinter, setEditingPrinter] = useState<BranchPrinter | null>(null);

  const handleDelete = async (printerId: number) => {
    if (!confirm('Are you sure you want to delete this printer?')) return;
    try {
      await deleteMutation.mutateAsync({ printerId, branchId });
    } catch (error) {
      console.error('Failed to delete printer:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Add Button */}
      <div className="flex items-center justify-end">
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Add Printer
        </button>
      </div>

      {/* Printers Grid */}
      {(!printers || printers.length === 0) ? (
        <EmptyPrinterState onAdd={() => setShowCreateModal(true)} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {printers.map((printer) => (
            <PrinterCard
              key={printer.id}
              printer={printer}
              onEdit={() => setEditingPrinter(printer)}
              onDelete={() => handleDelete(printer.id)}
            />
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {(showCreateModal || editingPrinter) && (
        <PrinterModal
          branchId={branchId}
          printer={editingPrinter}
          onClose={() => {
            setShowCreateModal(false);
            setEditingPrinter(null);
          }}
        />
      )}
    </div>
  );
});

// ============================================
// PRINTER CARD
// ============================================

interface PrinterCardProps {
  printer: BranchPrinter;
  onEdit: () => void;
  onDelete: () => void;
}

const PrinterCard = memo(function PrinterCard({ printer, onEdit, onDelete }: PrinterCardProps) {
  const isOnline = printer.connection_status === 'ONLINE';

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4" data-testid={`printer-${printer.id}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isOnline ? 'bg-green-100' : 'bg-gray-100'}`}>
            <Printer className={`w-5 h-5 ${isOnline ? 'text-green-600' : 'text-gray-400'}`} />
          </div>
          <div>
            <h4 className="font-medium text-gray-900" data-testid="printer-name">{printer.name}</h4>
            <p className="text-xs text-gray-500">{printer.printer_type}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {isOnline ? (
            <Wifi className="w-4 h-4 text-green-500" />
          ) : (
            <WifiOff className="w-4 h-4 text-gray-400" />
          )}
        </div>
      </div>

      {/* Details */}
      <div className="space-y-2 text-sm mb-4">
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Logical Key:</span>
          <span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">{printer.logical_key}</span>
        </div>
        {printer.device_identifier && (
          <div className="flex items-center justify-between">
            <span className="text-gray-500">Device ID:</span>
            <span className="text-gray-700 truncate max-w-[150px]">{printer.device_identifier}</span>
          </div>
        )}
        {printer.ip_address && (
          <div className="flex items-center justify-between">
            <span className="text-gray-500">IP:</span>
            <span className="text-gray-700">{printer.ip_address}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 pt-3 border-t">
        <button
          onClick={onEdit}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          data-testid="printer-edit"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          onClick={onDelete}
          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          data-testid="printer-delete"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});

// ============================================
// PRINTER MODAL
// ============================================

interface PrinterModalProps {
  branchId: number;
  printer: BranchPrinter | null;
  onClose: () => void;
}

const PrinterModal = memo(function PrinterModal({ branchId, printer, onClose }: PrinterModalProps) {
  const createMutation = useCreateBranchPrinter();
  const updateMutation = useUpdateBranchPrinter();

  const [name, setName] = useState(printer?.name || '');
  const [logicalKey, setLogicalKey] = useState(printer?.logical_key || '');
  const [printerType, setPrinterType] = useState<PrinterType>(printer?.printer_type || 'THERMAL');
  const [deviceIdentifier, setDeviceIdentifier] = useState(printer?.device_identifier || '');
  const [ipAddress, setIpAddress] = useState(printer?.ip_address || '');
  const [port, setPort] = useState(printer?.port || 9100);
  const [connectionStatus, setConnectionStatus] = useState<PrinterConnectionStatus>(printer?.connection_status || 'OFFLINE');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    if (!logicalKey.trim()) {
      setError('Logical key is required');
      return;
    }

    setIsSubmitting(true);
    try {
      if (printer) {
        await updateMutation.mutateAsync({
          printerId: printer.id,
          branchId,
          data: {
            name: name.trim(),
            logical_key: logicalKey.trim(),
            printer_type: printerType,
            device_identifier: deviceIdentifier.trim() || undefined,
            ip_address: ipAddress.trim() || undefined,
            port: port || undefined,
            connection_status: connectionStatus,
          },
        });
      } else {
        await createMutation.mutateAsync({
          branch_id: branchId,
          name: name.trim(),
          logical_key: logicalKey.trim(),
          printer_type: printerType,
          device_identifier: deviceIdentifier.trim() || undefined,
          ip_address: ipAddress.trim() || undefined,
          port: port || undefined,
          connection_status: connectionStatus,
        });
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">
            {printer ? 'Edit Printer' : 'Add Printer'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., Kitchen Printer"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Logical Key *</label>
            <input
              type="text"
              value={logicalKey}
              onChange={(e) => setLogicalKey(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 font-mono"
              placeholder="e.g., KITCHEN_MAIN"
            />
            <p className="text-xs text-gray-500 mt-1">
              Used in billing config to reference this printer
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Printer Type</label>
            <select
              value={printerType}
              onChange={(e) => setPrinterType(e.target.value as PrinterType)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="THERMAL">Thermal</option>
              <option value="INKJET">Inkjet</option>
              <option value="LASER">Laser</option>
              <option value="DOT_MATRIX">Dot Matrix</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Device Identifier</label>
            <input
              type="text"
              value={deviceIdentifier}
              onChange={(e) => setDeviceIdentifier(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="Optional device ID"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">IP Address</label>
              <input
                type="text"
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="192.168.1.100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Port</label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(parseInt(e.target.value) || 9100)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={connectionStatus}
              onChange={(e) => setConnectionStatus(e.target.value as PrinterConnectionStatus)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="ONLINE">Online</option>
              <option value="OFFLINE">Offline</option>
              <option value="ERROR">Error</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : printer ? 'Update' : 'Add Printer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

// ============================================
// EMPTY STATE
// ============================================

const EmptyPrinterState = memo(function EmptyPrinterState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
      <Printer className="w-12 h-12 mx-auto text-gray-400 mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-1">No printers configured</h3>
      <p className="text-sm text-gray-500 mb-4">
        Add printers to enable receipt printing for this branch
      </p>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
      >
        <Plus className="w-4 h-4" />
        Add Printer
      </button>
    </div>
  );
});
