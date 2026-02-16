/**
 * Keyboard Utilities
 * Cross-platform keyboard detection and shortcut handling for Windows and Mac
 */

// ============================================
// Platform Detection
// ============================================

/**
 * Detect if user is on Mac
 */
export const isMac = (): boolean => {
  if (typeof window === 'undefined') return false;
  return /Mac|iPod|iPhone|iPad/.test(navigator.platform);
};

/**
 * Detect if user is on Windows
 */
export const isWindows = (): boolean => {
  if (typeof window === 'undefined') return false;
  return /Win/.test(navigator.platform);
};

/**
 * Get the modifier key name for the current platform
 */
export const getModifierKey = (): 'Cmd' | 'Ctrl' => {
  return isMac() ? 'Cmd' : 'Ctrl';
};

/**
 * Get the modifier key symbol for the current platform
 */
export const getModifierSymbol = (): '⌘' | 'Ctrl' => {
  return isMac() ? '⌘' : 'Ctrl';
};

// ============================================
// Key Code Mappings
// ============================================

export const KEY_CODES = {
  ENTER: 'Enter',
  ESCAPE: 'Escape',
  SPACE: ' ',
  TAB: 'Tab',
  BACKSPACE: 'Backspace',
  DELETE: 'Delete',
  ARROW_UP: 'ArrowUp',
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  HOME: 'Home',
  END: 'End',
  PAGE_UP: 'PageUp',
  PAGE_DOWN: 'PageDown',
} as const;

// ============================================
// Modifier Keys
// ============================================

export interface ModifierKeys {
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean; // Command key on Mac
}

/**
 * Check if the correct modifier key is pressed based on platform
 * On Mac: checks metaKey (Cmd)
 * On Windows/Linux: checks ctrlKey
 */
export const isModifierPressed = (event: KeyboardEvent | React.KeyboardEvent): boolean => {
  return isMac() ? event.metaKey : event.ctrlKey;
};

/**
 * Check if event matches the specified modifiers
 */
export const matchesModifiers = (
  event: KeyboardEvent | React.KeyboardEvent,
  modifiers: ModifierKeys
): boolean => {
  const ctrl = modifiers.ctrl ?? false;
  const shift = modifiers.shift ?? false;
  const alt = modifiers.alt ?? false;
  const meta = modifiers.meta ?? false;

  // On Mac, treat ctrl as meta (Cmd key)
  const expectedCtrl = isMac() ? meta : ctrl;
  const actualCtrl = isMac() ? event.metaKey : event.ctrlKey;

  return (
    actualCtrl === expectedCtrl &&
    event.shiftKey === shift &&
    event.altKey === alt
  );
};

// ============================================
// Shortcut Definition
// ============================================

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
  description?: string;
  preventDefault?: boolean;
  stopPropagation?: boolean;
}

/**
 * Parse a shortcut string like "Ctrl+S" or "Cmd+Shift+K"
 */
export const parseShortcut = (shortcut: string): KeyboardShortcut => {
  const parts = shortcut.split('+').map(p => p.trim());
  const key = parts[parts.length - 1];
  
  const modifiers: ModifierKeys = {
    ctrl: parts.includes('Ctrl'),
    shift: parts.includes('Shift'),
    alt: parts.includes('Alt'),
    meta: parts.includes('Cmd') || parts.includes('Meta'),
  };

  return {
    key,
    ...modifiers,
    preventDefault: true,
    stopPropagation: false,
  };
};

/**
 * Format a shortcut for display based on platform
 */
export const formatShortcut = (shortcut: KeyboardShortcut | string): string => {
  const parsed = typeof shortcut === 'string' ? parseShortcut(shortcut) : shortcut;
  const parts: string[] = [];

  // Add modifiers in standard order
  if (parsed.ctrl || parsed.meta) {
    parts.push(getModifierSymbol());
  }
  if (parsed.shift) {
    parts.push('⇧');
  }
  if (parsed.alt) {
    parts.push(isMac() ? '⌥' : 'Alt');
  }

  // Add the key
  parts.push(parsed.key.toUpperCase());

  return parts.join(isMac() ? '' : '+');
};

/**
 * Check if keyboard event matches a shortcut
 */
