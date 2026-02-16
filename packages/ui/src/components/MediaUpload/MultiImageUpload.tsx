'use client';

import { useState, useRef, useCallback } from 'react';
import { Upload, X, Loader2, Plus } from 'lucide-react';
import { cn } from '../../utils/responsive';

export interface ImageItem {
  id: string;
  url: string;
  file?: File;
  isUploading?: boolean;
  progress?: number;
}

export interface MultiImageUploadProps {
  /** Current images */
  value?: ImageItem[];
  /** Callback when images change */
	  onChange?: (_images: ImageItem[]) => void;
  /** Callback when new file is selected */
	  onFileSelect?: (_file: File) => void;
  /** Callback when image is removed */
	  onRemove?: (_id: string) => void;
  /** Maximum number of images */
  maxImages?: number;
  /** Accepted file types */
  accept?: string;
  /** Maximum file size in MB */
  maxSizeMB?: number;
  /** Compact mode */
  compact?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Error message */
  error?: string;
  /** Custom className */
  className?: string;
}

export function MultiImageUpload({
  value = [],
  onChange,
  onFileSelect,
  onRemove,
  maxImages = 10,
  accept = 'image/*',
  maxSizeMB = 10,
  compact = false,
  disabled = false,
  error,
  className,
}: MultiImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(
    (files: FileList) => {
      const remainingSlots = maxImages - value.length;
      if (remainingSlots <= 0) {
        alert(`Maximum ${maxImages} images allowed`);
        return;
      }

      const filesToAdd = Array.from(files).slice(0, remainingSlots);

      for (const file of filesToAdd) {
        // Validate file size
        if (file.size > maxSizeMB * 1024 * 1024) {
          alert(`File size must be less than ${maxSizeMB}MB`);
          continue;
        }

        // Validate file type
        if (!file.type.startsWith('image/')) {
          alert('Only image files are allowed');
          continue;
        }

        onFileSelect?.(file);
      }
    },
    [maxImages, maxSizeMB, value.length, onFileSelect]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      if (disabled) return;

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleFileSelect(files);
      }
    },
    [disabled, handleFileSelect]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleClick = useCallback(() => {
    if (!disabled && value.length < maxImages) {
      fileInputRef.current?.click();
    }
  }, [disabled, value.length, maxImages]);

  const handleRemove = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      onRemove?.(id);
    },
    [onRemove]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        handleFileSelect(files);
      }
      // Reset input
      e.target.value = '';
    },
    [handleFileSelect]
  );

  // Drag and drop reordering handlers
  const handleDragStart = useCallback((index: number) => {
    setDraggedIndex(index);
  }, []);

  const handleDragEnter = useCallback((index: number) => {
    setDragOverIndex(index);
  }, []);

  const handleDragEnd = useCallback(() => {
    if (draggedIndex !== null && dragOverIndex !== null && draggedIndex !== dragOverIndex) {
      const newImages = [...value];
      const [draggedItem] = newImages.splice(draggedIndex, 1);
      newImages.splice(dragOverIndex, 0, draggedItem);
      onChange?.(newImages);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, [draggedIndex, dragOverIndex, value, onChange]);

  const handleImageDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const size = compact ? 'h-20 w-20' : 'h-24 w-24';
  const canAddMore = value.length < maxImages && !disabled;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap gap-3">
        {/* Existing Images */}
        {value.map((image, index) => (
          <div
            key={image.id}
            draggable={!image.isUploading && !disabled}
            onDragStart={() => handleDragStart(index)}
            onDragEnter={() => handleDragEnter(index)}
            onDragEnd={handleDragEnd}
            onDragOver={handleImageDragOver}
            className={cn(
              size,
              'relative rounded-lg overflow-hidden border-2 transition-all',
              draggedIndex === index && 'opacity-50',
              dragOverIndex === index && draggedIndex !== null && draggedIndex !== index
                ? 'border-primary-500 scale-105'
                : 'border-gray-200 hover:border-primary-500',
              !image.isUploading && !disabled && 'cursor-move'
            )}
          >
            <img
              src={image.url}
              alt="Upload"
              className="w-full h-full object-cover pointer-events-none"
            />

            {/* Primary Badge */}
            {index === 0 && !image.isUploading && (
              <div className="absolute top-1 left-1 px-2 py-0.5 bg-primary-500 text-white text-xs font-medium rounded">
                Primary
              </div>
            )}

            {/* Upload Progress */}
            {image.isUploading && (
              <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-1">
                <Loader2 className="w-6 h-6 text-white animate-spin" />
                {image.progress !== undefined && image.progress > 0 && (
                  <div className="w-3/4 bg-gray-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-primary-500 h-full transition-all duration-300"
                      style={{ width: `${image.progress}%` }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Remove Button */}
            {!image.isUploading && (
              <button
                onClick={(e) => handleRemove(image.id, e)}
                className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg z-10"
                aria-label="Remove image"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}

        {/* Add More Button */}
        {canAddMore && (
          <div
            onClick={handleClick}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={cn(
              size,
              'rounded-lg border-2 border-dashed border-gray-300 hover:border-primary-500 transition-all cursor-pointer',
              'flex flex-col items-center justify-center gap-1 bg-gray-50 hover:bg-gray-100',
              isDragging && 'border-primary-500 bg-primary-50 scale-105',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
          >
            <Plus className="w-6 h-6 text-gray-400" />
            {!compact && (
              <p className="text-xs text-gray-500">Add</p>
            )}

            {/* Drag Overlay */}
            {isDragging && (
              <div className="absolute inset-0 bg-primary-500/20 flex items-center justify-center rounded-lg">
                <Upload className="w-8 h-8 text-primary-600" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Image Count and Help Text */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>
          {value.length} / {maxImages} images
        </span>
        {value.length > 1 && (
          <span className="text-gray-400">
            Drag to reorder • First image is primary
          </span>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple
        onChange={handleFileInputChange}
        className="hidden"
        disabled={disabled}
      />

      {/* Error Message */}
      {error && (
        <p className="text-xs text-red-500">{error}</p>
      )}
    </div>
  );
}

