"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (_theme: Theme) => void;
  toggleTheme: () => void;
  isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'mot-theme-preference';

// Helper to sync theme with backend
async function syncThemeWithBackend(theme: Theme): Promise<void> {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      // User not authenticated, skip backend sync
      return;
    }

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/user/preferences/theme`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ theme_preference: theme }),
    });

    if (!response.ok) {
      console.warn('Failed to sync theme with backend:', response.statusText);
    }
  } catch (error) {
    // Silently fail - theme is still saved locally
    console.warn('Failed to sync theme with backend:', error);
  }
}

// Helper to fetch theme from backend
async function fetchThemeFromBackend(): Promise<Theme | null> {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      return null;
    }

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/user/preferences`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    if (data.data && data.data.theme_preference) {
      return data.data.theme_preference as Theme;
    }
    return null;
  } catch (error) {
    console.warn('Failed to fetch theme from backend:', error);
    return null;
  }
}

// Script to prevent flash of wrong theme - injected in layout
export const themeScript = `
(function() {
  try {
    const theme = localStorage.getItem('${THEME_STORAGE_KEY}') || 'system';
    const getSystemTheme = () => window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const resolvedTheme = theme === 'system' ? getSystemTheme() : theme;

    document.documentElement.setAttribute('data-theme', resolvedTheme);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(resolvedTheme);
  } catch (e) {}
})();
`;

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('system');
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('dark');
  const [isLoading, setIsLoading] = useState(true);

  // Get system preference
  const getSystemTheme = useCallback((): ResolvedTheme => {
    if (typeof window === 'undefined') return 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }, []);

  // Resolve theme based on preference
  const resolveTheme = useCallback((themePreference: Theme): ResolvedTheme => {
    if (themePreference === 'system') {
      return getSystemTheme();
    }
    return themePreference;
  }, [getSystemTheme]);

  // Apply theme to document
  const applyTheme = useCallback((resolved: ResolvedTheme) => {
    const root = document.documentElement;

    // Set data-theme attribute for CSS variables
    root.setAttribute('data-theme', resolved);

    // Set class for Tailwind dark mode
    root.classList.remove('light', 'dark');
    root.classList.add(resolved);

    // Update meta theme-color for mobile browsers
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute(
        'content',
        resolved === 'dark' ? '#0F172A' : '#F8FAFC'
      );
    }
  }, []);

  // Initialize theme from backend or localStorage
  useEffect(() => {
    const initializeTheme = async () => {
      try {
        // Try to get theme from backend first (for authenticated users)
        const backendTheme = await fetchThemeFromBackend();

        if (backendTheme && ['light', 'dark', 'system'].includes(backendTheme)) {
          setThemeState(backendTheme);
          const resolved = resolveTheme(backendTheme);
          setResolvedTheme(resolved);
          applyTheme(resolved);
          // Sync to localStorage
          localStorage.setItem(THEME_STORAGE_KEY, backendTheme);
          setIsLoading(false);
          return;
        }

        // Fall back to localStorage
        const storedTheme = localStorage.getItem(THEME_STORAGE_KEY) as Theme | null;

        if (storedTheme && ['light', 'dark', 'system'].includes(storedTheme)) {
          setThemeState(storedTheme);
          const resolved = resolveTheme(storedTheme);
          setResolvedTheme(resolved);
          applyTheme(resolved);
        } else {
          // Default to system
          setThemeState('system');
          const resolved = getSystemTheme();
          setResolvedTheme(resolved);
          applyTheme(resolved);
        }
      } catch (error) {
        console.error('Failed to load theme:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeTheme();
  }, [resolveTheme, getSystemTheme, applyTheme]);

  // Listen to system theme changes
  useEffect(() => {
    if (theme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      const newResolved = e.matches ? 'dark' : 'light';
      setResolvedTheme(newResolved);
      applyTheme(newResolved);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme, applyTheme]);

  // Set theme and persist
  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
    const resolved = resolveTheme(newTheme);
    setResolvedTheme(resolved);
    applyTheme(resolved);

    try {
      // Save to localStorage immediately
      localStorage.setItem(THEME_STORAGE_KEY, newTheme);

      // Sync to backend (fire and forget for authenticated users)
      syncThemeWithBackend(newTheme).catch(() => {
        // Silently fail if user is not authenticated or API error
        // Theme will be saved locally only
      });
    } catch (error) {
      console.error('Failed to save theme preference:', error);
    }
  }, [resolveTheme, applyTheme]);

  // Toggle between light and dark
  const toggleTheme = useCallback(() => {
    const newTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  }, [resolvedTheme, setTheme]);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme, isLoading }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

