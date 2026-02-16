/**
 * API Client with automatic 401 handling and auto-logout
 * 
 * This client wraps fetch() and automatically logs out users when:
 * - User is deleted from database
 * - User account is deactivated
 * - JWT token is invalid or expired
 * 
 * Usage:
 * import { apiClient } from '@mot/auth/utils/api-client';
 * const response = await apiClient('/api/endpoint', { method: 'POST', body: JSON.stringify(data) });
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8080/motapp/v1';

/**
 * Enhanced fetch client with automatic 401 error handling
 * 
 * @param url - API endpoint (can be relative or absolute)
 * @param options - Fetch options (method, headers, body, etc.)
 * @returns Promise<Response>
 * @throws Error if request fails (except 401, which triggers auto-logout)
 */
export async function apiClient(url: string, options: RequestInit = {}): Promise<Response> {
  // Build full URL
  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
  
  // Ensure credentials are included to send httpOnly cookies
  const fetchOptions: RequestInit = {
    ...options,
    credentials: 'include',
  };
  
	  const response = await fetch(fullUrl, fetchOptions);
	  
	  // CRITICAL: Auto-logout on 401 Unauthorized
	  // This happens when:
	  // - User is deleted from database
	  // - User account is deactivated (is_active = false)
	  // - JWT token is invalid or expired
	  if (response.status === 401) {
	    console.warn('[apiClient] 401 Unauthorized - Auto-logout triggered');
	    
	    // Dynamically import to avoid circular dependencies
	    const { useAuthStore } = await import('../store/auth.store');
	    
	    // Clear auth state (localStorage will be cleared automatically by Zustand persist)
	    useAuthStore.getState().clearAuth();
	    
	    // Redirect to login page
	    if (typeof window !== 'undefined') {
	      window.location.href = '/auth/login';
	    }
	    
	    throw new Error('Unauthorized - User logged out automatically');
	  }
	  
	  return response;
}

/**
 * Helper function to make GET requests
 */
export async function apiGet(url: string, options: RequestInit = {}): Promise<Response> {
  return apiClient(url, { ...options, method: 'GET' });
}

/**
 * Helper function to make POST requests
 */
export async function apiPost(url: string, body?: any, options: RequestInit = {}): Promise<Response> {
  return apiClient(url, {
    ...options,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Helper function to make PUT requests
 */
export async function apiPut(url: string, body?: any, options: RequestInit = {}): Promise<Response> {
  return apiClient(url, {
    ...options,
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Helper function to make DELETE requests
 */
export async function apiDelete(url: string, options: RequestInit = {}): Promise<Response> {
  return apiClient(url, { ...options, method: 'DELETE' });
}

/**
 * Helper function to make PATCH requests
 */
export async function apiPatch(url: string, body?: any, options: RequestInit = {}): Promise<Response> {
  return apiClient(url, {
    ...options,
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

