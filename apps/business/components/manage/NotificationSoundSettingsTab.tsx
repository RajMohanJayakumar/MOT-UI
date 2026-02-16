'use client';

import { useState, useEffect, memo } from 'react';
import { useAuth } from '@mot/auth';
import { cn, Spinner } from '@mot/ui';
import {
  Volume2,
  VolumeX,
  Bell,
  BellOff,
  Moon,
  Play,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';
import {
  useNotificationSoundSettings,
  useGetOrCreateNotificationSoundSetting,
  useUpdateNotificationSoundSetting,
  useEventSounds,
  useUpdateEventSound,
  useSoundLibrary,
} from '../../hooks/useNotificationSound';
import {
  notificationSoundService,
  EVENT_TYPES,
  type NotificationSoundSetting,
  type NotificationEventSound,
  type EventTypeInfo,
  type UpdateNotificationSoundSettingRequest,
} from '@mot/api-client';

/**
 * NotificationSoundSettingsTab Component
 *
 * Manages notification sound settings for the business:
 * - Global sound on/off toggle
 * - Volume control
 * - Quiet hours configuration
 * - Per-event sound settings
 */
interface NotificationSoundSettingsTabProps {
  branchId?: number;
}

export function NotificationSoundSettingsTab({ branchId: _branchId }: NotificationSoundSettingsTabProps) {
  const { businessId, activeBranchId } = useAuth();
  const [currentSetting, setCurrentSetting] = useState<NotificationSoundSetting | null>(null);
  const [showEventSettings, setShowEventSettings] = useState(false);

  // Fetch settings
  const { data: settings, isLoading: settingsLoading } = useNotificationSoundSettings(businessId || 0, { enabled: !!businessId });
  const getOrCreateMutation = useGetOrCreateNotificationSoundSetting();
  const updateMutation = useUpdateNotificationSoundSetting();

  // Get or create setting for current context
  useEffect(() => {
    if (!settingsLoading && businessId) {
      // Find existing setting for this business/branch/device
      const existing = settings?.find(
        (s) => s.business_id === businessId && s.branch_id === (activeBranchId || undefined)
      );

      if (existing) {
        setCurrentSetting(existing);
      } else {
        // Create new setting
        getOrCreateMutation.mutate(
          {
            businessId,
            data: {
              business_id: businessId,
              branch_id: activeBranchId || undefined,
              is_sound_enabled: true,
              volume: 80,
            },
          },
          {
            onSuccess: (newSetting) => setCurrentSetting(newSetting),
          }
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, settingsLoading, businessId, activeBranchId]);

  if (!businessId) {
    return (
      <div className="text-center py-8 text-text-muted">
        No business selected
      </div>
    );
  }

  if (settingsLoading || !currentSetting) {
    return (
      <div className="flex justify-center py-8">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Notification Sounds</h2>
          <p className="text-sm text-text-muted">
            Configure how you receive audio notifications
          </p>
        </div>
      </div>

      {/* Quick Controls */}
      <QuickControls setting={currentSetting} businessId={businessId} onUpdate={updateMutation.mutate} />

      {/* Volume Control */}
      <VolumeControl setting={currentSetting} businessId={businessId} onUpdate={updateMutation.mutate} />

      {/* Quiet Hours */}
      <QuietHoursSection setting={currentSetting} businessId={businessId} onUpdate={updateMutation.mutate} />

      {/* Event-specific Settings */}
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <button
          onClick={() => setShowEventSettings(!showEventSettings)}
          className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-gray-600" />
            <div className="text-left">
              <span className="font-medium text-gray-900">Event-specific Sounds</span>
              <p className="text-sm text-gray-500">Configure sounds for different notification types</p>
            </div>
          </div>
          {showEventSettings ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </button>

        {showEventSettings && (
          <EventSoundsSection settingId={currentSetting.id} businessId={businessId} />
        )}
      </div>
    </div>
  );
}

// ============================================
// QUICK CONTROLS
// ============================================

const QuickControls = memo(function QuickControls({
  setting,
  businessId,
  onUpdate,
}: {
  setting: NotificationSoundSetting;
  businessId: number;
  onUpdate: (_params: { businessId: number; data: UpdateNotificationSoundSettingRequest }) => void;
}) {
  const handleToggleSound = () => {
    onUpdate({
      businessId,
      data: { is_sound_enabled: !setting.is_sound_enabled },
    });
  };

  const handleToggleCriticalOnly = () => {
    onUpdate({
      businessId,
      data: { only_critical: !setting.only_critical },
    });
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {/* Sound Toggle */}
      <div
        onClick={handleToggleSound}
        className={cn(
          'flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all',
          setting.is_sound_enabled
            ? 'bg-green-50 border-green-200 hover:bg-green-100'
            : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
        )}
      >
        <div
          className={cn(
            'w-12 h-12 rounded-full flex items-center justify-center',
            setting.is_sound_enabled ? 'bg-green-100' : 'bg-gray-200'
          )}
        >
          {setting.is_sound_enabled ? (
            <Volume2 className="w-6 h-6 text-green-600" />
          ) : (
            <VolumeX className="w-6 h-6 text-gray-500" />
          )}
        </div>
        <div>
          <span className="font-medium text-gray-900">
            {setting.is_sound_enabled ? 'Sounds Enabled' : 'Sounds Disabled'}
          </span>
          <p className="text-sm text-gray-500">
            {setting.is_sound_enabled ? 'You will hear notification sounds' : 'All sounds are muted'}
          </p>
        </div>
      </div>

      {/* Critical Only Toggle */}
      <div
        onClick={handleToggleCriticalOnly}
        className={cn(
          'flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all',
          setting.only_critical
            ? 'bg-amber-50 border-amber-200 hover:bg-amber-100'
            : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
        )}
      >
        <div
          className={cn(
            'w-12 h-12 rounded-full flex items-center justify-center',
            setting.only_critical ? 'bg-amber-100' : 'bg-gray-200'
          )}
        >
          {setting.only_critical ? (
            <AlertCircle className="w-6 h-6 text-amber-600" />
          ) : (
            <Bell className="w-6 h-6 text-gray-500" />
          )}
        </div>
        <div>
          <span className="font-medium text-gray-900">
            {setting.only_critical ? 'Critical Only' : 'All Notifications'}
          </span>
          <p className="text-sm text-gray-500">
            {setting.only_critical ? 'Only critical alerts will sound' : 'All notification types will sound'}
          </p>
        </div>
      </div>
    </div>
  );
});

// ============================================
// VOLUME CONTROL
// ============================================

const VolumeControl = memo(function VolumeControl({
  setting,
  businessId,
  onUpdate,
}: {
  setting: NotificationSoundSetting;
  businessId: number;
  onUpdate: (_params: { businessId: number; data: UpdateNotificationSoundSettingRequest }) => void;
}) {
  const [volume, setVolume] = useState(setting.volume);

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
  };

  const handleVolumeCommit = () => {
    if (volume !== setting.volume) {
      onUpdate({
        businessId,
        data: { volume },
      });
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-gray-600" />
          <span className="font-medium text-gray-900">Volume</span>
        </div>
        <span className="text-sm font-medium text-gray-600">{volume}%</span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        value={volume}
        onChange={(e) => handleVolumeChange(Number(e.target.value))}
        onMouseUp={handleVolumeCommit}
        onTouchEnd={handleVolumeCommit}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
      />
      <div className="flex justify-between text-xs text-gray-400 mt-1">
        <span>Mute</span>
        <span>Max</span>
      </div>
    </div>
  );
});

// ============================================
// QUIET HOURS SECTION
// ============================================

const QuietHoursSection = memo(function QuietHoursSection({
  setting,
  businessId,
  onUpdate,
}: {
  setting: NotificationSoundSetting;
  businessId: number;
  onUpdate: (_params: { businessId: number; data: UpdateNotificationSoundSettingRequest }) => void;
}) {
  const [startTime, setStartTime] = useState(setting.quiet_hours_start || '22:00');
  const [endTime, setEndTime] = useState(setting.quiet_hours_end || '07:00');
  const [isEnabled, setIsEnabled] = useState(!!setting.quiet_hours_start);

  const handleToggle = () => {
    const newEnabled = !isEnabled;
    setIsEnabled(newEnabled);
    onUpdate({
      businessId,
      data: {
        quiet_hours_start: newEnabled ? startTime : undefined,
        quiet_hours_end: newEnabled ? endTime : undefined,
      },
    });
  };

  const handleTimeChange = (type: 'start' | 'end', value: string) => {
    if (type === 'start') {
      setStartTime(value);
    } else {
      setEndTime(value);
    }

    if (isEnabled) {
      onUpdate({
        businessId,
        data: {
          quiet_hours_start: type === 'start' ? value : startTime,
          quiet_hours_end: type === 'end' ? value : endTime,
        },
      });
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            'w-10 h-10 rounded-full flex items-center justify-center',
            isEnabled ? 'bg-indigo-100' : 'bg-gray-100'
          )}>
            <Moon className={cn('w-5 h-5', isEnabled ? 'text-indigo-600' : 'text-gray-400')} />
          </div>
          <div>
            <span className="font-medium text-gray-900">Quiet Hours</span>
            <p className="text-sm text-gray-500">Mute sounds during specific hours</p>
          </div>
        </div>
        <button
          onClick={handleToggle}
          className={cn(
            'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
            isEnabled ? 'bg-indigo-600' : 'bg-gray-200'
          )}
        >
          <span
            className={cn(
              'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
              isEnabled ? 'translate-x-6' : 'translate-x-1'
            )}
          />
        </button>
      </div>

      {isEnabled && (
        <div className="flex items-center gap-4 pt-4 border-t border-gray-100">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => handleTimeChange('start', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => handleTimeChange('end', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
        </div>
      )}
    </div>
  );
});

// ============================================
// EVENT SOUNDS SECTION
// ============================================

const EventSoundsSection = memo(function EventSoundsSection({
  businessId,
}: {
  settingId: number;
  businessId: number;
}) {
  const { data: eventSounds, isLoading } = useEventSounds(businessId);
  const { data: soundLibrary } = useSoundLibrary();
  const updateEventSound = useUpdateEventSound();

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner size="md" />
      </div>
    );
  }

  // Group events by severity
  const criticalEvents = EVENT_TYPES.filter((e) => e.severity === 'critical');
  const highEvents = EVENT_TYPES.filter((e) => e.severity === 'high');
  const normalEvents = EVENT_TYPES.filter((e) => e.severity === 'normal');
  const infoEvents = EVENT_TYPES.filter((e) => e.severity === 'info');

  const getEventSound = (eventType: string) =>
    eventSounds?.find((es) => es.event_type === eventType);

  const handleToggleEvent = (eventType: string, currentEnabled: boolean) => {
    const eventSound = getEventSound(eventType);
    if (eventSound) {
      updateEventSound.mutate({
        businessId,
        eventType,
        data: { is_enabled: !currentEnabled },
      });
    }
  };

  const handlePlaySound = (soundUrl?: string) => {
    if (soundUrl) {
      notificationSoundService.playSound(soundUrl);
    }
  };

  return (
    <div className="p-4 space-y-6">
      {/* Critical Events */}
      {criticalEvents.length > 0 && (
        <EventGroup
          title="Critical"
          description="High-priority alerts that require immediate attention"
          events={criticalEvents}
          eventSounds={eventSounds || []}
          soundLibrary={soundLibrary || []}
          onToggle={handleToggleEvent}
          onPlay={handlePlaySound}
          colorClass="text-red-600 bg-red-50"
        />
      )}

      {/* High Priority Events */}
      {highEvents.length > 0 && (
        <EventGroup
          title="High Priority"
          description="Important notifications"
          events={highEvents}
          eventSounds={eventSounds || []}
          soundLibrary={soundLibrary || []}
          onToggle={handleToggleEvent}
          onPlay={handlePlaySound}
          colorClass="text-orange-600 bg-orange-50"
        />
      )}

      {/* Normal Events */}
      {normalEvents.length > 0 && (
        <EventGroup
          title="Normal"
          description="Standard notifications"
          events={normalEvents}
          eventSounds={eventSounds || []}
          soundLibrary={soundLibrary || []}
          onToggle={handleToggleEvent}
          onPlay={handlePlaySound}
          colorClass="text-blue-600 bg-blue-50"
        />
      )}

      {/* Info Events */}
      {infoEvents.length > 0 && (
        <EventGroup
          title="Informational"
          description="Low-priority updates"
          events={infoEvents}
          eventSounds={eventSounds || []}
          soundLibrary={soundLibrary || []}
          onToggle={handleToggleEvent}
          onPlay={handlePlaySound}
          colorClass="text-gray-600 bg-gray-50"
        />
      )}
    </div>
  );
});

// ============================================
// EVENT GROUP
// ============================================

interface SoundLibraryItem {
  id: number;
  name: string;
  file_url?: string;
}

const EventGroup = memo(function EventGroup({
  title,
  description,
  events,
  eventSounds,
  soundLibrary,
  onToggle,
  onPlay,
  colorClass,
}: {
  title: string;
  description: string;
  events: EventTypeInfo[];
  eventSounds: NotificationEventSound[];
  soundLibrary: SoundLibraryItem[];
  onToggle: (_eventType: string, _currentEnabled: boolean) => void;
  onPlay: (_soundUrl?: string) => void;
  colorClass: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className={cn('px-2 py-0.5 rounded text-xs font-medium', colorClass)}>
          {title}
        </span>
        <span className="text-sm text-gray-500">{description}</span>
      </div>
      <div className="space-y-2">
        {events.map((event) => {
          const eventSound = eventSounds.find((es) => es.event_type === event.type);
          const isEnabled = eventSound?.is_enabled ?? true;
          const sound = soundLibrary.find((s) => s.id === eventSound?.sound_id);

          return (
            <div
              key={event.type}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <button
                  onClick={() => onToggle(event.type, isEnabled)}
                  className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center transition-colors',
                    isEnabled ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-400'
                  )}
                >
                  {isEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                </button>
                <div>
                  <span className="font-medium text-gray-900">{event.label}</span>
                  <p className="text-xs text-gray-500">{event.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {sound && (
                  <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded">
                    {sound.name}
                  </span>
                )}
                <button
                  onClick={() => onPlay(sound?.file_url || event.default_sound)}
                  className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                  title="Preview sound"
                >
                  <Play className="w-4 h-4 text-gray-600" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
