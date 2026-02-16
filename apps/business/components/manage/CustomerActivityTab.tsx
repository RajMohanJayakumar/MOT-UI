'use client';

import { useState } from 'react';
import { useAuth } from '@mot/auth';
import { useCustomerActivities, useCompleteActivity, useCancelActivity } from '../../hooks/useProcessStages';
import type { CustomerActivity, ActivityType, ActivityStatus, SelfOrderToken } from '@mot/api-client';
import { selfOrderTokenService } from '@mot/api-client';
import {
  Users,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Search,
  QrCode,
  Phone,
  Mail,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Package,
  Calendar,
  ListOrdered,
  Ticket,
  Printer,
  X,
  Loader2,
} from 'lucide-react';
import { cn } from '@mot/ui';
import { toast } from 'sonner';
import { useMutation } from '@tanstack/react-query';

const ACTIVITY_TYPE_OPTIONS: { value: ActivityType | ''; label: string; icon: React.ElementType }[] = [
  { value: '', label: 'All Types', icon: ListOrdered },
  { value: 'queue', label: 'Queue', icon: Users },
  { value: 'order', label: 'Order', icon: Package },
  { value: 'service', label: 'Service', icon: Calendar },
  { value: 'booking', label: 'Booking', icon: Calendar },
  { value: 'waitlist', label: 'Waitlist', icon: Clock },
];

const STATUS_OPTIONS: { value: ActivityStatus | ''; label: string; color: string }[] = [
  { value: '', label: 'All Statuses', color: 'gray' },
  { value: 'active', label: 'Active', color: 'green' },
  { value: 'completed', label: 'Completed', color: 'blue' },
  { value: 'cancelled', label: 'Cancelled', color: 'red' },
  { value: 'expired', label: 'Expired', color: 'orange' },
];

interface CustomerActivityTabProps {
  branchId?: number;
}

