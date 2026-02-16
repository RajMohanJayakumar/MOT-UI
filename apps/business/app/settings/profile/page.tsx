'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@mot/auth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, MediaUpload, MultiImageUpload } from '@mot/ui';
import { ArrowLeft, Save, Building2, Mail, Phone, MapPin, Clock } from 'lucide-react';
import { mediaService, entityMediaService, enhancedBusinessService } from '@mot/api-client';
import type { ImageItem } from '@mot/ui';
import { toast } from 'sonner';

// Helper function to generate gradient from name
function generateGradient(str: string): string {
  if (!str) return 'linear-gradient(135deg, hsl(200, 70%, 60%), hsl(220, 70%, 50%))';
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
    hash = hash & hash;
  }
  const hue1 = Math.abs(hash % 360);
  const hue2 = Math.abs((hash * 2) % 360);
  return `linear-gradient(135deg, hsl(${hue1}, 70%, 60%), hsl(${hue2}, 70%, 50%))`;
}

export default function BusinessProfilePage() {
  const router = useRouter();
  const { businessId } = useAuth();
  const queryClient = useQueryClient();

  const [logoImage, setLogoImage] = useState<string | null>(null);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [businessPhotos, setBusinessPhotos] = useState<ImageItem[]>([]);
  const [logoUploadProgress, setLogoUploadProgress] = useState(0);
  const [coverUploadProgress, setCoverUploadProgress] = useState(0);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    phone_number: '',
    email: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    country: '',
    zip_code: '',
    opening_time: '',
    closing_time: '',
  });

  // Fetch business profile
  const { data: profile } = useQuery({
    queryKey: ['business-profile', businessId],
    queryFn: async () => {
      if (!businessId) return null;
      const businessesData = await enhancedBusinessService.getMyBusinesses();
      // Extract businesses array from API response (handles { data: Business[] } structure)
      const businesses = Array.isArray(businessesData) ? businessesData : (businessesData as any)?.data || [];
      return businesses.find((b: any) => b.id === businessId) || null;
    },
    enabled: !!businessId,
  });

  // Load business photos from entity_media
  useEffect(() => {
    const loadBusinessPhotos = async () => {
      if (!businessId) return;

      try {
        const response = await entityMediaService.getEntityMedia('business', Number(businessId));
        if (response && response.length > 0) {
          // Sort by sort_order
          const sortedMedia = response.sort((a: any, b: any) => a.sort_order - b.sort_order);

          // Extract logo, cover, and photos
          for (const item of sortedMedia) {
            if (item.media?.file_url) {
              const metadata = item.media.metadata || {};

              // Convert relative URL to absolute URL
              const fileUrl = item.media.file_url;
              const absoluteUrl = fileUrl.startsWith('http')
                ? fileUrl
                : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;

              if (metadata.media_type === 'logo') {
                setLogoImage(absoluteUrl);
              } else if (metadata.media_type === 'cover') {
                setCoverImage(absoluteUrl);
              } else if (metadata.media_type === 'photo' && item.media) {
                setBusinessPhotos((prev) => {
                  // Avoid duplicates
                  if (prev.some(p => p.id === item.media!.id.toString())) {
                    return prev;
                  }
                  return [...prev, {
                    id: item.media!.id.toString(),
                    url: absoluteUrl,
                    isUploading: false,
                  }];
                });
              }
            }
          }
        }
      } catch (error) {
        console.error('Failed to load business photos:', error);
      }
    };

    loadBusinessPhotos();
  }, [businessId]);

  // Update form data when profile loads
  useEffect(() => {
    if (profile) {
      // Cast to include optional opening/closing time fields that may come from backend
      const profileWithTimes = profile as typeof profile & { opening_time?: string; closing_time?: string };
      setFormData({
        name: profile.name || '',
        description: profile.description || '',
        phone_number: profile.phone_number || '',
        email: profile.email || '',
        address_line1: profile.address_line1 || '',
        address_line2: profile.address_line2 || '',
        city: profile.city || '',
        state: profile.state || '',
        country: profile.country || '',
        zip_code: profile.zip_code || '',
        opening_time: profileWithTimes.opening_time || '',
        closing_time: profileWithTimes.closing_time || '',
      });
      // Logo, cover, and photos are loaded from entity_media in separate useEffect
    }
  }, [profile]);

  // Handle logo upload
  const handleLogoUpload = async (file: File) => {
    try {
      setIsUploadingLogo(true);
      setLogoUploadProgress(0);

      // Upload file to media service
      const response = await mediaService.uploadFile({
        file,
        is_public: true,
        metadata: { entity_type: 'business', entity_id: businessId, media_type: 'logo' },
        onProgress: (progress) => setLogoUploadProgress(progress),
      });

      // Create entity_media association
      if (businessId) {
        await entityMediaService.createEntityMedia({
          entity_type: 'business',
          entity_id: Number(businessId),
          media_id: response.id,
          is_primary: true,
          sort_order: 0,
        });
      }

      // Convert relative URL to absolute URL
      const fileUrl = response.file_url;
      const absoluteUrl = fileUrl.startsWith('http')
        ? fileUrl
        : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;
      setLogoImage(absoluteUrl);
      toast.success('Logo uploaded successfully');
    } catch (error) {
      console.error('Failed to upload logo:', error);
      toast.error('Failed to upload logo');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  // Handle cover image upload
  const handleCoverUpload = async (file: File) => {
    try {
      setIsUploadingCover(true);
      setCoverUploadProgress(0);

      // Upload file to media service
      const response = await mediaService.uploadFile({
        file,
        is_public: true,
        metadata: { entity_type: 'business', entity_id: businessId, media_type: 'cover' },
        onProgress: (progress) => setCoverUploadProgress(progress),
      });

      // Create entity_media association
      if (businessId) {
        await entityMediaService.createEntityMedia({
          entity_type: 'business',
          entity_id: Number(businessId),
          media_id: response.id,
          is_primary: false,
          sort_order: 1,
        });
      }

      // Convert relative URL to absolute URL
      const fileUrl = response.file_url;
      const absoluteUrl = fileUrl.startsWith('http')
        ? fileUrl
        : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;
      setCoverImage(absoluteUrl);
      toast.success('Cover image uploaded successfully');
    } catch (error) {
      console.error('Failed to upload cover image:', error);
      toast.error('Failed to upload cover image');
    } finally {
      setIsUploadingCover(false);
    }
  };

  // Handle business photo upload
  const handlePhotoUpload = async (file: File) => {
    const tempId = `temp-${Date.now()}`;
    try {
      const newPhoto: ImageItem = {
        id: tempId,
        url: URL.createObjectURL(file),
        file,
        isUploading: true,
        progress: 0,
      };

      setBusinessPhotos((prev) => [...prev, newPhoto]);

      // Upload file to media service
      const response = await mediaService.uploadFile({
        file,
        is_public: true,
        metadata: { entity_type: 'business', entity_id: businessId, media_type: 'photo' },
        onProgress: (progress) => {
          setBusinessPhotos((prev) =>
            prev.map((p) => (p.id === tempId ? { ...p, progress } : p))
          );
        },
      });

      // Create entity_media association
      if (businessId) {
        await entityMediaService.createEntityMedia({
          entity_type: 'business',
          entity_id: Number(businessId),
          media_id: response.id,
          is_primary: false,
          sort_order: businessPhotos.length + 2, // Start after logo (0) and cover (1)
        });
      }

      // Update with actual URL
      // Convert relative URL to absolute URL
      const fileUrl = response.file_url;
      const absoluteUrl = fileUrl.startsWith('http')
        ? fileUrl
        : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;

      setBusinessPhotos((prev) =>
        prev.map((p) =>
          p.id === tempId
            ? { ...p, id: response.id.toString(), url: absoluteUrl, isUploading: false }
            : p
        )
      );

      toast.success('Photo uploaded successfully');
    } catch (error) {
      console.error('Failed to upload photo:', error);
      toast.error('Failed to upload photo');
      // Remove failed upload
      setBusinessPhotos((prev) => prev.filter((p) => p.id !== tempId));
    }
  };

  // Handle photo removal
  const handlePhotoRemove = async (id: string) => {
    try {
      // Find and delete the entity_media association
      if (businessId) {
        const response = await entityMediaService.getEntityMedia('business', Number(businessId));
        if (response && response.length > 0) {
          const photoMedia = response.find((item: any) =>
            item.media?.id.toString() === id &&
            item.media?.metadata?.media_type === 'photo'
          );

          if (photoMedia?.id) {
            await entityMediaService.deleteEntityMedia(photoMedia.id);
          }
        }
      }

      setBusinessPhotos((prev) => prev.filter((p) => p.id !== id));
      toast.success('Photo removed');
    } catch (error) {
      console.error('Failed to remove photo:', error);
      toast.error('Failed to remove photo');
    }
  };

  // Save profile mutation
  const saveMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!businessId) throw new Error('No business ID');

      await enhancedBusinessService.updateBusiness(businessId, {
        name: data.name,
        description: data.description,
        phone_number: data.phone_number,
        email: data.email,
        address_line1: data.address_line1,
        address_line2: data.address_line2,
        city: data.city,
        state: data.state,
        country: data.country,
        zip_code: data.zip_code,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-profile', businessId] });
      queryClient.invalidateQueries({ queryKey: ['my-businesses'] });
      toast.success('Profile updated successfully');
    },
    onError: (error: any) => {
      console.error('Failed to update profile:', error);
      toast.error(error?.message || 'Failed to update profile');
    },
  });

  const handleSave = () => {
    saveMutation.mutate(formData);
  };

  if (!businessId) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-background px-4 py-16 text-text">
        {/* Ambient gradients */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-40 -right-32 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -bottom-40 -left-32 h-72 w-72 rounded-full bg-secondary-500/10 blur-3xl" />
        </div>

        <div className="max-w-sm w-full rounded-3xl border border-border/60 bg-surface/80 backdrop-blur-xl shadow-xl shadow-black/10 p-6 md:p-8 text-center">
          <p className="text-sm md:text-base text-text-muted">No active business found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-lg text-text-muted hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">
              Business profile
            </h1>
            <p className="mt-1 text-sm lg:text-base text-text-muted">
              Manage your business information, branding, and presence.
            </p>
          </div>
          <Button onClick={handleSave} disabled={saveMutation.isPending}>
            <Save className="w-4 h-4 mr-2" />
            {saveMutation.isPending ? 'Saving…' : 'Save changes'}
          </Button>
        </div>

        {/* Branding Section */}
        <div className="rounded-2xl border border-border bg-surface/80 p-6 space-y-6 shadow-sm shadow-black/5">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Branding
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Logo */}
            <div>
              <label className="block text-sm font-medium mb-3">Business logo</label>
              <MediaUpload
                value={logoImage}
                onChange={handleLogoUpload}
                onRemove={() => setLogoImage(null)}
                progress={logoUploadProgress}
                isUploading={isUploadingLogo}
                shape="circle"
                compact
                fallbackGradient={generateGradient(formData.name || 'Business')}
                fallbackText={formData.name || 'B'}
                placeholder="Upload your logo"
                accept="image/*"
                maxSizeMB={5}
              />
              <p className="mt-2 text-xs text-text-muted">
                Recommended: square image, at least 200×200px.
              </p>
            </div>

            {/* Cover Image */}
            <div>
              <label className="block text-sm font-medium mb-3">Cover image</label>
              <MediaUpload
                value={coverImage}
                onChange={handleCoverUpload}
                onRemove={() => setCoverImage(null)}
                progress={coverUploadProgress}
                isUploading={isUploadingCover}
                shape="square"
                compact
                placeholder="Upload cover image"
                accept="image/*"
                maxSizeMB={10}
              />
              <p className="mt-2 text-xs text-text-muted">
                Recommended: 1200×400px or 3:1 aspect ratio.
              </p>
            </div>
          </div>

          {/* Business Photos */}
          <div>
            <label className="block text-sm font-medium mb-3">Business photos</label>
            <MultiImageUpload
              value={businessPhotos}
              onChange={setBusinessPhotos}
              onFileSelect={handlePhotoUpload}
              onRemove={handlePhotoRemove}
              maxImages={10}
              accept="image/*"
              maxSizeMB={5}
              compact
            />
            <p className="mt-2 text-xs text-text-muted">
              Add up to 10 photos showcasing your space, products, or services.
            </p>
          </div>
        </div>

        {/* Business Information */}
        <div className="rounded-2xl border border-border bg-surface/80 p-6 space-y-6 shadow-sm shadow-black/5">
          <h2 className="text-lg font-semibold">Business information</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Name */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Business name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="Enter business name"
              />
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="Describe your business"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Phone className="w-4 h-4" />
                Phone number *
              </label>
              <input
                type="tel"
                value={formData.phone_number}
                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="+1 (555) 123-4567"
              />
            </div>

            {/* Email */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Mail className="w-4 h-4" />
                Email *
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="business@example.com"
              />
            </div>
          </div>
        </div>

        {/* Address Information */}
        <div className="rounded-2xl border border-border bg-surface/80 p-6 space-y-6 shadow-sm shadow-black/5">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Address
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Address Line 1 */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Address line 1 *</label>
              <input
                type="text"
                value={formData.address_line1}
                onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="Street address"
              />
            </div>

            {/* Address Line 2 */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Address line 2</label>
              <input
                type="text"
                value={formData.address_line2}
                onChange={(e) => setFormData({ ...formData, address_line2: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="Apartment, suite, etc. (optional)"
              />
            </div>

            {/* City */}
            <div>
              <label className="block text-sm font-medium mb-2">City *</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="City"
              />
            </div>

            {/* State */}
            <div>
              <label className="block text-sm font-medium mb-2">State *</label>
              <input
                type="text"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="State"
              />
            </div>

            {/* Country */}
            <div>
              <label className="block text-sm font-medium mb-2">Country *</label>
              <input
                type="text"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="Country"
              />
            </div>

            {/* Zip Code */}
            <div>
              <label className="block text-sm font-medium mb-2">ZIP code *</label>
              <input
                type="text"
                value={formData.zip_code}
                onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="12345"
              />
            </div>
          </div>
        </div>

        {/* Operating Hours */}
        <div className="rounded-2xl border border-border bg-surface/80 p-6 space-y-6 shadow-sm shadow-black/5">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Operating hours
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Opening Time */}
            <div>
              <label className="block text-sm font-medium mb-2">Opening time</label>
              <input
                type="time"
                value={formData.opening_time}
                onChange={(e) => setFormData({ ...formData, opening_time: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              />
            </div>

            {/* Closing Time */}
            <div>
              <label className="block text-sm font-medium mb-2">Closing time</label>
              <input
                type="time"
                value={formData.closing_time}
                onChange={(e) => setFormData({ ...formData, closing_time: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

