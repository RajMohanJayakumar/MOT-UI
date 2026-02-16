/**
 * Browser Push Notification Service
 * Handles browser push notifications for new messages
 */

export interface BrowserNotificationPermissionStatus {
  granted: boolean;
  denied: boolean;
  default: boolean;
}

export class BrowserNotificationService {
  private static instance: BrowserNotificationService;

  private constructor() {}

  static getInstance(): BrowserNotificationService {
    if (!BrowserNotificationService.instance) {
      BrowserNotificationService.instance = new BrowserNotificationService();
    }
    return BrowserNotificationService.instance;
  }

  /**
   * Check if browser supports notifications
   */
  isSupported(): boolean {
    return 'Notification' in window;
  }

  /**
   * Get current notification permission status
   */
  getPermissionStatus(): BrowserNotificationPermissionStatus {
    if (!this.isSupported()) {
      return { granted: false, denied: true, default: false };
    }

    return {
      granted: Notification.permission === 'granted',
      denied: Notification.permission === 'denied',
      default: Notification.permission === 'default',
    };
  }

  /**
   * Request notification permission from user
   */
  async requestPermission(): Promise<boolean> {
    if (!this.isSupported()) {
      console.warn('Browser does not support notifications');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      console.warn('Notification permission denied');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  /**
   * Show a notification
   */
  async showNotification(
    title: string,
    options?: {
      body?: string;
      icon?: string;
      badge?: string;
      tag?: string;
      data?: any;
      requireInteraction?: boolean;
      silent?: boolean;
    }
  ): Promise<Notification | null> {
    if (!this.isSupported()) {
      console.warn('Browser does not support notifications');
      return null;
    }

    const permission = await this.requestPermission();
    if (!permission) {
      console.warn('Notification permission not granted');
      return null;
    }

    try {
      const notification = new Notification(title, {
        body: options?.body,
        icon: options?.icon || '/logo.png',
        badge: options?.badge,
        tag: options?.tag,
        data: options?.data,
        requireInteraction: options?.requireInteraction || false,
        silent: options?.silent || false,
      });

      return notification;
    } catch (error) {
      console.error('Error showing notification:', error);
      return null;
    }
  }

  /**
   * Show a chat message notification
   */
  async showChatNotification(
    senderName: string,
    messageText: string,
    conversationId: number,
    onClick?: () => void
  ): Promise<Notification | null> {
    const notification = await this.showNotification(
      `New message from ${senderName}`,
      {
        body: messageText,
        tag: `chat-${conversationId}`,
        data: { conversationId },
        requireInteraction: false,
      }
    );

    if (notification && onClick) {
      notification.onclick = () => {
        window.focus();
        onClick();
        notification.close();
      };
    }

    return notification;
  }

  /**
   * Clear all notifications with a specific tag
   */
  clearNotifications(_tag: string): void {
    // Note: This only works with Service Worker notifications
    // Regular Notification API doesn't support clearing programmatically
  }
}

export const browserNotificationService = BrowserNotificationService.getInstance();

// ============================================================================
// Sound Notification Service
// ============================================================================

import { SoundType } from './process-stage.service';

// Sound URLs - using Web Audio API for generated sounds
const SOUND_FREQUENCIES: Record<SoundType, { frequency: number; duration: number; pattern: number[] }> = {
  none: { frequency: 0, duration: 0, pattern: [] },
  subtle: { frequency: 440, duration: 150, pattern: [1] }, // Single soft beep
  attention: { frequency: 660, duration: 200, pattern: [1, 0.5, 1] }, // Two beeps
  urgent: { frequency: 880, duration: 250, pattern: [1, 0.3, 1, 0.3, 1] }, // Three rapid beeps
};

export class SoundNotificationService {
  private static instance: SoundNotificationService;
  private audioContext: AudioContext | null = null;
  private enabled: boolean = true;
  private volume: number = 0.5;

  private constructor() {
    // Load preferences from localStorage
    if (typeof window !== 'undefined') {
      const savedEnabled = localStorage.getItem('mot_sound_enabled');
      const savedVolume = localStorage.getItem('mot_sound_volume');
      if (savedEnabled !== null) this.enabled = savedEnabled === 'true';
      if (savedVolume !== null) this.volume = parseFloat(savedVolume);
    }
  }

  static getInstance(): SoundNotificationService {
    if (!SoundNotificationService.instance) {
      SoundNotificationService.instance = new SoundNotificationService();
    }
    return SoundNotificationService.instance;
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.audioContext) {
      try {
        this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      } catch (e) {
        console.warn('Web Audio API not supported');
        return null;
      }
    }
    return this.audioContext;
  }

  /**
   * Play a beep sound with specified frequency and duration
   */
  private playBeep(frequency: number, duration: number, volume: number = this.volume): Promise<void> {
    return new Promise((resolve) => {
      const ctx = this.getAudioContext();
      if (!ctx || frequency === 0) {
        resolve();
        return;
      }

      // Resume context if suspended (required for autoplay policies)
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';

      // Fade in and out to avoid clicks
      const now = ctx.currentTime;
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(volume, now + 0.01);
      gainNode.gain.linearRampToValueAtTime(0, now + duration / 1000);

      oscillator.start(now);
      oscillator.stop(now + duration / 1000);

      oscillator.onended = () => resolve();
    });
  }

  /**
   * Play a notification sound based on type
   */
  async playSound(type: SoundType): Promise<void> {
    if (!this.enabled || type === 'none') return;

    const config = SOUND_FREQUENCIES[type];
    if (!config || config.pattern.length === 0) return;

    for (let i = 0; i < config.pattern.length; i++) {
      const value = config.pattern[i];
      if (value === 1) {
        await this.playBeep(config.frequency, config.duration);
      } else {
        // Pause between beeps
        await new Promise(resolve => setTimeout(resolve, config.duration * value));
      }
    }
  }

  /**
   * Play activity update sound based on event type
   */
  async playActivitySound(eventType: string, soundType?: SoundType): Promise<void> {
    // Use provided sound type or determine from event type
    const type = soundType || this.getSoundTypeForEvent(eventType);
    await this.playSound(type);
  }

  /**
   * Determine sound type based on event type
   */
  private getSoundTypeForEvent(eventType: string): SoundType {
    switch (eventType) {
      case 'called':
      case 'ready':
        return 'urgent';
      case 'stage_changed':
      case 'position_updated':
        return 'attention';
      case 'completed':
        return 'subtle';
      default:
        return 'subtle';
    }
  }

  /**
   * Enable or disable sound notifications
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (typeof window !== 'undefined') {
      localStorage.setItem('mot_sound_enabled', String(enabled));
    }
  }

  /**
   * Check if sound is enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Set volume (0-1)
   */
  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (typeof window !== 'undefined') {
      localStorage.setItem('mot_sound_volume', String(this.volume));
    }
  }

  /**
   * Get current volume
   */
  getVolume(): number {
    return this.volume;
  }

  /**
   * Test sound playback
   */
  async testSound(type: SoundType = 'attention'): Promise<void> {
    await this.playSound(type);
  }
}

export const soundNotificationService = SoundNotificationService.getInstance();