export function CustomerActivityTab({ branchId }: CustomerActivityTabProps) {
  const { businessId } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [activityType, setActivityType] = useState<ActivityType | ''>('');
  const [status, setStatus] = useState<ActivityStatus | ''>('active');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Handover ticket state
  const [showHandoverModal, setShowHandoverModal] = useState(false);
  const [handoverCustomerName, setHandoverCustomerName] = useState('');
  const [handoverCustomerPhone, setHandoverCustomerPhone] = useState('');
  const [handoverCustomerEmail, setHandoverCustomerEmail] = useState('');
  const [handoverRequirePin, setHandoverRequirePin] = useState(true);
  const [handoverExpiryMinutes, setHandoverExpiryMinutes] = useState(30);
  const [generatedTicket, setGeneratedTicket] = useState<SelfOrderToken | null>(null);

  const { data: activitiesData, isLoading, refetch, isFetching } = useCustomerActivities(
    businessId!,
    {
      activity_type: activityType || undefined,
      status: status || undefined,
      branch_id: branchId,
    },
    { enabled: !!businessId }
  );

  const completeMutation = useCompleteActivity();
  const cancelMutation = useCancelActivity();

  // Handover ticket mutation
  const handoverMutation = useMutation({
    mutationFn: async () => {
      if (!businessId) throw new Error('No business selected');
      return selfOrderTokenService.generateHandoverTicket({
        business_id: businessId,
        branch_id: branchId,
        customer_name: handoverCustomerName || undefined,
        customer_phone: handoverCustomerPhone || undefined,
        customer_email: handoverCustomerEmail || undefined,
        require_pin: handoverRequirePin,
        expiry_minutes: handoverExpiryMinutes,
      });
    },
    onSuccess: (ticket) => {
      setGeneratedTicket(ticket);
      toast.success('Handover ticket generated');
    },
    onError: () => {
      toast.error('Failed to generate handover ticket');
    },
  });

  const activities = activitiesData?.activities || [];
  const total = activitiesData?.total || 0;

  // Filter by search query
  const filteredActivities = activities.filter((activity) => {
    if (!searchQuery) return true;
    const search = searchQuery.toLowerCase();
    return (
      activity.customer_name?.toLowerCase().includes(search) ||
      activity.customer_email?.toLowerCase().includes(search) ||
      activity.customer_phone?.includes(search) ||
      activity.tracking_token.toLowerCase().includes(search)
    );
  });

  const handleComplete = async (activity: CustomerActivity) => {
    try {
      await completeMutation.mutateAsync({ businessId: businessId!, activityId: activity.id });
      toast.success('Activity marked as completed');
    } catch (error) {
      toast.error('Failed to complete activity');
    }
  };

  const handleCancel = async (activity: CustomerActivity) => {
    if (!confirm('Are you sure you want to cancel this activity?')) return;
    try {
      await cancelMutation.mutateAsync({ businessId: businessId!, activityId: activity.id });
      toast.success('Activity cancelled');
    } catch (error) {
      toast.error('Failed to cancel activity');
    }
  };

  const getStatusBadge = (status: ActivityStatus) => {
    const colors: Record<ActivityStatus, string> = {
      active: 'bg-green-100 text-green-700',
      completed: 'bg-blue-100 text-blue-700',
      cancelled: 'bg-red-100 text-red-700',
      expired: 'bg-orange-100 text-orange-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getTypeIcon = (type: ActivityType) => {
    const icons: Record<ActivityType, React.ElementType> = {
      queue: Users,
      order: Package,
      service: Calendar,
      booking: Calendar,
      waitlist: Clock,
      ticket: ListOrdered,
      payment: Package,
      document: Package,
      message: Package,
    };
    return icons[type] || Package;
  };

  // Reset handover modal
  const resetHandoverModal = () => {
    setShowHandoverModal(false);
    setHandoverCustomerName('');
    setHandoverCustomerPhone('');
    setHandoverCustomerEmail('');
    setHandoverRequirePin(true);
    setHandoverExpiryMinutes(30);
    setGeneratedTicket(null);
  };

  // Print handover ticket
  const printHandoverTicket = (ticket: SelfOrderToken) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(ticket.qr_data)}`;
    const expiryTime = ticket.expires_at ? new Date(ticket.expires_at).toLocaleString() : null;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Handover Ticket - ${ticket.code}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: Arial, sans-serif; text-align: center; padding: 40px; max-width: 400px; margin: 0 auto; }
            .header { font-size: 14px; color: #666; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 2px; }
            .qr-container { margin: 20px auto; padding: 20px; border: 2px dashed #ddd; border-radius: 12px; display: inline-block; }
            .code { font-size: 36px; font-weight: bold; letter-spacing: 6px; margin: 24px 0; font-family: monospace; }
            .pin-section { background: #f5f5f5; padding: 16px; border-radius: 8px; margin: 20px 0; }
            .pin-label { font-size: 12px; color: #666; margin-bottom: 4px; }
            .pin { font-size: 28px; font-weight: bold; letter-spacing: 4px; color: #333; }
            .customer { font-size: 16px; color: #333; margin: 16px 0; }
            .expiry { font-size: 12px; color: #999; margin-top: 20px; padding-top: 16px; border-top: 1px solid #eee; }
            .instructions { font-size: 11px; color: #888; margin-top: 16px; line-height: 1.5; }
            @media print {
              body { padding: 20px; }
              .no-print { display: none !important; }
            }
            .print-btn { margin-top: 24px; padding: 12px 24px; font-size: 14px; cursor: pointer; background: #333; color: white; border: none; border-radius: 6px; }
            .print-btn:hover { background: #555; }
          </style>
        </head>
        <body>
          <div class="header">Handover Ticket</div>
          <div class="qr-container">
            <img src="${qrUrl}" alt="QR Code" width="200" height="200" />
          </div>
          <div class="code">${ticket.code}</div>
          ${ticket.pin ? `
            <div class="pin-section">
              <div class="pin-label">Security PIN</div>
              <div class="pin">${ticket.pin}</div>
            </div>
          ` : ''}
          ${ticket.customer_name ? `<div class="customer">${ticket.customer_name}</div>` : ''}
          ${expiryTime ? `<div class="expiry">Valid until: ${expiryTime}</div>` : ''}
          <div class="instructions">
            Scan the QR code or enter the code above to track your order.<br/>
            ${ticket.pin ? 'You will need the PIN to verify pickup.' : ''}
          </div>
          <button class="no-print print-btn" onclick="window.print()">Print Ticket</button>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Customer Activity</h3>
          <p className="text-sm text-gray-500">{total} activities tracked</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHandoverModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Ticket className="w-4 h-4" />
            Handover Ticket
          </button>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn('w-4 h-4', isFetching && 'animate-spin')} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            placeholder="Search by name, email, phone, or token..."
          />
        </div>
        <select
          value={activityType}
          onChange={(e) => setActivityType(e.target.value as ActivityType | '')}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
        >
          {ACTIVITY_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ActivityStatus | '')}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Activity List */}
      {filteredActivities.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">No activities found</p>
          <p className="text-sm text-gray-500 mt-1">Activities will appear here when customers join queues or place orders</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredActivities.map((activity) => {
            const TypeIcon = getTypeIcon(activity.activity_type);
            const isExpanded = expandedId === activity.id;

            return (
              <div
                key={activity.id}
                className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:border-gray-300 transition-colors"
              >
                {/* Main Row */}
                <div
                  className="p-4 flex items-center gap-4 cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : activity.id)}
                >
                  <div className="p-2 bg-gray-100 rounded-lg">
                    <TypeIcon className="w-5 h-5 text-gray-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 truncate">
                        {activity.customer_name || 'Anonymous Customer'}
                      </span>
                      <span className={cn('px-2 py-0.5 text-xs font-medium rounded-full', getStatusBadge(activity.status))}>
                        {activity.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                      <span className="capitalize">{activity.activity_type}</span>
                      {activity.queue_position && (
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          Position #{activity.queue_position}
                        </span>
                      )}
                      {activity.estimated_wait_minutes && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          ~{activity.estimated_wait_minutes} min
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {activity.status === 'active' && (
                      <>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleComplete(activity); }}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="Mark as completed"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleCancel(activity); }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Cancel"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      </>
                    )}
                    {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-0 border-t border-gray-100 bg-gray-50">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                      {activity.customer_email && (
                        <div className="flex items-center gap-2 text-sm">
                          <Mail className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-600">{activity.customer_email}</span>
                        </div>
                      )}
                      {activity.customer_phone && (
                        <div className="flex items-center gap-2 text-sm">
                          <Phone className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-600">{activity.customer_phone}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-sm">
                        <QrCode className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-600 font-mono text-xs">{activity.tracking_token}</span>
                      </div>
                      {activity.pin && (
                        <div className="flex items-center gap-2 text-sm">
                          <AlertCircle className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-600">PIN: {activity.pin}</span>
                        </div>
                      )}
                    </div>
                    {activity.current_stage && (
                      <div className="mt-4 p-3 bg-white rounded-lg border border-gray-200">
                        <p className="text-sm font-medium text-gray-700">Current Stage</p>
                        <p className="text-lg font-semibold text-primary-600">{activity.current_stage.customer_label || activity.current_stage.name}</p>
                        {activity.current_stage.description && (
                          <p className="text-sm text-gray-500 mt-1">{activity.current_stage.description}</p>
                        )}
                      </div>
                    )}
                    {activity.notes && (
                      <div className="mt-3 text-sm text-gray-600">
                        <span className="font-medium">Notes:</span> {activity.notes}
                      </div>
                    )}
                    <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                      <span>Created: {new Date(activity.created_at).toLocaleString()}</span>
                      {activity.completed_at && <span>Completed: {new Date(activity.completed_at).toLocaleString()}</span>}
                      {activity.cancelled_at && <span>Cancelled: {new Date(activity.cancelled_at).toLocaleString()}</span>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Handover Ticket Modal */}
      {showHandoverModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            {!generatedTicket ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Generate Handover Ticket</h3>
                  <button onClick={resetHandoverModal} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  Create a one-time ticket for customer handover. The customer can use this to track and verify their order.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Name (optional)</label>
                    <input
                      type="text"
                      value={handoverCustomerName}
                      onChange={(e) => setHandoverCustomerName(e.target.value)}
                      placeholder="e.g., John Doe"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone (optional)</label>
                    <input
                      type="tel"
                      value={handoverCustomerPhone}
                      onChange={(e) => setHandoverCustomerPhone(e.target.value)}
                      placeholder="e.g., +1234567890"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email (optional)</label>
                    <input
                      type="email"
                      value={handoverCustomerEmail}
                      onChange={(e) => setHandoverCustomerEmail(e.target.value)}
                      placeholder="e.g., john@example.com"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={handoverRequirePin}
                      onChange={(e) => setHandoverRequirePin(e.target.checked)}
                      className="w-4 h-4 rounded accent-primary-600"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Require PIN for verification</span>
                  </label>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Expires in</label>
                    <select
                      value={handoverExpiryMinutes}
                      onChange={(e) => setHandoverExpiryMinutes(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value={15}>15 minutes</option>
                      <option value={30}>30 minutes</option>
                      <option value={60}>1 hour</option>
                      <option value={120}>2 hours</option>
                      <option value={240}>4 hours</option>
                      <option value={480}>8 hours</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <button
                    onClick={resetHandoverModal}
                    className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handoverMutation.mutate()}
                    disabled={handoverMutation.isPending}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                  >
                    {handoverMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ticket className="w-4 h-4" />}
                    Generate Ticket
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Ticket Generated!</h3>
                  <button onClick={resetHandoverModal} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>

                <div className="text-center py-4">
                  <div className="inline-block p-4 bg-gray-50 dark:bg-gray-700 rounded-xl mb-4">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(generatedTicket.qr_data)}`}
                      alt="QR Code"
                      className="w-[180px] h-[180px]"
                    />
                  </div>
                  <div className="text-3xl font-bold font-mono tracking-widest text-gray-900 dark:text-white mb-2">
                    {generatedTicket.code}
                  </div>
                  {generatedTicket.pin && (
                    <div className="bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-lg p-3 mt-4">
                      <p className="text-xs text-amber-600 dark:text-amber-400 mb-1">Security PIN</p>
                      <p className="text-2xl font-bold font-mono tracking-widest text-amber-700 dark:text-amber-300">
                        {generatedTicket.pin}
                      </p>
                    </div>
                  )}
                  {generatedTicket.customer_name && (
                    <p className="text-gray-600 dark:text-gray-400 mt-3">{generatedTicket.customer_name}</p>
                  )}
                  {generatedTicket.expires_at && (
                    <p className="text-xs text-gray-500 mt-2">
                      Valid until: {new Date(generatedTicket.expires_at).toLocaleString()}
                    </p>
                  )}
                </div>

                <div className="flex justify-center gap-3 mt-4">
                  <button
                    onClick={() => printHandoverTicket(generatedTicket)}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    Print Ticket
                  </button>
                  <button
                    onClick={resetHandoverModal}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                  >
                    Done
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
