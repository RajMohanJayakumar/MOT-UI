'use client';

import { useState } from 'react';
import { cn } from '../../utils/responsive';

export interface AvatarImageProps {
  /** Image URL */
  src?: string | null;
  /** Name for fallback gradient and initials */
  name: string;
  /** Size variant */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  /** Shape */
  shape?: 'square' | 'circle';
  /** Custom className */
  className?: string;
  /** Alt text */
  alt?: string;
}

/**
 * Generate a consistent gradient based on a string (name)
 * Uses a hash function to generate consistent colors
 */
function generateGradient(str: string): string {
  // Hash function to generate consistent number from string
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
    hash = hash & hash; // Convert to 32bit integer
  }

  // Generate two hue values from hash
  const hue1 = Math.abs(hash % 360);
  const hue2 = Math.abs((hash * 2) % 360);

  // Create gradient with good saturation and lightness
  return `linear-gradient(135deg, hsl(${hue1}, 70%, 60%), hsl(${hue2}, 70%, 50%))`;
}

/**
 * Extract initials from name
 */
function getInitials(name: string): string {
  if (!name) return '?';
  
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const sizeClasses = {
  xs: 'h-6 w-6 text-xs',
  sm: 'h-8 w-8 text-sm',
  md: 'h-10 w-10 text-base',
  lg: 'h-12 w-12 text-lg',
  xl: 'h-16 w-16 text-xl',
  '2xl': 'h-24 w-24 text-2xl',
};

export function AvatarImage({
  src,
  name,
  size = 'md',
  shape = 'circle',
  className,
  alt,
}: AvatarImageProps) {
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const showFallback = !src || imageError;
  const gradient = generateGradient(name);
  const initials = getInitials(name);
  const roundedClass = shape === 'circle' ? 'rounded-full' : 'rounded-lg';

  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center overflow-hidden font-semibold text-white',
        sizeClasses[size],
        roundedClass,
        className
      )}
      style={showFallback ? { background: gradient } : undefined}
    >
      {/* Image */}
      {src && !imageError && (
        <img
          src={src}
          alt={alt || name}
          onError={() => setImageError(true)}
          onLoad={() => setImageLoaded(true)}
          className={cn(
            'w-full h-full object-cover transition-opacity duration-300',
            imageLoaded ? 'opacity-100' : 'opacity-0'
          )}
        />
      )}

      {/* Fallback Initials */}
      {showFallback && (
        <span className="select-none">{initials}</span>
      )}
    </div>
  );
}

