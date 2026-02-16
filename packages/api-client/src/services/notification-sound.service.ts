/**
 * Notification Sound Service - MOT Phase 4
 * Handles notification sound settings, event sounds, and sound library
 */

import { apiClient } from '../core/http-client';

// ============================================
// NOTIFICATION SOUND SETTING TYPES
// ============================================

export interface NotificationSoundSetting {
  id: number;
  user_id: number;
  business_id?: number;
  branch_id?: number;
  device_id?: string;
  is_sound_enabled: boolean;
  volume: number;
  only_critical: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateNotificationSoundSettingRequest {
  business_id?: number;
  branch_id?: number;
  device_id?: string;
  is_sound_enabled?: boolean;
  volume?: number;
  only_critical?: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
}

export interface UpdateNotificationSoundSettingRequest {
  is_sound_enabled?: boolean;
  volume?: number;
  only_critical?: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
}

// ============================================
// NOTIFICATION EVENT SOUND TYPES
// ============================================

export type NotificationEventType =
  | 'new_order'
  | 'queue_next'
  | 'payment_received'
  | 'payment_failed'
  | 'low_stock'
  | 'new_booking'
  | 'customer_checkin'
  | 'order_ready'
  | 'new_review'
  | 'staff_alert';

export interface NotificationEventSound {
  id: number;
  event_type: NotificationEventType;
  sound_id?: number;
  sound?: NotificationSound;
  is_enabled: boolean;
  volume?: number;
}

export interface UpdateEventSoundRequest {
  sound_id?: number;
  is_enabled: boolean;
  volume?: number;
}

// ============================================
// NOTIFICATION SOUND LIBRARY TYPES
// ============================================

export interface NotificationSound {
  id: number;
  name: string;
  file_name: string;
  file_url: string;
  category: string;
  duration_ms: number;
  is_system: boolean;
  business_id?: number;
  is_active: boolean;
}

// ============================================
// EVENT TYPE METADATA
// ============================================

export interface EventTypeInfo {
  type: NotificationEventType;
  label: string;
  description: string;
  severity: 'info' | 'normal' | 'high' | 'critical';
  default_sound?: string;
}

export const EVENT_TYPES: EventTypeInfo[] = [
  { type: 'new_order', label: 'New Order', description: 'When a new order is placed', severity: 'high', default_sound: 'order_alert' },
  { type: 'queue_next', label: 'Queue Next', description: 'When it\'s the next customer\'s turn', severity: 'high', default_sound: 'queue_ding' },
  { type: 'payment_received', label: 'Payment Received', description: 'When a payment is successfully received', severity: 'normal', default_sound: 'cash_register' },
  { type: 'payment_failed', label: 'Payment Failed', description: 'When a payment fails', severity: 'critical', default_sound: 'error_alert' },
  { type: 'low_stock', label: 'Low Stock', description: 'When inventory is running low', severity: 'normal', default_sound: 'notification' },
  { type: 'new_booking', label: 'New Booking', description: 'When a new booking is made', severity: 'normal', default_sound: 'booking_chime' },
  { type: 'customer_checkin', label: 'Customer Check-in', description: 'When a customer checks in', severity: 'info', default_sound: 'checkin_beep' },
  { type: 'order_ready', label: 'Order Ready', description: 'When an order is ready for pickup/delivery', severity: 'high', default_sound: 'ready_bell' },
  { type: 'new_review', label: 'New Review', description: 'When a new review is submitted', severity: 'info', default_sound: 'notification' },
  { type: 'staff_alert', label: 'Staff Alert', description: 'Urgent staff notification', severity: 'critical', default_sound: 'urgent_alert' },
];

// ============================================
// NOTIFICATION SOUND SERVICE
// ============================================

class NotificationSoundService {
  private baseUrl = '/notification-sounds';
  private audioContext: AudioContext | null = null;
  private audioCache: Map<string, AudioBuffer> = new Map();

  // ============================================
  // SETTINGS METHODS (Business-scoped)
  // ============================================

  async getSettings(businessId: number): Promise<NotificationSoundSetting[]> {
    const response = await apiClient.get(`/businesses/${businessId}/notification-sound-settings`);
    return response.data;
  }

  async createSetting(businessId: number, data: CreateNotificationSoundSettingRequest): Promise<NotificationSoundSetting> {
    const response = await apiClient.post(`/businesses/${businessId}/notification-sound-settings`, data);
    return response.data;
  }

