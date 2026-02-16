'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  notificationSoundService,
  type NotificationSoundSetting,
  type NotificationEventSound,
  type NotificationSound,
  type CreateNotificationSoundSettingRequest,
  type UpdateNotificationSoundSettingRequest,
  type UpdateEventSoundRequest,
} from '@mot/api-client';

// ============================================
// Query Keys
// ============================================

export const notificationSoundKeys = {
  all: ['notificationSound'] as const,
  settings: (businessId: number) => [...notificationSoundKeys.all, 'settings', businessId] as const,
  eventSounds: (businessId: number) => [...notificationSoundKeys.all, 'eventSounds', businessId] as const,
  library: () => [...notificationSoundKeys.all, 'library'] as const,
};

// ============================================
// Settings Hooks
// ============================================

/**
 * Get all notification sound settings for a business
 */
export function useNotificationSoundSettings(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: notificationSoundKeys.settings(businessId),
    queryFn: () => notificationSoundService.getSettings(businessId),
    enabled: options?.enabled !== false && !!businessId,
  });
}

/**
 * Create a new notification sound setting
 */
export function useCreateNotificationSoundSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateNotificationSoundSettingRequest }) =>
      notificationSoundService.createSetting(businessId, data),
    onSuccess: (_, { businessId }) => {
      queryClient.invalidateQueries({ queryKey: notificationSoundKeys.settings(businessId) });
    },
  });
}

/**
 * Get or create a notification sound setting
 */
export function useGetOrCreateNotificationSoundSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateNotificationSoundSettingRequest }) =>
      notificationSoundService.getOrCreateSetting(businessId, data),
    onSuccess: (_, { businessId }) => {
      queryClient.invalidateQueries({ queryKey: notificationSoundKeys.settings(businessId) });
    },
  });
}

/**
 * Update a notification sound setting
 */
export function useUpdateNotificationSoundSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      data,
    }: {
      businessId: number;
      data: UpdateNotificationSoundSettingRequest;
    }) => notificationSoundService.updateSetting(businessId, data),
    onSuccess: (_, { businessId }) => {
      queryClient.invalidateQueries({ queryKey: notificationSoundKeys.settings(businessId) });
    },
  });
}

// ============================================
// Event Sound Hooks
// ============================================

/**
 * Get event sounds for a business
 */
export function useEventSounds(businessId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: notificationSoundKeys.eventSounds(businessId),
    queryFn: () => notificationSoundService.getEventSounds(businessId),
    enabled: options?.enabled !== false && !!businessId,
  });
}

/**
 * Update an event sound
 */
export function useUpdateEventSound() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      eventType,
      data,
    }: {
      businessId: number;
      eventType: string;
      data: UpdateEventSoundRequest;
    }) => notificationSoundService.updateEventSound(businessId, eventType, data),
    onSuccess: (_, { businessId }) => {
      queryClient.invalidateQueries({ queryKey: notificationSoundKeys.eventSounds(businessId) });
    },
  });
}

// ============================================
// Sound Library Hooks
// ============================================

/**
 * Get sound library (global)
 */
export function useSoundLibrary(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: notificationSoundKeys.library(),
    queryFn: () => notificationSoundService.getSoundLibrary(),
    enabled: options?.enabled !== false,
  });
}

