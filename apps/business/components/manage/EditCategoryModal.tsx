'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { MultiImageUpload, ImageItem } from '@mot/ui';
import { mediaService, entityMediaService } from '@mot/api-client';
import { toast } from 'sonner';

interface EditCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (_data: { name: string; description?: string }) => Promise<void>;
  category: {
    id: number;
    name: string;
    description?: string;
  };
  type: 'service' | 'order';
}

export function EditCategoryModal({ isOpen, onClose, onSubmit, category, type }: EditCategoryModalProps) {
  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryImages, setCategoryImages] = useState<ImageItem[]>([]);

  useEffect(() => {
    if (isOpen) {
      setName(category.name);
      setDescription(category.description || '');
      setError(null);
      // Load category images
      loadCategoryImages(category.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, category]);

  const loadCategoryImages = async (categoryId: number) => {
    try {
      const entityType = type === 'service' ? 'service_category' : 'order_category';
      const response = await entityMediaService.getEntityMedia(entityType as 'service_category' | 'order_category', categoryId);

      if (response && response.length > 0) {
        // Sort by sort_order and convert to ImageItem format
        const images: ImageItem[] = response
          .sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order)
          .map((entityMedia: { id: number; media?: { file_url?: string }; sort_order: number }) => {
            const fileUrl = entityMedia.media?.file_url || '';
            const absoluteUrl = fileUrl.startsWith('http')
              ? fileUrl
              : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;

            return {
              id: entityMedia.id.toString(),
              url: absoluteUrl,
              isUploading: false,
            };
          });

        setCategoryImages(images);
      }
    } catch {
      // Failed to load category images
    }
  };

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
        metadata: { entity_type: entityType, entity_id: category.id, media_type: 'category_image' },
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

      // Create entity_media association
      const entityMedia = await entityMediaService.createEntityMedia({
        entity_type: entityType as any,
        entity_id: category.id,
        media_id: response.id,
        is_primary: categoryImages.length === 0, // First image is primary
        sort_order: categoryImages.length,
      });

      // Update image with final URL and entity_media ID
      setCategoryImages(prev =>
        prev.map(img =>
          img.id === tempId
            ? {
                id: entityMedia.id.toString(),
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
    } catch (error: any) {
      console.error('Failed to upload category image:', error);
      toast.error(error.message || 'Failed to upload image');

      // Remove failed image
      setCategoryImages(prev => prev.filter(img => img.id !== tempId));
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleImageRemove = async (id: string) => {
    try {
      // Delete the entity_media association
      await entityMediaService.deleteEntityMedia(parseInt(id));

      // Remove from state
      setCategoryImages(prev => prev.filter(img => img.id !== id));

      toast.success('Image removed successfully');
    } catch (error: any) {
      console.error('Failed to remove category image:', error);
      toast.error(error.message || 'Failed to remove image');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Category name is required');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), description: description.trim() || undefined });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to update category');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            Edit {type === 'service' ? 'Service' : 'Order'} Category
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Category Images Upload */}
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

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
              Category Name *
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="Enter category name"
              required
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
              placeholder="Enter category description (optional)"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Updating...' : 'Update Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

