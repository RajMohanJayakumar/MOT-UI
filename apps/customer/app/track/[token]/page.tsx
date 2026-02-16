'use client';

/**
 * Public Activity Tracking Page
 * Accessible via QR code scan - no authentication required
 * Shows real-time progress with sound notifications
 */

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import {
  Volume2, VolumeX, Clock, CheckCircle, Package,
  Users, AlertCircle, RefreshCw
} from 'lucide-react';
import { Button, cn } from '@mot/ui';
import {
  customerTrackingApi,
  getWebSocketSubscriptions,
  soundNotificationService,
  browserNotificationService,
  type SoundType
} from '@mot/api-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export default function PublicTrackingPage() {
  const params = useParams();
  const queryClient = useQueryClient();
  const trackingToken = params.token as string;

  // Sound notification state
  const [soundEnabled, setSoundEnabled] = useState(() => soundNotificationService.isEnabled());
  const previousStageRef = useRef<number | null>(null);

  // Fetch tracking data
  const { data: trackingData, isLoading, error, refetch } = useQuery({
    queryKey: ['activity-tracking', trackingToken],
    queryFn: () => customerTrackingApi.trackActivity(trackingToken),
    enabled: !!trackingToken,
    refetchInterval: 30000, // Refetch every 30 seconds as fallback
  });

	  // Real-time WebSocket subscription
	  useEffect(() => {
	    if (!trackingData?.activity?.id) return;

	    const wsSubscriptions = getWebSocketSubscriptions();
	    
	    const unsubscribe = wsSubscriptions.subscribeToActivity(trackingData.activity.id, (update) => {
	      // Invalidate query to refetch data
	      queryClient.invalidateQueries({ queryKey: ['activity-tracking', trackingToken] });
      
      // Play sound notification
      if (soundEnabled && update.soundType) {
        soundNotificationService.playSound(update.soundType as SoundType);
      }

      // Show toast notification
      const message = update.message || update.customerLabel || 
        (update.toStageName ? `Status: ${update.toStageName}` : 'Status updated');
      
      if (update.eventType === 'called') {
        toast.success(`🔔 ${message}`, { duration: 10000 });
        browserNotificationService.showNotification("It's your turn!", {
          body: message,
          tag: `activity-${trackingData.activity.id}`,
          requireInteraction: true,
        });
      } else {
        toast.info(message);
      }
    });

    return () => unsubscribe();
  }, [trackingData?.activity?.id, trackingToken, soundEnabled, queryClient]);

  // Track stage changes and play sound
  useEffect(() => {
    const currentStageId = trackingData?.activity?.current_stage_id;
    if (currentStageId && previousStageRef.current && currentStageId !== previousStageRef.current) {
      if (soundEnabled) {
        const currentStage = trackingData?.current_stage;
        const soundType = currentStage?.sound_type || 'attention';
        soundNotificationService.playSound(soundType as SoundType);
      }
    }
    previousStageRef.current = currentStageId || null;
  }, [trackingData?.activity?.current_stage_id, trackingData?.current_stage, soundEnabled]);

  // Toggle sound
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

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading tracking information...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !trackingData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card border border-border rounded-2xl p-6 text-center shadow-lg">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold mb-2">Tracking Not Found</h1>
          <p className="text-muted-foreground mb-6">
            This tracking link may have expired or is invalid.
          </p>
          <Button onClick={() => refetch()} variant="outline" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  const { activity, business_name, branch_name, current_stage, visible_stages, queue_position, parties_ahead, estimated_wait_minutes } = trackingData;
  const currentStageIndex = visible_stages?.findIndex(s => s.id === current_stage?.id) ?? -1;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold truncate">{business_name}</h1>
              {branch_name && <p className="text-sm text-muted-foreground truncate">{branch_name}</p>}
            </div>
            <button
              onClick={toggleSound}
              className={cn(
                "p-2 rounded-full transition-colors",
                soundEnabled ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
              )}
              aria-label={soundEnabled ? "Disable sound" : "Enable sound"}
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>
      {/* Main Content */}
      <div className="container mx-auto px-4 py-6 space-y-6">
        {/* Queue Position Card - Show prominently if in queue */}
        {queue_position && (
          <div className="bg-gradient-to-br from-primary to-primary-600 text-white rounded-2xl p-6 text-center shadow-lg">
            <p className="text-sm opacity-90 mb-1">Your Position</p>
            <div className="text-6xl font-bold mb-2">#{queue_position}</div>
            {parties_ahead !== undefined && (
              <p className="text-sm opacity-90">
                <Users className="h-4 w-4 inline mr-1" />
                {parties_ahead === 0 ? "You're next!" : `${parties_ahead} ${parties_ahead === 1 ? 'party' : 'parties'} ahead`}
              </p>
            )}
            {estimated_wait_minutes !== undefined && estimated_wait_minutes > 0 && (
              <p className="text-sm opacity-90 mt-2">
                <Clock className="h-4 w-4 inline mr-1" />
                Est. wait: ~{estimated_wait_minutes} min
              </p>
            )}
          </div>
        )}

        {/* Current Status */}
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center",
              current_stage?.is_final ? "bg-green-100 text-green-600" : "bg-primary/10 text-primary"
            )}>
              {current_stage?.is_final ? (
                <CheckCircle className="h-6 w-6" />
              ) : (
                <Package className="h-6 w-6" />
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Current Status</p>
              <p className="text-lg font-semibold">
                {current_stage?.customer_label || current_stage?.name || 'Processing'}
              </p>
              {current_stage?.description && (
                <p className="text-sm text-muted-foreground mt-1">{current_stage.description}</p>
              )}
            </div>
          </div>
        </div>

        {/* Progress Timeline */}
        {visible_stages && visible_stages.length > 0 && (
          <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
            <h2 className="font-semibold mb-4">Progress</h2>

            {/* Progress Bar */}
            <div className="mb-6">
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-primary-600 rounded-full transition-all duration-500"
                  style={{ width: `${((currentStageIndex + 1) / visible_stages.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Stage Steps */}
            <div className="space-y-3">
              {visible_stages.map((stage, index) => {
                const isCompleted = index <= currentStageIndex;
                const isCurrent = index === currentStageIndex;

                return (
                  <div key={stage.id} className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all",
                      isCompleted
                        ? "bg-primary text-white"
                        : "bg-muted text-muted-foreground"
                    )}>
                      {isCompleted ? <CheckCircle className="h-4 w-4" /> : index + 1}
                    </div>
                    <div className="flex-1">
                      <p className={cn(
                        "font-medium",
                        isCurrent ? "text-primary" : isCompleted ? "text-foreground" : "text-muted-foreground"
                      )}>
                        {stage.customer_label || stage.name}
                      </p>
                      {isCurrent && stage.description && (
                        <p className="text-xs text-muted-foreground">{stage.description}</p>
                      )}
                    </div>
                    {isCurrent && (
                      <span className="px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded-full">
                        Current
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Activity Reference */}
        <div className="bg-muted/50 rounded-xl p-4 text-center">
          <p className="text-xs text-muted-foreground mb-1">Reference</p>
          <p className="font-mono text-sm">{activity.entity_reference || `#${activity.entity_id}`}</p>
          <p className="text-xs text-muted-foreground mt-2 capitalize">{activity.activity_type}</p>
        </div>

        {/* Sound Notification Info */}
        <div className="text-center text-sm text-muted-foreground">
          <p>
            {soundEnabled ? (
              <>🔔 Sound notifications are <span className="text-primary font-medium">enabled</span></>
            ) : (
              <>🔇 Sound notifications are <span className="font-medium">disabled</span></>
            )}
          </p>
          <p className="text-xs mt-1">You&apos;ll be notified when it&apos;s your turn</p>
        </div>
      </div>
    </div>
  );
}

