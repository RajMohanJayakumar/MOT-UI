/**
 * Storage Configuration for React Native
 *
 * This file marks the environment as React Native so the auth store
 * will skip zustand persistence (which requires localStorage).
 *
 * In React Native, NativeAuthProvider handles its own persistence
 * using SecureStore for tokens.
 *
 * Import this at the very top of your root layout:
 * import '../lib/configure-storage';
 */

import { setReactNativeEnvironment } from '@mot/auth';

// Mark this as a React Native environment
// This tells the auth store to skip zustand persistence middleware
// The NativeAuthProvider will handle hydration from SecureStore instead
setReactNativeEnvironment(true);

console.log('[configure-storage] React Native environment configured - zustand persistence disabled');

