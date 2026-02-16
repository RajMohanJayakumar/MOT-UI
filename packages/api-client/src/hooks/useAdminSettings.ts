/**
 * Admin Settings Hooks
 * 
 * React Query hooks for admin settings management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../services/admin.service';

/**
 * Hook to fetch platform settings
 */
export function useAdminPlatformSettings() {
  return useQuery({
    queryKey: ['admin-platform-settings'],
    queryFn: () => adminService.getPlatformSettings(),
    staleTime: 300000, // 5 minutes
  });
}

/**
 * Hook to fetch specific setting by key
 */
export function useAdminSetting(key: string) {
  return useQuery({
    queryKey: ['admin-setting', key],
    queryFn: () => adminService.getSetting(key),
    staleTime: 300000, // 5 minutes
    enabled: !!key,
  });
}

/**
 * Hook to update platform settings
 */
export function useUpdatePlatformSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (settings: any) => adminService.updatePlatformSettings(settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-platform-settings'] });
    },
  });
}

/**
 * Hook to update specific setting
 */
export function useUpdateSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: any }) => 
      adminService.updateSetting(key, value),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-setting', variables.key] });
      queryClient.invalidateQueries({ queryKey: ['admin-platform-settings'] });
    },
  });
}

