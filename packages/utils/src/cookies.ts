/**
 * Cookie utility functions
 * Helper functions to read cookies on the client-side
 * Note: httpOnly cookies cannot be accessed via JavaScript
 * These functions are for reading non-httpOnly cookies only
 */

/**
 * Get a cookie value by name
 * @param name Cookie name
 * @returns Cookie value or null if not found
 */
export function getCookie(name: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  
  if (parts.length === 2) {
    const cookieValue = parts.pop()?.split(';').shift();
    return cookieValue || null;
  }
  
  return null;
}

/**
 * Set a cookie
 * @param name Cookie name
 * @param value Cookie value
 * @param days Days until expiration (optional)
 * @param path Cookie path (default: '/')
 */
export function setCookie(
  name: string,
  value: string,
  days?: number,
  path: string = '/'
): void {
  if (typeof window === 'undefined') {
    return;
  }

  let expires = '';
  if (days) {
    const date = new Date();
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
    expires = `; expires=${date.toUTCString()}`;
  }

  document.cookie = `${name}=${value}${expires}; path=${path}`;
}

/**
 * Delete a cookie
 * @param name Cookie name
 * @param path Cookie path (default: '/')
 */
export function deleteCookie(name: string, path: string = '/'): void {
  if (typeof window === 'undefined') {
    return;
  }

  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path}`;
}

/**
 * Check if a cookie exists
 * @param name Cookie name
 * @returns true if cookie exists, false otherwise
 */
export function hasCookie(name: string): boolean {
  return getCookie(name) !== null;
}

/**
 * Get all cookies as an object
 * @returns Object with cookie names as keys and values
 */
export function getAllCookies(): Record<string, string> {
  if (typeof window === 'undefined') {
    return {};
  }

  const cookies: Record<string, string> = {};
  const cookieStrings = document.cookie.split(';');

  for (const cookie of cookieStrings) {
    const [name, value] = cookie.trim().split('=');
    if (name && value) {
      cookies[name] = value;
    }
  }

  return cookies;
}

/**
 * Check if access_token cookie exists
 * Note: This won't work for httpOnly cookies set by the backend
 * This is just a helper for checking non-httpOnly cookies
 * @returns true if access_token cookie exists (non-httpOnly only)
 */
export function hasAccessToken(): boolean {
  return hasCookie('access_token');
}

/**
 * Check if user is authenticated by making a request to the backend
 * This is the proper way to check auth with httpOnly cookies
 * @returns Promise<boolean> true if authenticated
 */
export async function checkAuthWithCookie(): Promise<boolean> {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1'}/auth/me`,
      {
        method: 'GET',
        credentials: 'include', // Important: sends cookies with request
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    return response.ok;
  } catch (error) {
    console.error('[Cookies] Error checking auth:', error);
    return false;
  }
}

