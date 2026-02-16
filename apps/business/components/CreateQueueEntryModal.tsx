'use client';

import { useState } from 'react';
import { X, User, Phone, Mail, Users, Clock, Loader2 } from 'lucide-react';
import { Button } from '@mot/ui';
import { useCreateQueueEntry, type CreateQueueEntryRequest } from '../hooks/useBusinessQueue';

interface CreateQueueEntryModalProps {
  businessId: number;
  branchId?: number;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CreateQueueEntryModal({ businessId, branchId, onClose, onSuccess }: CreateQueueEntryModalProps) {
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    party_size: 1,
    notes: '',
    queue_type: 'general',
  });

  const createQueueEntry = useCreateQueueEntry();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const data: CreateQueueEntryRequest = {
      branch_id: branchId,
      queue_type: formData.queue_type,
      party_size: formData.party_size,
      notes: formData.notes || undefined,
      // Optional customer info
      customer_name: formData.customer_name || undefined,
      customer_phone: formData.customer_phone || undefined,
      customer_email: formData.customer_email || undefined,
    };

    try {
      await createQueueEntry.mutateAsync({ businessId, data });
      onSuccess?.();
      onClose();
    } catch (err: any) {
      console.error('Failed to create queue entry:', err);
      alert(`Failed to add to queue: ${err.message || 'Unknown error'}`);
    }
  };

  // No required fields - party size has a default
  const isValid = true;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-background rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold">Add to Queue</h2>
            <p className="text-sm text-text-muted">Add a walk-in customer to the queue</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {/* Party Size */}
          <div>
            <label className="block text-sm font-medium text-text mb-1">Party Size</label>
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                type="number"
                min="1"
                max="50"
                value={formData.party_size}
                onChange={(e) => setFormData({ ...formData, party_size: parseInt(e.target.value) || 1 })}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                data-testid="party-size-input"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-text mb-1">Notes (optional)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Special requests or notes..."
              rows={2}
              className="w-full px-4 py-3 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              data-testid="queue-notes-input"
            />
          </div>

          {/* Optional Customer Info */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-text">Customer Info (optional)</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                type="text"
                value={formData.customer_name}
                onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                placeholder="Customer name"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                data-testid="queue-customer-name"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="tel"
                  value={formData.customer_phone}
                  onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                  placeholder="Phone"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  data-testid="queue-customer-phone"
                />
              </div>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="email"
                  value={formData.customer_email}
                  onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
                  placeholder="Email"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  data-testid="queue-customer-email"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!isValid || createQueueEntry.isPending}
              className="flex-1"
              data-testid="add-to-queue-submit"
            >
              {createQueueEntry.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4 mr-2" />
                  Add to Queue
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