  async getOrCreateSetting(businessId: number, data: CreateNotificationSoundSettingRequest): Promise<NotificationSoundSetting> {
    const response = await apiClient.post(`/businesses/${businessId}/notification-sound-settings/get-or-create`, data);
    return response.data;
  }

  async updateSetting(businessId: number, data: UpdateNotificationSoundSettingRequest): Promise<void> {
    await apiClient.put(`/businesses/${businessId}/notification-sound-settings`, data);
  }

  // ============================================
  // EVENT SOUND METHODS (Business-scoped)
  // ============================================

  async getEventSounds(businessId: number): Promise<NotificationEventSound[]> {
    const response = await apiClient.get(`/businesses/${businessId}/notification-sound-settings/events`);
    return response.data;
  }

  async updateEventSound(businessId: number, eventType: string, data: UpdateEventSoundRequest): Promise<void> {
    await apiClient.put(`/businesses/${businessId}/notification-sound-settings/events/${eventType}`, data);
  }

  async getEventTypes(): Promise<EventTypeInfo[]> {
    // Returns client-side event type metadata
    return EVENT_TYPES;
  }

  // ============================================
  // SOUND LIBRARY METHODS (Global)
  // ============================================

  async getSoundLibrary(): Promise<NotificationSound[]> {
    const response = await apiClient.get(`${this.baseUrl}`);
    return response.data;
  }

  async getSound(soundId: number): Promise<NotificationSound> {
    const response = await apiClient.get(`${this.baseUrl}/${soundId}`);
    return response.data;
  }

  // ============================================
  // AUDIO PLAYBACK METHODS
  // ============================================

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.audioContext;
  }

  async preloadSound(soundUrl: string): Promise<void> {
    if (this.audioCache.has(soundUrl)) return;

    try {
      const response = await fetch(soundUrl);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.getAudioContext().decodeAudioData(arrayBuffer);
      this.audioCache.set(soundUrl, audioBuffer);
    } catch (error) {
      console.error('Failed to preload sound:', error);
    }
  }

  async playSound(soundUrl: string, volume = 1): Promise<void> {
    try {
      let audioBuffer = this.audioCache.get(soundUrl);

      if (!audioBuffer) {
        await this.preloadSound(soundUrl);
        audioBuffer = this.audioCache.get(soundUrl);
      }

      if (!audioBuffer) return;

      const context = this.getAudioContext();
      const source = context.createBufferSource();
      const gainNode = context.createGain();

      source.buffer = audioBuffer;
      gainNode.gain.value = Math.max(0, Math.min(1, volume));

      source.connect(gainNode);
      gainNode.connect(context.destination);
      source.start(0);
    } catch (error) {
      console.error('Failed to play sound:', error);
    }
  }

  async playEventSound(eventType: NotificationEventType, setting: NotificationSoundSetting): Promise<void> {
    // Check if sounds are enabled
    if (!setting.is_sound_enabled) return;

    // Check quiet hours
    if (this.isInQuietHours(setting)) return;

    // Get event type info
    const eventInfo = EVENT_TYPES.find(e => e.type === eventType);
    if (!eventInfo) return;

    // Check if only critical sounds are enabled
    if (setting.only_critical && eventInfo.severity !== 'critical') return;

    // Placeholder: would use actual sound URL from event sound configuration
    // Volume would be: setting.volume / 100
  }

  private isInQuietHours(setting: NotificationSoundSetting): boolean {
    if (!setting.quiet_hours_start || !setting.quiet_hours_end) return false;

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    const [startHour, startMin] = setting.quiet_hours_start.split(':').map(Number);
    const [endHour, endMin] = setting.quiet_hours_end.split(':').map(Number);

    const startTime = startHour * 60 + startMin;
    const endTime = endHour * 60 + endMin;

    if (startTime < endTime) {
      return currentTime >= startTime && currentTime < endTime;
    } else {
      // Quiet hours span midnight
      return currentTime >= startTime || currentTime < endTime;
    }
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  getSeverityColor(severity: 'info' | 'normal' | 'high' | 'critical'): string {
    const colors: Record<string, string> = {
      info: 'gray',
      normal: 'blue',
      high: 'orange',
      critical: 'red',
    };
    return colors[severity] || 'gray';
  }

  formatDuration(durationMs: number): string {
    const seconds = Math.floor(durationMs / 1000);
    const ms = durationMs % 1000;
    return `${seconds}.${Math.floor(ms / 100)}s`;
  }
}

export const notificationSoundService = new NotificationSoundService();

