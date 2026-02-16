/**
 * @mot/canvas
 * A reusable, domain-agnostic canvas editor package with full mobile/touch support
 *
 * @example
 * ```tsx
 * import { CanvasEditor } from '@mot/canvas';
 *
 * function MyEditor() {
 *   return (
 *     <CanvasEditor
 *       width={1200}
 *       height={800}
 *       onObjectsChange={(objects) => console.log('Objects changed:', objects)}
 *     />
 *   );
 * }
 * ```
 */

// Core exports (types, defaults, reducer)
export * from './core';

// Utility exports
export * from './utils';

// React exports (components and hooks)
export * from './react';

