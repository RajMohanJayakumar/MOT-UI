'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { cn } from '../../utils/responsive';

export interface MediaUploadProps {
  /** Current image URL */
  value?: string | null;
  /** Callback when file is selected */
	  onChange?: (_file: File) => void;
  /** Callback when upload completes */
	  onUploadComplete?: (_url: string) => void;
  /** Callback when image is removed */
  onRemove?: () => void;
  /** Upload progress (0-100) */
  progress?: number;
  /** Whether upload is in progress */
  isUploading?: boolean;
  /** Accepted file types */
  accept?: string;
  /** Maximum file size in MB */
  maxSizeMB?: number;
  /** Compact mode (smaller size) */
  compact?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Error message */
  error?: string;
  /** Placeholder text */
  placeholder?: string;
  /** Show gradient fallback when no image */
  fallbackGradient?: string;
  /** Fallback text (e.g., initials) */
  fallbackText?: string;
  /** Shape: square or circle */
  shape?: 'square' | 'circle';
  /** Custom className */
  className?: string;
}

export function MediaUpload({
  value,
  onChange,
  onUploadComplete: _onUploadComplete,
  onRemove,
  progress = 0,
  isUploading = false,
  accept = 'image/*',
  maxSizeMB = 10,
  compact = false,
  disabled = false,
  error,
  placeholder = 'Click or drag to upload',
  fallbackGradient,
  fallbackText,
  shape = 'square',
  className,
}: MediaUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(value || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync preview with value prop when it changes
  useEffect(() => {
    setPreview(value || null);
  }, [value]);

  const handleFileSelect = useCallback(
    (file: File) => {
      // Validate file size
      if (file.size > maxSizeMB * 1024 * 1024) {
        alert(`File size must be less than ${maxSizeMB}MB`);
        return;
      }

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);

      // Call onChange callback
      onChange?.(file);
    },
    [maxSizeMB, onChange]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      if (disabled || isUploading) return;

      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0 && files[0].type.startsWith('image/')) {
        handleFileSelect(files[0]);
      }
    },
    [disabled, isUploading, handleFileSelect]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleClick = useCallback(() => {
    if (!disabled && !isUploading) {
      fileInputRef.current?.click();
    }
  }, [disabled, isUploading]);

  const handleRemove = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setPreview(null);
      onRemove?.();
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [onRemove]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        handleFileSelect(files[0]);
      }
    },
    [handleFileSelect]
  );

  const size = compact ? 'h-24 w-24' : 'h-32 w-32';
  const roundedClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';

  return (
    <div className={cn('relative inline-block', className)}>
      <div
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          size,
          roundedClass,
          'border-2 border-dashed transition-all duration-200 cursor-pointer overflow-hidden',
          'hover:border-primary-500 hover:shadow-lg',
          isDragging && 'border-primary-500 bg-primary-50 scale-105',
          disabled && 'opacity-50 cursor-not-allowed',
          error && 'border-red-500',
          !preview && !fallbackGradient && 'bg-gray-50'
        )}
      >
        {/* Preview Image */}
        {preview && (
          <img
            src={preview}
            alt="Preview"
            className="w-full h-full object-cover"
          />
        )}

        {/* Fallback Gradient */}
        {!preview && fallbackGradient && (
          <div
            className="w-full h-full flex items-center justify-center text-white font-bold text-2xl"
            style={{ background: fallbackGradient }}
          >
            {fallbackText}
          </div>
        )}

        {/* Upload Placeholder */}
        {!preview && !fallbackGradient && (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4">
            <ImageIcon className="w-8 h-8 text-gray-400" />
            {!compact && (
              <p className="text-xs text-gray-500 text-center">{placeholder}</p>
            )}
          </div>
        )}

        {/* Upload Progress Overlay */}
        {isUploading && (
          <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-8 h-8 text-white animate-spin" />
            {progress > 0 && (
              <div className="w-3/4 bg-gray-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary-500 h-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Remove Button */}
        {preview && !isUploading && !disabled && (
          <button
            onClick={handleRemove}
            className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
            aria-label="Remove image"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Drag Overlay */}
        {isDragging && (
          <div className="absolute inset-0 bg-primary-500/20 flex items-center justify-center">
            <Upload className="w-12 h-12 text-primary-600" />
          </div>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileInputChange}
        className="hidden"
        disabled={disabled || isUploading}
      />

      {/* Error Message */}
      {error && (
        <p className="mt-1 text-xs text-red-500">{error}</p>
      )}
    </div>
  );
}

