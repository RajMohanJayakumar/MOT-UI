/**
 * Native Auth Storage Adapter
 *
 * Uses AsyncStorage for token storage on mobile devices.
 * Note: For production, consider using react-native-keychain for secure token storage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_STORAGE_KEY = 'mot-auth';
const TOKENS_KEY = 'mot-tokens';

export interface NativeAuthStorage {
  // Secure storage for tokens
  getTokens(): Promise<{ access_token: string; refresh_token: string } | null>;
  setTokens(tokens: { access_token: string; refresh_token: string }): Promise<void>;
  clearTokens(): Promise<void>;

  // Regular storage for auth state
  getAuthState(): Promise<any | null>;
  setAuthState(state: any): Promise<void>;
  clearAuthState(): Promise<void>;

  // Clear all
  clearAll(): Promise<void>;
}

/**
 * Storage implementation using AsyncStorage
 * Note: For production with sensitive data, consider react-native-keychain
 */
export const nativeAuthStorage: NativeAuthStorage = {
  // Token storage
  async getTokens() {
    try {
      const tokensJson = await AsyncStorage.getItem(TOKENS_KEY);
      if (!tokensJson) return null;
      return JSON.parse(tokensJson);
    } catch (error) {
      console.error('[NativeAuthStorage] Error getting tokens:', error);
      return null;
    }
  },

  async setTokens(tokens) {
    try {
      await AsyncStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
    } catch (error) {
      console.error('[NativeAuthStorage] Error setting tokens:', error);
      throw error;
    }
  },

  async clearTokens() {
    try {
      await AsyncStorage.removeItem(TOKENS_KEY);
    } catch (error) {
      console.error('[NativeAuthStorage] Error clearing tokens:', error);
    }
  },

  // Auth state storage (AsyncStorage - for user data, roles, etc.)
  async getAuthState() {
    try {
      const stateJson = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
      if (!stateJson) return null;
      return JSON.parse(stateJson);
    } catch (error) {
      console.error('[NativeAuthStorage] Error getting auth state:', error);
      return null;
    }
  },

  async setAuthState(state) {
    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error('[NativeAuthStorage] Error setting auth state:', error);
      throw error;
    }
  },

  async clearAuthState() {
    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (error) {
      console.error('[NativeAuthStorage] Error clearing auth state:', error);
    }
  },

  // Clear all auth data
  async clearAll() {
    await Promise.all([
      this.clearTokens(),
      this.clearAuthState(),
    ]);
  },
};

/**
 * Custom Zustand storage adapter for React Native
 * This allows Zustand persist middleware to work with AsyncStorage
 */
export const createZustandNativeStorage = () => ({
  getItem: async (name: string): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem(name);
    } catch (error) {
      console.error('[ZustandNativeStorage] Error getting item:', error);
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(name, value);
    } catch (error) {
      console.error('[ZustandNativeStorage] Error setting item:', error);
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(name);
    } catch (error) {
      console.error('[ZustandNativeStorage] Error removing item:', error);
    }
  },
});

export default nativeAuthStorage;

