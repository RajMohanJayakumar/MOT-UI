/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [],
  // Use class-based dark mode with support for data-theme="dark" on <html>
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    // Mobile-first breakpoints (Tailwind default - already mobile-first)
    screens: {
      sm: '640px', // Small devices (landscape phones)
      md: '768px', // Medium devices (tablets)
      lg: '1024px', // Large devices (desktops)
      xl: '1280px', // Extra large devices
      '2xl': '1536px', // 2X Extra large devices
    },
    extend: {
      colors: {
        // Brand palettes
        primary: {
          DEFAULT: 'var(--primary)',
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
        secondary: {
          DEFAULT: '#a855f7',
          50: '#faf5ff',
          100: '#f3e8ff',
          200: '#e9d5ff',
          300: '#d8b4fe',
          400: '#c084fc',
          500: '#a855f7',
          600: '#9333ea',
          700: '#7e22ce',
          800: '#6b21a8',
          900: '#581c87',
          950: '#3b0764',
        },
        success: {
          DEFAULT: 'var(--success)',
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        error: {
          DEFAULT: 'var(--error)',
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
        },

        // Theme-aware semantic tokens (mapped to CSS variables)
        background: 'var(--bg)',
        surface: 'var(--surface)',
        muted: 'var(--muted)',
        text: 'var(--text)',
        'text-muted': 'var(--text-muted)',
        border: 'var(--border)',
        'card-bg': 'var(--card-bg)',
        'card-border': 'var(--card-border)',
        'input-bg': 'var(--input-bg)',
        'input-border': 'var(--input-border)',
        'input-text': 'var(--input-text)',
        'focus-ring': 'var(--focus-ring)',
        'table-row-hover': 'var(--table-row-hover)',
        'success-bg': 'var(--success-bg)',
        'success-text': 'var(--success-text)',
        'warning-bg': 'var(--warning-bg)',
        'warning-text': 'var(--warning-text)',
        'error-bg': 'var(--error-bg)',
        'error-text': 'var(--error-text)',
        'banner-locked-bg': 'var(--banner-locked-bg)',
        'banner-locked-text': 'var(--banner-locked-text)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      spacing: {
        18: '4.5rem',
        88: '22rem',
        112: '28rem',
        128: '32rem',
        // Mobile-friendly touch targets (min 44px)
        touch: '44px',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      // Mobile-friendly minimum sizes
      minHeight: {
        touch: '44px',
        'screen-safe': 'calc(100vh - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
      },
      minWidth: {
        touch: '44px',
      },
      // Safe area insets for mobile devices
      padding: {
        'safe-top': 'env(safe-area-inset-top)',
        'safe-bottom': 'env(safe-area-inset-bottom)',
        'safe-left': 'env(safe-area-inset-left)',
        'safe-right': 'env(safe-area-inset-right)',
      },
    },
  },
  plugins: [],
};

