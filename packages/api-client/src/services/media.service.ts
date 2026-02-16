/**
 * Media Upload Service
 * Handles file uploads with client-side compression, progress tracking, and preview generation
 */

import { apiClient } from '../core/http-client';
import imageCompression from 'browser-image-compression';

// ============================================
// Constants
// ============================================

const BACKEND_URL = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8080';
const API_BASE_PATH = '/motapp/v1';

/**
 * Convert relative file URL to absolute URL
 * Backend returns: /uploads/uuid.png
 * Frontend needs: http://localhost:8080/uploads/uuid.png
 */
function getAbsoluteFileUrl(relativeUrl: string): string {
  if (!relativeUrl) return '';

  // If already absolute URL, return as-is
  if (relativeUrl.startsWith('http://') || relativeUrl.startsWith('https://')) {
    return relativeUrl;
  }

  // Remove API base path if present (e.g., /motapp/v1/uploads -> /uploads)
  const cleanUrl = relativeUrl.replace(API_BASE_PATH, '');

  // Prepend backend URL (without API base path since /uploads is served at root)
  return `${BACKEND_URL}${cleanUrl}`;
}

// ============================================
// Types
// ============================================

export type MediaType = 'image' | 'video' | 'document' | 'audio' | 'other';

export interface Media {
  id: number;
  uploaded_by: number;
  media_type: MediaType;
  file_name: string;
  original_name: string;
  file_path: string;
  file_url: string;
  thumbnail_url?: string;
  file_size: number;
  compressed_size?: number;
  mime_type: string;
  width?: number;
  height?: number;
  duration?: number;
  storage_provider: string;
  is_compressed: boolean;
  is_public: boolean;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface MediaUploadRequest {
  file: File;
  is_public?: boolean;
  metadata?: Record<string, unknown>;
  compress?: boolean;
  onProgress?: (_progress: number) => void;
}

export interface MediaUploadResponse {
  id: number;
  file_url: string;
  thumbnail_url?: string;
  file_name: string;
  file_size: number;
  media_type: MediaType;
  mime_type: string;
  width?: number;
  height?: number;
  is_compressed: boolean;
  metadata?: Record<string, any>;
  created_at: string;
}

export interface MediaListParams {
  media_type?: MediaType;
  page?: number;
  page_size?: number;
}

export interface MediaListResponse {
  data: Media[];
  total: number;
  page: number;
  page_size: number;
}

export interface CompressionOptions {
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
  useWebWorker?: boolean;
  quality?: number;
}

export interface FilePreview {
  url: string;
  type: 'image' | 'video' | 'document' | 'other';
  name: string;
  size: number;
}

// ============================================
// Compression Utilities
// ============================================

/**
 * Default compression options based on file size
 */
function getCompressionOptions(fileSize: number): CompressionOptions {
  if (fileSize < 100 * 1024) {
    // < 100KB - no compression needed
    return { maxSizeMB: 10, quality: 1 };
  } else if (fileSize < 2 * 1024 * 1024) {
    // < 2MB - light compression
    return { maxSizeMB: 1, maxWidthOrHeight: 1800, quality: 0.85 };
  } else if (fileSize < 5 * 1024 * 1024) {
    // < 5MB - medium compression
    return { maxSizeMB: 0.8, maxWidthOrHeight: 1800, quality: 0.8 };
  } else {
    // > 5MB - heavy compression
    return { maxSizeMB: 0.6, maxWidthOrHeight: 1600, quality: 0.75 };
  }
}

/**
 * Compress an image file
 */
async function compressImage(file: File, options?: CompressionOptions): Promise<File> {
  const defaultOptions = getCompressionOptions(file.size);
  const compressionOptions = {
    maxSizeMB: options?.maxSizeMB || defaultOptions.maxSizeMB,
    maxWidthOrHeight: options?.maxWidthOrHeight || defaultOptions.maxWidthOrHeight,
    useWebWorker: options?.useWebWorker !== false,
    initialQuality: options?.quality || defaultOptions.quality,
  };

  try {
    const compressedBlob = await imageCompression(file, compressionOptions);

    // Preserve original filename - browser-image-compression returns a File named "blob"
    const compressedFile = new File([compressedBlob], file.name, {
      type: compressedBlob.type || file.type,
      lastModified: Date.now(),
    });

    return compressedFile;
  } catch {
    return file; // Return original if compression fails
  }
}

/**
 * Generate a preview URL for a file
 */
function generatePreview(file: File): FilePreview {
  const url = URL.createObjectURL(file);
  const type = file.type.startsWith('image/')
    ? 'image'
    : file.type.startsWith('video/')
    ? 'video'
    : file.type.includes('pdf') || file.type.includes('document')
    ? 'document'
    : 'other';

  return {
    url,
    type,
    name: file.name,
    size: file.size,
  };
}

/**
 * Validate file type
 */
function validateFileType(file: File, allowedTypes?: string[]): boolean {
  if (!allowedTypes || allowedTypes.length === 0) {
    return true;
  }
  return allowedTypes.some((type) => file.type.includes(type));
}

/**
 * Validate file size
 */
function validateFileSize(file: File, maxSizeMB: number = 20): boolean {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return file.size <= maxSizeBytes;
}

// ============================================
// Service
// ============================================

export const mediaService = {
  /**
   * Upload a file with optional compression
   * entityId and entityType are now optional - can upload first, associate later
   */
  async uploadFile(request: MediaUploadRequest): Promise<MediaUploadResponse> {
    let fileToUpload = request.file;

    // Compress image if requested and file is an image
    if (request.compress !== false && request.file.type.startsWith('image/')) {
      fileToUpload = await compressImage(request.file);
    }

    // Create form data
    const formData = new FormData();
    formData.append('file', fileToUpload);
    formData.append('is_public', (request.is_public !== false).toString());

    if (request.metadata) {
      formData.append('metadata', JSON.stringify(request.metadata));
    }

    // Upload with progress tracking
    const data = await apiClient.post<MediaUploadResponse>('/media/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (request.onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          request.onProgress(progress);
        }
      },
    });

    // Convert relative URLs to absolute URLs
    return {
      ...data,
      file_url: getAbsoluteFileUrl(data.file_url),
      thumbnail_url: data.thumbnail_url ? getAbsoluteFileUrl(data.thumbnail_url) : undefined,
    };
  },

  /**
   * Upload multiple files
   */
  async uploadMultiple(
    files: File[],
    options?: {
      compress?: boolean;
      isPublic?: boolean;
      onProgress?: (_fileIndex: number, _progress: number) => void;
    }
  ): Promise<MediaUploadResponse[]> {
    const results: MediaUploadResponse[] = [];

    for (let i = 0; i < files.length; i++) {
      const result = await this.uploadFile({
        file: files[i],
        is_public: options?.isPublic,
        compress: options?.compress,
        onProgress: (progress) => options?.onProgress?.(i, progress),
      });
      results.push(result);
    }

    return results;
  },

  /**
   * Get media by ID
   */
  async getMedia(id: number): Promise<Media> {
    const data = await apiClient.get<Media>(`/media/${id}`);

    // Convert relative URLs to absolute URLs
    return {
      ...data,
      file_url: getAbsoluteFileUrl(data.file_url),
      thumbnail_url: data.thumbnail_url ? getAbsoluteFileUrl(data.thumbnail_url) : undefined,
    };
  },

  /**
   * List media with filters
   */
  async listMedia(params: MediaListParams): Promise<MediaListResponse> {
    const data = await apiClient.get<MediaListResponse>('/media', { params });

    // Convert relative URLs to absolute URLs for all media items
    return {
      ...data,
      data: data.data.map(media => ({
        ...media,
        file_url: getAbsoluteFileUrl(media.file_url),
        thumbnail_url: media.thumbnail_url ? getAbsoluteFileUrl(media.thumbnail_url) : undefined,
      })),
    };
  },

  /**
   * Delete media
   */
  async deleteMedia(id: number): Promise<void> {
    await apiClient.delete(`/media/${id}`)
  },

  /**
   * Get presigned URL for private files
   */
  async getPresignedURL(id: number, expirationMinutes: number = 60): Promise<string> {
    const data = await apiClient.get<{ url: string }>(`/media/${id}/presigned-url`, {
      params: { expiration: expirationMinutes },
    });
    return data.url;
  },

  // Utility functions
  generatePreview,
  validateFileType,
  validateFileSize,
  compressImage,
};

export default mediaService;

