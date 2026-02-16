/**
 * Theme Switcher Component
 * Premium UI theme toggle with smooth transitions
 */

'use client';

import { useTheme } from '../providers/ThemeProvider';
import { Sun, Moon, Monitor } from 'lucide-react';

interface ThemeSwitcherProps {
  variant?: 'icon' | 'dropdown' | 'toggle';
  className?: string;
}

export function ThemeSwitcher({ variant = 'icon', className = '' }: ThemeSwitcherProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();

  if (variant === 'toggle') {
    return (
      <button
        onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
        className={`relative inline-flex items-center justify-center p-2 rounded-xl bg-surface/50 hover:bg-surface/50 border border-border/50 transition-all duration-300 ${className}`}
        data-testid="theme-toggle"
        aria-label="Toggle theme"
      >
        {resolvedTheme === 'dark' ? (
          <Moon className="h-5 w-5 text-blue-400" />
        ) : (
          <Sun className="h-5 w-5 text-amber-500" />
        )}
      </button>
    );
  }

  if (variant === 'dropdown') {
    return (
      <div className={`relative inline-block ${className}`}>
        <select
          value={theme}
          onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}
          className="px-4 py-2 bg-surface/50 border border-border/50 rounded-xl text-text focus:outline-none focus:ring-2 focus:ring-primary transition-all appearance-none pr-10"
          data-testid="theme-dropdown"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="system">System</option>
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
          {theme === 'light' && <Sun className="h-4 w-4 text-amber-500" />}
          {theme === 'dark' && <Moon className="h-4 w-4 text-blue-400" />}
          {theme === 'system' && <Monitor className="h-4 w-4 text-text-muted" />}
        </div>
      </div>
    );
  }

  // Default: icon variant with 3-way toggle
  return (
    <div className={`flex items-center gap-1 p-1 bg-surface/50 border border-border/50 rounded-xl ${className}`} data-testid="theme-switcher">
      <button
        onClick={() => setTheme('light')}
        className={`p-2 rounded-lg transition-all duration-300 ${
          theme === 'light'
            ? 'bg-amber-500/20 text-amber-500'
            : 'text-text-muted hover:text-amber-500 hover:bg-input-bg/50'
        }`}
        data-testid="theme-light"
        aria-label="Light theme"
      >
        <Sun className="h-4 w-4" />
      </button>
      <button
        onClick={() => setTheme('dark')}
        className={`p-2 rounded-lg transition-all duration-300 ${
          theme === 'dark'
            ? 'bg-blue-500/20 text-blue-400'
            : 'text-text-muted hover:text-blue-400 hover:bg-input-bg/50'
        }`}
        data-testid="theme-dark"
        aria-label="Dark theme"
      >
        <Moon className="h-4 w-4" />
      </button>
      <button
        onClick={() => setTheme('system')}
        className={`p-2 rounded-lg transition-all duration-300 ${
          theme === 'system'
            ? 'bg-muted/20 text-text-muted'
            : 'text-text-muted hover:text-text-muted hover:bg-input-bg/50'
        }`}
        data-testid="theme-system"
        aria-label="System theme"
      >
        <Monitor className="h-4 w-4" />
      </button>
    </div>
  );
}

/**
 * Compact Theme Toggle (for mobile/small spaces)
 */
export function CompactThemeToggle({ className = '' }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className={`p-2 rounded-xl bg-surface/50 hover:bg-surface/50 border border-border/50 transition-all duration-300 ${className}`}
      data-testid="compact-theme-toggle"
      aria-label="Toggle theme"
    >
      {resolvedTheme === 'dark' ? (
        <Sun className="h-5 w-5 text-amber-500" />
      ) : (
        <Moon className="h-5 w-5 text-blue-400" />
      )}
    </button>
  );
}

