'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { cn, MultiImageUpload, ImageItem } from '@mot/ui';
import { mediaService, entityMediaService } from '@mot/api-client';
import { toast } from 'sonner';

interface CreateCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (_data: { name: string; description?: string }) => Promise<void>;
  title: string;
  type: 'service' | 'order';
}

export function CreateCategoryModal({
  isOpen,
  onClose,
  onSubmit,
  title,
  type,
}: CreateCategoryModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [categoryImages, setCategoryImages] = useState<ImageItem[]>([]);
  const [createdCategoryId, setCreatedCategoryId] = useState<number | null>(null);

  const handleFileSelect = async (file: File) => {
    const tempId = `temp-${Date.now()}-${Math.random()}`;

    // Create preview URL
    const previewUrl = URL.createObjectURL(file);

    // Add image with uploading state
    const newImage: ImageItem = {
      id: tempId,
      url: previewUrl,
      file,
      isUploading: true,
      progress: 0,
    };

    setCategoryImages(prev => [...prev, newImage]);

    try {
      const entityType = type === 'service' ? 'service_category' : 'order_category';

      // Upload file to media service
      const response = await mediaService.uploadFile({
        file,
        is_public: true,
        metadata: { entity_type: entityType, media_type: 'category_image' },
        onProgress: (progress) => {
          setCategoryImages(prev =>
            prev.map(img =>
              img.id === tempId
                ? { ...img, progress }
                : img
            )
          );
        },
      });

      // Convert relative URL to absolute URL
      const fileUrl = response.file_url;
      const absoluteUrl = fileUrl.startsWith('http')
        ? fileUrl
        : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;

      // If category is already created, create entity_media association
      if (createdCategoryId) {
        await entityMediaService.createEntityMedia({
          entity_type: entityType as any,
          entity_id: createdCategoryId,
          media_id: response.id,
          is_primary: categoryImages.length === 0,
          sort_order: categoryImages.length,
        });
      }

      // Update image with final URL
      setCategoryImages(prev =>
        prev.map(img =>
          img.id === tempId
            ? {
                id: response.id.toString(),
                url: absoluteUrl,
                isUploading: false,
                progress: 100
              }
            : img
        )
      );

      // Clean up preview URL
      URL.revokeObjectURL(previewUrl);

      toast.success('Image uploaded successfully');
    } catch (error) {
      console.error('Failed to upload category image:', error);
      toast.error('Failed to upload image');

      // Remove failed image
      setCategoryImages(prev => prev.filter(img => img.id !== tempId));
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleImageRemove = (id: string) => {
    setCategoryImages(prev => prev.filter(img => img.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await onSubmit({
        name: formData.name,
        description: formData.description || undefined,
      });

      // Reset form and close
      setFormData({ name: '', description: '' });
      setCategoryImages([]);
      setCreatedCategoryId(null);
      onClose();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create category';
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Category Name *
            </label>
            <input
              id="name"
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., Haircuts, Beverages"
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Description (Optional)
            </label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Brief description of this category"
              rows={3}
            />
          </div>

          {/* Category Images */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category Images
            </label>
            <MultiImageUpload
              value={categoryImages}
              onFileSelect={handleFileSelect}
              onRemove={handleImageRemove}
              maxImages={5}
              compact
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !formData.name.trim()}
              className={cn(
                "px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors",
                "disabled:opacity-50 disabled:cursor-not-allowed"
              )}
            >
              {isSubmitting ? 'Creating...' : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

