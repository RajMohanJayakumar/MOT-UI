/**
 * Centralized authentication utility
 * Handles cookie-based authentication with httpOnly cookies
 * Tokens are stored in httpOnly cookies by the backend for security
 */

const USER_KEY = 'mot_user';

/**
 * Get the authentication token
 * Note: With httpOnly cookies, we cannot access the token directly from JavaScript
 * The token is automatically sent with requests via cookies
 * @returns null (tokens are in httpOnly cookies, not accessible via JS)
 */
export const getAuthToken = (): string | null => {
  console.warn('[Auth] Tokens are stored in httpOnly cookies and cannot be accessed via JavaScript');
  return null;
};

/**
 * Get the refresh token
 * Note: With httpOnly cookies, we cannot access the refresh token directly
 * @returns null (tokens are in httpOnly cookies, not accessible via JS)
 */
export const getRefreshToken = (): string | null => {
  console.warn('[Auth] Refresh token is stored in httpOnly cookie and cannot be accessed via JavaScript');
  return null;
};

/**
 * Set the authentication token
 * Note: Tokens are set by the backend as httpOnly cookies
 * This function is kept for backward compatibility but does nothing
 * @param _token The token (ignored, as backend sets the cookie)
 */
export const setAuthToken = (_token: string): void => {
  console.warn('[Auth] Token is managed by backend via httpOnly cookies');
  // No-op: Backend sets the cookie
};

/**
 * Set the refresh token
 * Note: Refresh token is set by the backend as httpOnly cookie
 * This function is kept for backward compatibility but does nothing
 * @param _refreshToken The refresh token (ignored)
 */
export const setRefreshToken = (_refreshToken: string): void => {
  console.warn('[Auth] Refresh token is managed by backend via httpOnly cookies');
  // No-op: Backend sets the cookie
};

/**
 * Remove all authentication data
 * Note: Cookies are cleared by calling the logout endpoint
 * This only clears local user data
 */
export const clearAuthData = (): void => {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem(USER_KEY);
  console.warn('[Auth] Local auth data cleared (cookies cleared by backend)');
};

/**
 * Get user data from localStorage
 * @returns The user object or null if not found
 */
export const getStoredUser = (): any | null => {
  if (typeof window === 'undefined') {
    return null;
  }
  
  const userStr = localStorage.getItem(USER_KEY);
  if (!userStr) {
    return null;
  }
  
  try {
    return JSON.parse(userStr);
  } catch (e) {
    console.error('[Auth] Failed to parse stored user:', e);
    return null;
  }
};

/**
 * Set user data in localStorage
 * @param user The user object to store
 */
export const setStoredUser = (user: any): void => {
  if (typeof window === 'undefined') {
    return;
  }
  
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

/**
 * Check if user is authenticated
 * With httpOnly cookies, we check if user data exists locally
 * For definitive auth check, use checkAuthWithCookie from cookies.ts
 * @returns true if user data exists locally
 */
export const isAuthenticated = (): boolean => {
  return !!getStoredUser();
};

/**
 * Get authorization headers for API requests
 * Note: With httpOnly cookies, no Authorization header is needed
 * Cookies are sent automatically with credentials: 'include'
 * @returns Headers object (no Authorization header needed)
 */
export const getAuthHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // No Authorization header needed - cookies are sent automatically
  console.warn('[Auth] Using cookie-based authentication');

  return headers;
};

