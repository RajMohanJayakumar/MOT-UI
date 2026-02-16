// Auth utility functions
export const isAuthenticated = () => {
  if (typeof window === 'undefined') return false;
  const auth = localStorage.getItem('mot-auth');
  if (!auth) return false;
  try {
    const { state } = JSON.parse(auth);
    return state?.isAuthenticated || false;
  } catch {
    return false;
  }
};

export const getActiveRole = () => {
  if (typeof window === 'undefined') return null;
  const auth = localStorage.getItem('mot-auth');
  if (!auth) return null;
  try {
    const { state } = JSON.parse(auth);
    return state?.activeRole || null;
  } catch {
    return null;
  }
};

// Export API client utilities
export * from './api-client';