export const matchesShortcut = (
  event: KeyboardEvent | React.KeyboardEvent,
  shortcut: KeyboardShortcut | string
): boolean => {
  const parsed = typeof shortcut === 'string' ? parseShortcut(shortcut) : shortcut;
  
  // Check if key matches (case-insensitive)
  const keyMatches = event.key.toLowerCase() === parsed.key.toLowerCase();
  if (!keyMatches) return false;

  // Check modifiers
  return matchesModifiers(event, {
    ctrl: parsed.ctrl,
    shift: parsed.shift,
    alt: parsed.alt,
    meta: parsed.meta,
  });
};

// ============================================
// Common Shortcuts
// ============================================

export const COMMON_SHORTCUTS = {
  // File operations
  SAVE: { key: 's', ctrl: true, description: 'Save' },
  SAVE_AS: { key: 's', ctrl: true, shift: true, description: 'Save As' },
  OPEN: { key: 'o', ctrl: true, description: 'Open' },
  NEW: { key: 'n', ctrl: true, description: 'New' },
  CLOSE: { key: 'w', ctrl: true, description: 'Close' },
  PRINT: { key: 'p', ctrl: true, description: 'Print' },

  // Edit operations
  UNDO: { key: 'z', ctrl: true, description: 'Undo' },
  REDO: { key: 'y', ctrl: true, description: 'Redo' },
  CUT: { key: 'x', ctrl: true, description: 'Cut' },
  COPY: { key: 'c', ctrl: true, description: 'Copy' },
  PASTE: { key: 'v', ctrl: true, description: 'Paste' },
  SELECT_ALL: { key: 'a', ctrl: true, description: 'Select All' },
  FIND: { key: 'f', ctrl: true, description: 'Find' },
  REPLACE: { key: 'h', ctrl: true, description: 'Replace' },

  // Navigation
  REFRESH: { key: 'r', ctrl: true, description: 'Refresh' },
  GO_BACK: { key: '[', ctrl: true, description: 'Go Back' },
  GO_FORWARD: { key: ']', ctrl: true, description: 'Go Forward' },
  HOME: { key: 'Home', description: 'Go to Top' },
  END: { key: 'End', description: 'Go to Bottom' },

  // UI operations
  TOGGLE_SIDEBAR: { key: 'b', ctrl: true, description: 'Toggle Sidebar' },
  TOGGLE_FULLSCREEN: { key: 'f', ctrl: true, shift: true, description: 'Toggle Fullscreen' },
  ZOOM_IN: { key: '+', ctrl: true, description: 'Zoom In' },
  ZOOM_OUT: { key: '-', ctrl: true, description: 'Zoom Out' },
  ZOOM_RESET: { key: '0', ctrl: true, description: 'Reset Zoom' },

  // Application specific
  SEARCH: { key: 'k', ctrl: true, description: 'Search' },
  COMMAND_PALETTE: { key: 'p', ctrl: true, shift: true, description: 'Command Palette' },
  SETTINGS: { key: ',', ctrl: true, description: 'Settings' },
  HELP: { key: '?', shift: true, description: 'Help' },
  ESCAPE: { key: 'Escape', description: 'Cancel/Close' },
} as const;

// ============================================
// Utility Functions
// ============================================

/**
 * Prevent default browser shortcuts
 */
export const preventDefaultShortcuts = (
  event: KeyboardEvent | React.KeyboardEvent,
  shortcuts: (KeyboardShortcut | string)[]
): boolean => {
  for (const shortcut of shortcuts) {
    if (matchesShortcut(event, shortcut)) {
      event.preventDefault();
      if (typeof shortcut !== 'string' && shortcut.stopPropagation) {
        event.stopPropagation();
      }
      return true;
    }
  }
  return false;
};

/**
 * Check if element is an input field
 */
export const isInputElement = (element: Element | null): boolean => {
  if (!element) return false;
  const tagName = element.tagName.toLowerCase();
  return (
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select' ||
    element.getAttribute('contenteditable') === 'true'
  );
};

/**
 * Check if shortcuts should be disabled (e.g., when typing in input)
 */
export const shouldDisableShortcuts = (event: KeyboardEvent | React.KeyboardEvent): boolean => {
  return isInputElement(event.target as Element);
};

