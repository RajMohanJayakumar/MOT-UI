/**
 * User Preferences Service
 * Handles user-level preferences including theme
 */

import api from './api';

export interface UserPreferences {
  theme_preference: 'light' | 'dark' | 'system';
  language?: string;
  timezone?: string;
}

export interface UpdateThemePreferenceRequest {
  theme_preference: 'light' | 'dark' | 'system';
}

export const userPreferencesApi = {
  /**
   * Get user preferences
   */
  async getPreferences(): Promise<UserPreferences> {
    const response = await api.get<UserPreferences>('/user/preferences');
    return response.data;
  },

  /**
   * Update theme preference
   */
  async updateThemePreference(
    themePreference: 'light' | 'dark' | 'system'
  ): Promise<{ message: string; theme_preference: string }> {
    const response = await api.patch<{ message: string; theme_preference: string }>(
      '/user/preferences/theme',
      { theme_preference: themePreference }
    );
    return response.data;
  },
};

