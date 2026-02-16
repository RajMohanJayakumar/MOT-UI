/**
 * Bookings Page
 * Unified view of all customer bookings (appointments, queue, tables, slots)
 * 
 * Responsive Design:
 * Mobile (50%): Single column, compact stats, bottom sheet filters
 * Tablet (20%): 2-column stats, medium cards
 * Desktop (30%): 4-column stats, large cards with hover effects
 */

'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Clock, Users, ShoppingBag, ArrowLeft, Filter, Bell, AlertCircle, Volume2, VolumeX, Navigation } from 'lucide-react';
import { CustomerGuard } from '@/components/CustomerGuard';
import { Button } from '@mot/ui';
import { useAllBookings, useActiveQueueEntries, useLeaveQueue } from '@/hooks/useBookings';
import { cn } from '@mot/ui/lib/utils';
import { toast } from 'sonner';
import { distanceAlertService, soundNotificationService, getWebSocketSubscriptions } from '@mot/api-client';
import { useQueryClient } from '@tanstack/react-query';

type BookingType = 'all' | 'appointment' | 'queue' | 'table' | 'slot';

export default function BookingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<BookingType>('all');
  const [distanceAlertsEnabled, setDistanceAlertsEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => soundNotificationService.isEnabled());
  const { data: bookings = [], isLoading } = useAllBookings();
  const { data: activeQueueEntries = [] } = useActiveQueueEntries();
  const leaveQueueMutation = useLeaveQueue();
  const notifiedQueuesRef = useRef<Set<number>>(new Set());

  // Toggle sound notifications
  const toggleSound = () => {
    const newEnabled = !soundEnabled;
    setSoundEnabled(newEnabled);
    soundNotificationService.setEnabled(newEnabled);
    if (newEnabled) {
      soundNotificationService.testSound('subtle');
      toast.success('Sound notifications enabled');
    } else {
      toast.info('Sound notifications disabled');
    }
  };

  // WebSocket subscription for real-time queue updates
  useEffect(() => {
    if (activeQueueEntries.length === 0) return;

    const wsSubscriptions = getWebSocketSubscriptions();
    const unsubscribes: (() => void)[] = [];

	    activeQueueEntries.forEach((entry: any) => {
      if (entry.id) {
        const unsubscribe = wsSubscriptions.subscribeToQueueTracking(entry.id, (update) => {
          // Invalidate queries to refetch data
          queryClient.invalidateQueries({ queryKey: ['active-queue-entries'] });
          queryClient.invalidateQueries({ queryKey: ['all-bookings'] });

          // Play sound notification
          if (soundEnabled && update.soundType) {
            soundNotificationService.playSound(update.soundType as any);
          }

          // Show toast for important updates
          if (update.eventType === 'called') {
            toast.success(`🔔 It's your turn at ${entry.business_name || 'the queue'}!`, { duration: 10000 });
            if (soundEnabled) {
              soundNotificationService.playSound('urgent');
            }
          } else if (update.eventType === 'position_updated' && update.positionAfter && update.positionAfter <= 3) {
            toast.info(`📍 Position update: #${update.positionAfter}`, { duration: 5000 });
            if (soundEnabled) {
              soundNotificationService.playSound('attention');
            }
          }
        });
        unsubscribes.push(unsubscribe);
      }
    });

    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, [activeQueueEntries, soundEnabled, queryClient]);

  // Distance alerts for queue entries
  useEffect(() => {
    if (!distanceAlertsEnabled || activeQueueEntries.length === 0) return;

    // Get businesses from active queue entries
    const businesses = activeQueueEntries
      .filter((entry: any) => entry.latitude && entry.longitude)
      .map((entry: any) => ({
        id: entry.business_id,
        name: entry.business_name || 'Business',
        latitude: entry.latitude,
        longitude: entry.longitude,
        address: entry.address || '',
      }));

    if (businesses.length === 0) return;

    // Start distance alerts
    distanceAlertService.start(businesses, 500);

    return () => {
      distanceAlertService.stop();
    };
  }, [distanceAlertsEnabled, activeQueueEntries]);

  // Queue notification effect - notify when position <= 3
  useEffect(() => {
    activeQueueEntries.forEach((entry: any) => {
      if (entry.position && entry.position <= 3 && !notifiedQueuesRef.current.has(entry.id)) {
        // Mark as notified to prevent duplicate notifications
        notifiedQueuesRef.current.add(entry.id);

        // Play sound notification
        if (soundEnabled) {
          soundNotificationService.playSound(entry.position === 1 ? 'urgent' : 'attention');
        }

        // Show toast notification
        toast.info(
          `🔔 Almost your turn at ${entry.business_name || 'the queue'}! Position #${entry.position}`,
          {
            duration: 10000,
            action: {
              label: 'View',
              onClick: () => router.push('/bookings'),
            },
          }
        );

        // Try browser notification if permitted
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Queue Update', {
            body: `Almost your turn at ${entry.business_name}! Position #${entry.position}`,
            icon: '/icon-192.png',
            tag: `queue-${entry.id}`,
          });
        } else if ('Notification' in window && Notification.permission !== 'denied') {
          Notification.requestPermission();
        }
      }
    });
  }, [activeQueueEntries, router, soundEnabled]);

  // Filter bookings
  const filteredBookings = filter === 'all'
    ? bookings
    : bookings.filter(b => b.type === filter);

  // Calculate stats
  const stats = {
    total: bookings.length,
    appointments: bookings.filter(b => b.type === 'appointment').length,
    queue: bookings.filter(b => b.type === 'queue').length,
    tables: bookings.filter(b => b.type === 'table').length,
  };

  const handleBack = () => router.back();

  const handleLeaveQueue = async (queueId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to leave the queue?')) return;
    try {
      await leaveQueueMutation.mutateAsync(queueId);
      toast.success('You have left the queue');
    } catch (error: any) {
      toast.error(error.message || 'Failed to leave queue');
    }
  };

  const handleViewDetails = (booking: any) => {
    switch (booking.type) {
      case 'appointment':
        router.push(`/bookings/${booking.id}`);
        break;
      case 'queue':
        router.push(`/queue/${booking.id}`);
        break;
      case 'table':
        router.push(`/tables/${booking.id}`);
        break;
      default:
        break;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'appointment':
        return <Calendar className="h-5 w-5" />;
      case 'queue':
        return <Users className="h-5 w-5" />;
      case 'table':
        return <Clock className="h-5 w-5" />;
      default:
        return <ShoppingBag className="h-5 w-5" />;
    }
  };

  const getStatusColor = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes('waiting') || statusLower.includes('pending'))
      return 'bg-amber-500/10 text-amber-500 border-amber-300/60';
    if (statusLower.includes('confirmed') || statusLower.includes('ready'))
      return 'bg-primary/10 text-primary border-primary/40';
    if (statusLower.includes('completed') || statusLower.includes('served'))
      return 'bg-emerald-500/10 text-emerald-500 border-emerald-300/60';
    if (statusLower.includes('cancelled'))
      return 'bg-red-500/10 text-red-500 border-red-300/60';
    return 'bg-muted text-text-muted border-border';
  };

  if (isLoading) {
    return (
      <CustomerGuard>
        <div className="min-h-screen bg-background">
          <div className="container mx-auto px-4 lg:px-8 py-6 lg:py-8">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-muted rounded w-1/4" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-24 bg-muted rounded-lg" />
                ))}
              </div>
              <div className="h-64 bg-muted rounded-lg" />
            </div>
          </div>
        </div>
      </CustomerGuard>
    );
  }

  return (
    <CustomerGuard>
      <div className="min-h-screen bg-background pb-6 lg:pb-8">
        {/* Header - Responsive */}
        <div className="sticky top-0 z-10 bg-background border-b border-border shadow-sm">
          <div className="container mx-auto px-4 lg:px-8 py-4 lg:py-6">
            <div className="flex items-center gap-3 lg:gap-4">
              <button
                onClick={handleBack}
                className="p-2 lg:p-3 hover:bg-muted rounded-full transition-colors touch-manipulation"
                aria-label="Go back"
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                <ArrowLeft className="h-5 w-5 lg:h-6 lg:w-6" />
              </button>
              <div className="flex-1">
                <h1 className="text-xl lg:text-2xl xl:text-3xl font-bold">
                  <span className="md:hidden">Bookings</span>
                  <span className="hidden md:inline">My Bookings</span>
                </h1>
                <p className="text-sm lg:text-base text-muted-foreground hidden lg:block">
                  All your appointments, queues, and reservations
                </p>
              </div>
              {/* Sound Toggle Button */}
              <button
                onClick={toggleSound}
                className={cn(
                  "p-2 lg:p-3 rounded-full transition-colors touch-manipulation",
                  soundEnabled
                    ? "bg-primary/10 text-primary hover:bg-primary/20"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
                aria-label={soundEnabled ? "Disable sound notifications" : "Enable sound notifications"}
                title={soundEnabled ? "Sound notifications on" : "Sound notifications off"}
                style={{ minWidth: '44px', minHeight: '44px' }}
              >
                {soundEnabled ? (
                  <Volume2 className="h-5 w-5 lg:h-6 lg:w-6" />
                ) : (
                  <VolumeX className="h-5 w-5 lg:h-6 lg:w-6" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 lg:px-8 py-6 lg:py-8 space-y-6">
          {/* Active Queue Status Widget - Prominent display when in queue */}
          {activeQueueEntries.length > 0 && (
            <div className="space-y-3">
              {activeQueueEntries.map((entry: any) => {
                const isAlmostReady = entry.position && entry.position <= 3;
                return (
                  <div
                    key={entry.id}
                    className={cn(
                      "relative overflow-hidden rounded-xl lg:rounded-2xl p-4 lg:p-6 shadow-lg border-2 transition-all",
                      isAlmostReady
                        ? "bg-gradient-to-r from-amber-50 to-orange-50 border-amber-400 animate-pulse"
                        : "bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-300"
                    )}
                  >
                    {/* Notification badge for almost ready */}
                    {isAlmostReady && (
                      <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 bg-amber-500 text-white text-xs font-bold rounded-full animate-bounce">
                        <Bell className="h-3 w-3" />
                        Almost your turn!
                      </div>
                    )}

                    <div className="flex items-center gap-4 lg:gap-6">
                      {/* Position Circle */}
                      <div className={cn(
                        "flex-shrink-0 w-16 h-16 lg:w-20 lg:h-20 rounded-full flex flex-col items-center justify-center",
                        isAlmostReady ? "bg-amber-500 text-white" : "bg-purple-600 text-white"
                      )}>
                        <span className="text-xs lg:text-sm font-medium opacity-80">#</span>
                        <span className="text-2xl lg:text-3xl font-bold -mt-1">{entry.position || '?'}</span>
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg lg:text-xl font-semibold truncate mb-1">
                          {entry.business_name || 'Queue'}
                        </h3>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            Party of {entry.party_size || 1}
                          </span>
                          {entry.estimated_wait_minutes && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              ~{entry.estimated_wait_minutes} min
                            </span>
                          )}
                        </div>
                        {isAlmostReady && (
                          <p className="mt-2 text-sm font-medium text-amber-700">
                            <AlertCircle className="h-4 w-4 inline mr-1" />
                            Please be ready! Your turn is coming up.
                          </p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex-shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => handleLeaveQueue(entry.id, e)}
                          disabled={leaveQueueMutation.isPending}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Leave
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Distance Alerts Toggle */}
              <div className="flex items-center justify-between p-4 bg-card border border-border rounded-xl">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'p-2 rounded-lg',
                    distanceAlertsEnabled ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-muted'
                  )}>
                    <Navigation className={cn(
                      'w-5 h-5',
                      distanceAlertsEnabled ? 'text-emerald-600' : 'text-muted-foreground'
                    )} />
                  </div>
                  <div>
                    <span className="font-medium">Distance Alerts</span>
                    <p className="text-sm text-muted-foreground">
                      Get notified when you&apos;re near the business
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={distanceAlertsEnabled}
                    onChange={(e) => setDistanceAlertsEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>
            </div>
          )}

          {/* Stats - Responsive Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-6">
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6 shadow-sm">
              <p className="text-xs lg:text-sm text-muted-foreground mb-1 lg:mb-2">Total</p>
              <p className="text-2xl lg:text-3xl xl:text-4xl font-bold">{stats.total}</p>
            </div>
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6 shadow-sm">
              <p className="text-xs lg:text-sm text-muted-foreground mb-1 lg:mb-2">Appointments</p>
              <p className="text-2xl lg:text-3xl xl:text-4xl font-bold text-blue-600">{stats.appointments}</p>
            </div>
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6 shadow-sm">
              <p className="text-xs lg:text-sm text-muted-foreground mb-1 lg:mb-2">Queue</p>
              <p className="text-2xl lg:text-3xl xl:text-4xl font-bold text-purple-600">{stats.queue}</p>
            </div>
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6 shadow-sm">
              <p className="text-xs lg:text-sm text-muted-foreground mb-1 lg:mb-2">Tables</p>
              <p className="text-2xl lg:text-3xl xl:text-4xl font-bold text-green-600">{stats.tables}</p>
            </div>
          </div>

          {/* Filters - Responsive */}
          <div className="bg-card border border-border rounded-lg lg:rounded-xl p-3 lg:p-4 shadow-sm">
            <div className="flex items-center gap-2 lg:gap-3 overflow-x-auto scrollbar-hide">
              <Filter className="h-4 w-4 lg:h-5 lg:w-5 text-muted-foreground flex-shrink-0 hidden lg:block" />
              {(['all', 'appointment', 'queue', 'table'] as BookingType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => setFilter(type)}
                  className={cn(
                    "px-3 lg:px-4 py-2 lg:py-2.5 rounded-lg text-sm lg:text-base font-medium whitespace-nowrap transition-all touch-manipulation",
                    filter === type
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  )}
                  style={{ minHeight: '44px' }}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Bookings List - Responsive */}
          {filteredBookings.length === 0 ? (
            <div className="bg-card border border-border rounded-lg lg:rounded-xl p-8 lg:p-12 text-center shadow-sm">
              <div className="max-w-md mx-auto">
                <Calendar className="h-12 w-12 lg:h-16 lg:w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg lg:text-xl font-semibold mb-2">No bookings found</h3>
                <p className="text-sm lg:text-base text-muted-foreground mb-6">
                  {filter === 'all'
                    ? "You haven't made any bookings yet"
                    : `No ${filter} bookings found`}
                </p>
                <Button
                  onClick={() => router.push('/discover')}
                  className="w-full sm:w-auto"
                  style={{ minHeight: '48px' }}
                >
                  Explore Businesses
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
              {filteredBookings.map((booking) => (
                <div
                  key={`${booking.type}-${booking.id}`}
                  className="bg-card border border-border rounded-lg lg:rounded-xl p-4 lg:p-6 shadow-sm hover:shadow-lg hover:border-primary/50 transition-all cursor-pointer"
                  onClick={() => handleViewDetails(booking)}
                >
                  {/* Header */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="p-2 lg:p-3 bg-muted rounded-lg flex-shrink-0">
                      {getTypeIcon(booking.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base lg:text-lg font-semibold truncate mb-1">
                        {booking.business_name}
                      </h3>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs font-medium rounded-full">
                          {booking.type}
                        </span>
                        <span className={cn(
                          "px-2 py-0.5 text-xs font-medium rounded-full border",
                          getStatusColor(booking.status)
                        )}>
                          {booking.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Date/Time */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm lg:text-base text-muted-foreground">
                      <Calendar className="h-4 w-4 flex-shrink-0" />
                      <span>{new Date(booking.date).toLocaleDateString()}</span>
                    </div>
                    {booking.time && (
                      <div className="flex items-center gap-2 text-sm lg:text-base text-muted-foreground">
                        <Clock className="h-4 w-4 flex-shrink-0" />
                        <span>{booking.time}</span>
                      </div>
                    )}
                  </div>

                  {/* Type-specific details */}
                  {booking.type === 'queue' && booking.details.position && (
                    <div className="bg-muted rounded-lg p-3 mb-4">
                      <p className="text-xs text-muted-foreground mb-1">Queue Position</p>
                      <p className="text-xl lg:text-2xl font-bold">{booking.details.position}</p>
                    </div>
                  )}

                  {booking.type === 'appointment' && booking.details.service_type && (
                    <div className="bg-muted rounded-lg p-3 mb-4">
                      <p className="text-xs text-muted-foreground mb-1">Service</p>
                      <p className="text-sm lg:text-base font-medium">{booking.details.service_type}</p>
                    </div>
                  )}

                  {/* Action Button */}
                  <Button
                    variant="outline"
                    className="w-full"
                    style={{ minHeight: '44px' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewDetails(booking);
                    }}
                  >
                    View Details
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </CustomerGuard>
  );
}

