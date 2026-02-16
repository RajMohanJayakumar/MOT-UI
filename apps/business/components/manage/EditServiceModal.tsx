'use client';

import { useState, useEffect, useMemo } from 'react';
import { X, ChevronDown, ChevronUp, Clock, Users, Bell, Trash2, Layers, Target, Grid3X3, Calendar, Plus, Edit2 } from 'lucide-react';
import { MultiImageUpload, ImageItem } from '@mot/ui';
import { mediaService, entityMediaService } from '@mot/api-client';
import { toast } from 'sonner';
import { useAuth } from '@mot/auth';
import { useStationAreas, useStations, useServiceAreaLinks, useServiceStationLinks, useBulkUpdateServiceAreaLinks, useBulkUpdateServiceStationLinks } from '../../hooks/useStations';
import { useSessions, useCreateSession, useUpdateSession, useDeleteSession, Session, CreateSessionRequest, UpdateSessionRequest } from '../../hooks/useServices';
import type { StationArea, Station, ServiceAreaLink, ServiceStationLink, ScopeType } from '@mot/types';
import { PlacementMode } from '@mot/types';

interface TaxComponent {
  name: string;
  rate: number;
  type?: string;
}

interface TaxGroup {
  id: number;
  name: string;
  total_rate: number;
  tax_type: string;
  components?: TaxComponent[];
}

interface Service {
  id: number;
  name: string;
  description?: string;
  base_price?: number;
  discount_price?: number;
  duration_mins?: number;
  buffer_mins?: number;
  category_id?: number;
  tax_group_id?: number;
  tag_ids?: number[];
  is_active?: boolean;
  service_type?: 'appointment' | 'reservation' | 'booking' | 'session' | 'other';
  service_type_other?: string;
  start_time?: string;
  end_time?: string;
  requires_staff?: boolean;
  max_per_slot?: number;
  total_capacity?: number;
  enable_waitlist?: boolean;
  waitlist_limit?: number;
}

interface Category {
  id?: number;
  name: string;
}

interface Tag {
  id: number;
  name: string;
}

interface EditServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (_serviceId: number, _data: unknown) => Promise<void>;
  service: Service | null;
  categories?: Category[];
  tags?: Tag[];
  taxGroups?: TaxGroup[];
  branchId?: number; // If provided, we're in branch context and can add tags
}

export function EditServiceModal({
  isOpen,
  onClose,
  onSubmit,
  service,
  categories = [],
  tags = [],
  taxGroups = [],
  branchId,
}: EditServiceModalProps) {
  const isBranchContext = !!branchId;
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    discount_price: '',
    duration: '',
    buffer_mins: '',
    category_id: '',
    tax_group_id: '',
    tag_ids: [] as number[],
    is_active: true,
    // Service Type
    service_type: 'appointment' as 'appointment' | 'reservation' | 'booking' | 'session' | 'other',
    service_type_other: '',
    // Availability Windows
    start_time: '',
    end_time: '',
    // Capacity
    requires_staff: true,
    max_per_slot: '',
    total_capacity: '',
    // Waitlist (Core MOT feature)
    enable_waitlist: false,
    waitlist_limit: '',
  });
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [serviceImages, setServiceImages] = useState<ImageItem[]>([]);

  // Area mapping state
  interface AreaLinkItem {
    area_id: number;
    placement_mode: PlacementMode;
    priority: number;
    label_for_ui?: string;
    is_active: boolean;
  }
  const [areaLinks, setAreaLinks] = useState<AreaLinkItem[]>([]);
  const [showAreaMapping, setShowAreaMapping] = useState(false);

  // Station-level linking state (granular selection)
  interface StationLinkItem {
    area_id: number;
    station_id?: number;
    scope_type: ScopeType;
    priority: number;
    is_active: boolean;
  }
  const [stationLinks, setStationLinks] = useState<StationLinkItem[]>([]);
  const [selectedAreaForStations, setSelectedAreaForStations] = useState<number | null>(null);
  const [linkingMode, setLinkingMode] = useState<'area' | 'station'>('area');

  // Sessions management state
  const [showSessions, setShowSessions] = useState(false);
  const [showAddSession, setShowAddSession] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [sessionForm, setSessionForm] = useState({
    name: '',
    session_date: '',
    start_time: '',
    end_time: '',
    base_price: '',
    max_tickets_per_booking: '',
  });

  // Get auth context for businessId
  const { businessId } = useAuth();

  // Fetch areas for the branch
  const { data: areasData } = useStationAreas(businessId || 0, branchId || 0, {
    enabled: !!businessId && !!branchId && isBranchContext,
  });

  // Fetch stations for the selected area (for granular selection)
  const { data: stationsData } = useStations(businessId || 0, branchId || 0, selectedAreaForStations || undefined, {
    enabled: !!businessId && !!branchId && !!selectedAreaForStations && linkingMode === 'station',
  });

  // Fetch existing service-area links
  const { data: existingLinks } = useServiceAreaLinks(service?.id || 0, {
    enabled: !!service?.id && isBranchContext,
  });

  // Fetch existing service-station links
  const { data: existingStationLinks } = useServiceStationLinks(service?.id || 0, {
    enabled: !!service?.id && isBranchContext,
  });

  // Bulk update mutations
  const bulkUpdateLinksMutation = useBulkUpdateServiceAreaLinks();
  const bulkUpdateStationLinksMutation = useBulkUpdateServiceStationLinks();

  // Sessions hooks (for session-type services)
  const isSessionService = formData.service_type === 'session';
  const { data: sessionsData, isLoading: sessionsLoading, refetch: refetchSessions } = useSessions(branchId || 0, {
    enabled: !!branchId && !!service?.id && isSessionService,
    serviceId: service?.id,
  });
  const createSessionMutation = useCreateSession();
  const updateSessionMutation = useUpdateSession();
  const deleteSessionMutation = useDeleteSession();

  const sessions = useMemo(() => {
    return Array.isArray(sessionsData) ? sessionsData : [];
  }, [sessionsData]);

  // Filter to only service areas
  const serviceAreas = useMemo(() => {
    const areas = Array.isArray(areasData) ? areasData : [];
    return areas.filter((area: StationArea) => area.is_service_area);
  }, [areasData]);

  // Get stations for the selected area
  const areaStations = useMemo(() => {
    return Array.isArray(stationsData) ? stationsData : [];
  }, [stationsData]);

  // Populate form with service data when modal opens
  useEffect(() => {
    if (service) {
      setFormData({
        name: service.name || '',
        description: service.description || '',
        price: service.base_price?.toString() || '',
        discount_price: service.discount_price?.toString() || '',
        duration: service.duration_mins?.toString() || '',
        buffer_mins: service.buffer_mins?.toString() || '',
        category_id: service.category_id?.toString() || '',
        tax_group_id: service.tax_group_id?.toString() || '',
        tag_ids: service.tag_ids || [],
        is_active: service.is_active ?? true,
        // Service Type
        service_type: service.service_type || 'appointment',
        service_type_other: service.service_type_other || '',
        // Availability Windows
        start_time: service.start_time || '',
        end_time: service.end_time || '',
        // Capacity
        requires_staff: service.requires_staff ?? true,
        max_per_slot: service.max_per_slot?.toString() || '',
        total_capacity: service.total_capacity?.toString() || '',
        // Waitlist (Core MOT feature)
        enable_waitlist: service.enable_waitlist ?? false,
        waitlist_limit: service.waitlist_limit?.toString() || '',
      });

      // Load service images from entity_media
      loadServiceImages(service.id);
    }
  }, [service]);

  // Load existing area links when they're fetched
  useEffect(() => {
    if (existingLinks && Array.isArray(existingLinks)) {
      setAreaLinks(existingLinks.map((link: ServiceAreaLink) => ({
        area_id: link.area_id,
        placement_mode: link.placement_mode,
        priority: link.priority,
        label_for_ui: link.label_for_ui,
        is_active: link.is_active,
      })));
    }
  }, [existingLinks]);

  // Load existing station links when they're fetched
  useEffect(() => {
    if (existingStationLinks && Array.isArray(existingStationLinks)) {
      setStationLinks(existingStationLinks.map((link: ServiceStationLink) => ({
        area_id: link.area_id,
        station_id: link.station_id,
        scope_type: link.scope_type,
        priority: link.priority,
        is_active: link.is_active,
      })));
      // If there are station links, switch to station mode
      if (existingStationLinks.length > 0) {
        setLinkingMode('station');
      }
    }
  }, [existingStationLinks]);

  const loadServiceImages = async (serviceId: number) => {
    try {
      const response = await entityMediaService.getEntityMedia('service', serviceId);
      if (response && response.length > 0) {
        // Sort by sort_order and convert to ImageItem format
        const images: ImageItem[] = response
          .sort((a: any, b: any) => a.sort_order - b.sort_order)
          .map((entityMedia: any) => {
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

        setServiceImages(images);
      }
    } catch (error) {
      console.error('Failed to load service images:', error);
      // Don't show error toast, just continue without images
    }
  };

  const handleFileSelect = async (file: File) => {
    if (!service) return;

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

    setServiceImages(prev => [...prev, newImage]);

    try {
      // Upload file to media service
      const response = await mediaService.uploadFile({
        file,
        is_public: true,
        metadata: { entity_type: 'service', entity_id: service.id, media_type: 'service_image' },
        onProgress: (progress) => {
          setServiceImages(prev =>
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
        entity_type: 'service',
        entity_id: service.id,
        media_id: response.id,
        is_primary: serviceImages.length === 0, // First image is primary
        sort_order: serviceImages.length,
      });

      // Update image with final URL and entity_media ID
      setServiceImages(prev =>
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
    } catch (error) {
      console.error('Failed to upload service image:', error);
      toast.error('Failed to upload image');

      // Remove failed image
      setServiceImages(prev => prev.filter(img => img.id !== tempId));
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleImageRemove = async (id: string) => {
    try {
      // Delete the entity_media association
      await entityMediaService.deleteEntityMedia(parseInt(id));

      // Remove from state
      setServiceImages(prev => prev.filter(img => img.id !== id));

      toast.success('Image removed successfully');
    } catch (error) {
      console.error('Failed to remove service image:', error);
      toast.error('Failed to remove image');
    }
  };

  // Session management handlers
  const resetSessionForm = () => {
    setSessionForm({
      name: '',
      session_date: '',
      start_time: '',
      end_time: '',
      base_price: '',
      max_tickets_per_booking: '',
    });
    setEditingSession(null);
    setShowAddSession(false);
  };

  const handleAddSession = async () => {
    if (!businessId || !branchId || !service?.id) {
      toast.error('Missing required context');
      return;
    }

    if (!sessionForm.session_date || !sessionForm.start_time) {
      toast.error('Date and start time are required');
      return;
    }

    try {
      const sessionData: CreateSessionRequest = {
        business_id: businessId,
        branch_id: branchId,
        service_id: service.id,
        name: sessionForm.name || `${service.name} - ${sessionForm.session_date}`,
        session_date: sessionForm.session_date,
        start_time: sessionForm.start_time,
        end_time: sessionForm.end_time || sessionForm.start_time,
        base_price: sessionForm.base_price ? parseFloat(sessionForm.base_price) : undefined,
        max_tickets_per_booking: sessionForm.max_tickets_per_booking ? parseInt(sessionForm.max_tickets_per_booking) : undefined,
      };

      await createSessionMutation.mutateAsync({ businessId, data: sessionData });
      toast.success('Session created successfully');
      resetSessionForm();
      refetchSessions();
    } catch (error) {
      console.error('Failed to create session:', error);
      toast.error('Failed to create session');
    }
  };

  const handleUpdateSession = async () => {
    if (!editingSession) return;

    try {
      const updates: UpdateSessionRequest = {
        name: sessionForm.name || undefined,
        session_date: sessionForm.session_date || undefined,
        start_time: sessionForm.start_time || undefined,
        end_time: sessionForm.end_time || undefined,
        base_price: sessionForm.base_price ? parseFloat(sessionForm.base_price) : undefined,
        max_tickets_per_booking: sessionForm.max_tickets_per_booking ? parseInt(sessionForm.max_tickets_per_booking) : undefined,
      };

      await updateSessionMutation.mutateAsync({ sessionId: editingSession.id, data: updates });
      toast.success('Session updated successfully');
      resetSessionForm();
      refetchSessions();
    } catch (error) {
      console.error('Failed to update session:', error);
      toast.error('Failed to update session');
    }
  };

  const handleDeleteSession = async (sessionId: number) => {
    if (!branchId || !service?.id) return;

    if (!confirm('Are you sure you want to delete this session?')) return;

    try {
      await deleteSessionMutation.mutateAsync({ sessionId, branchId, serviceId: service.id });
      toast.success('Session deleted successfully');
      refetchSessions();
    } catch (error) {
      console.error('Failed to delete session:', error);
      toast.error('Failed to delete session');
    }
  };

  const handleEditSession = (session: Session) => {
    setEditingSession(session);
    setSessionForm({
      name: session.name || '',
      session_date: session.session_date || '',
      start_time: session.start_time || '',
      end_time: session.end_time || '',
      base_price: session.base_price?.toString() || '',
      max_tickets_per_booking: session.max_tickets_per_booking?.toString() || '',
    });
    setShowAddSession(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!service) {
      setError('No service to update');
      return;
    }

    if (!formData.name.trim()) {
      setError('Service name is required');
      return;
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      setError('Valid price is required');
      return;
    }

    setIsSubmitting(true);

    try {
      // Update service data
      await onSubmit(service.id, {
        name: formData.name,
        description: formData.description || undefined,
        base_price: parseFloat(formData.price),
        discount_price: formData.discount_price ? parseFloat(formData.discount_price) : undefined,
        duration_mins: formData.duration ? parseInt(formData.duration) : 30,
        buffer_mins: formData.buffer_mins ? parseInt(formData.buffer_mins) : 0,
        category_id: formData.category_id ? parseInt(formData.category_id) : undefined,
        tax_group_id: formData.tax_group_id ? parseInt(formData.tax_group_id) : undefined,
        tag_ids: formData.tag_ids.length > 0 ? formData.tag_ids : undefined,
        is_active: formData.is_active,
        // Service Type
        service_type: formData.service_type,
        service_type_other: formData.service_type === 'other' ? formData.service_type_other : undefined,
        // Availability Windows
        start_time: formData.start_time || undefined,
        end_time: formData.end_time || undefined,
        // Capacity
        requires_staff: formData.requires_staff,
        max_per_slot: formData.max_per_slot ? parseInt(formData.max_per_slot) : undefined,
        total_capacity: formData.total_capacity ? parseInt(formData.total_capacity) : undefined,
        // Waitlist (Core MOT feature)
        enable_waitlist: formData.enable_waitlist,
        waitlist_limit: formData.waitlist_limit ? parseInt(formData.waitlist_limit) : undefined,
      });

      // Update area links if in branch context (for area-level linking mode)
      if (isBranchContext && linkingMode === 'area') {
        await bulkUpdateLinksMutation.mutateAsync({
          serviceId: service.id,
          data: {
            service_id: service.id,
            links: areaLinks.map(link => ({
              area_id: link.area_id,
              placement_mode: link.placement_mode,
              priority: link.priority,
              label_for_ui: link.label_for_ui,
              is_active: link.is_active,
            })),
          },
        });
        // Clear station links when using area mode
        await bulkUpdateStationLinksMutation.mutateAsync({
          serviceId: service.id,
          data: {
            service_id: service.id,
            links: [],
          },
        });
      }

      // Update station links if in branch context (for station-level linking mode)
      if (isBranchContext && linkingMode === 'station') {
        await bulkUpdateStationLinksMutation.mutateAsync({
          serviceId: service.id,
          data: {
            service_id: service.id,
            links: stationLinks.map(link => ({
              area_id: link.area_id,
              station_id: link.station_id,
              scope_type: link.scope_type,
              priority: link.priority,
              is_active: link.is_active,
            })),
          },
        });
        // Clear area links when using station mode
        await bulkUpdateLinksMutation.mutateAsync({
          serviceId: service.id,
          data: {
            service_id: service.id,
            links: [],
          },
        });
      }

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to update service');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTagToggle = (tagId: number) => {
    setFormData(prev => ({
      ...prev,
      tag_ids: prev.tag_ids.includes(tagId)
        ? prev.tag_ids.filter(id => id !== tagId)
        : [...prev.tag_ids, tagId],
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Edit Service</h2>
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
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
              Service Name *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="e.g., Haircut, Massage, Consultation"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Describe your service..."
            />
          </div>

          {/* Service Images */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Service Images
            </label>
            <MultiImageUpload
              value={serviceImages}
              onFileSelect={handleFileSelect}
              onRemove={handleImageRemove}
              maxImages={5}
              compact
            />
          </div>

          {/* Service Type */}
          <div>
            <label htmlFor="service_type" className="block text-sm font-medium text-gray-700 mb-1">
              Service Type
            </label>
            <select
              id="service_type"
              name="service_type"
              value={formData.service_type}
              onChange={(e) => setFormData({ ...formData, service_type: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="appointment">Appointment</option>
              <option value="reservation">Reservation</option>
              <option value="booking">Booking</option>
              <option value="session">Session (Events/Classes)</option>
              <option value="other">Other</option>
            </select>
            {formData.service_type === 'session' && (
              <p className="mt-1 text-xs text-gray-500">
                For cinema screenings, fitness classes, workshops, events. Manage sessions below.
              </p>
            )}
            {formData.service_type === 'other' && (
              <input
                type="text"
                value={formData.service_type_other}
                onChange={(e) => setFormData({ ...formData, service_type_other: e.target.value })}
                className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="Specify service type..."
              />
            )}
          </div>

          {/* Price and Duration */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                Price *
              </label>
              <input
                type="number"
                id="price"
                name="price"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <label htmlFor="discount_price" className="block text-sm font-medium text-gray-700 mb-1">
                Discount Price
              </label>
              <input
                type="number"
                id="discount_price"
                name="discount_price"
                value={formData.discount_price}
                onChange={(e) => setFormData({ ...formData, discount_price: e.target.value })}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="Sale price"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-1">
                Duration (minutes)
              </label>
              <input
                type="number"
                id="duration"
                name="duration"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="30"
              />
            </div>
            <div>
              <label htmlFor="buffer_mins" className="block text-sm font-medium text-gray-700 mb-1">
                Buffer Time (minutes)
              </label>
              <input
                type="number"
                id="buffer_mins"
                name="buffer_mins"
                value={formData.buffer_mins}
                onChange={(e) => setFormData({ ...formData, buffer_mins: e.target.value })}
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="0"
              />
            </div>
          </div>

          {/* Waitlist - Core MOT Feature */}
          <div className="p-4 bg-primary-50 border border-primary-200 rounded-lg space-y-4">
            <div className="flex items-center gap-2 text-primary-700">
              <Bell className="w-5 h-5" />
              <span className="font-medium">Waitlist Management</span>
            </div>
            <label className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg cursor-pointer hover:border-primary-300">
              <input
                type="checkbox"
                id="enable_waitlist"
                checked={formData.enable_waitlist}
                onChange={(e) => setFormData({ ...formData, enable_waitlist: e.target.checked })}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-900">Enable Waitlist</span>
                <p className="text-xs text-gray-500">Allow waitlist when fully booked</p>
              </div>
            </label>
            {formData.enable_waitlist && (
              <div>
                <label htmlFor="waitlist_limit" className="block text-sm font-medium text-gray-700 mb-1">
                  Waitlist Limit
                </label>
                <input
                  type="number"
                  id="waitlist_limit"
                  value={formData.waitlist_limit}
                  onChange={(e) => setFormData({ ...formData, waitlist_limit: e.target.value })}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Unlimited"
                />
              </div>
            )}
          </div>

          {/* Category */}
          {categories.length > 0 && (
            <div>
              <label htmlFor="category_id" className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                id="category_id"
                name="category_id"
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">No category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Tax Rate */}
          {taxGroups.length > 0 && (
            <div>
              <label htmlFor="tax_group_id" className="block text-sm font-medium text-gray-700 mb-1">
                Tax Rate
              </label>
              <select
                id="tax_group_id"
                name="tax_group_id"
                value={formData.tax_group_id}
                onChange={(e) => setFormData({ ...formData, tax_group_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">No tax</option>
                {taxGroups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.total_rate}% - {group.tax_type})
                  </option>
                ))}
              </select>
              {/* Tax Details Preview */}
              {formData.tax_group_id && (() => {
                const selectedTax = taxGroups.find(g => g.id.toString() === formData.tax_group_id);
                if (!selectedTax) return null;
                return (
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">{selectedTax.name}</span>
                      <span className="text-sm text-gray-500 capitalize">{selectedTax.tax_type}</span>
                    </div>
                    {selectedTax.components && selectedTax.components.length > 0 ? (
                      <div className="space-y-1">
                        {selectedTax.components.map((comp, idx) => (
                          <div key={idx} className="flex justify-between text-xs text-gray-600">
                            <span>{comp.name}</span>
                            <span>{comp.rate}%</span>
                          </div>
                        ))}
                        <div className="border-t border-gray-200 pt-1 mt-1 flex justify-between text-xs font-medium text-gray-700">
                          <span>Total</span>
                          <span>{selectedTax.total_rate}%</span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-gray-600">Total: {selectedTax.total_rate}%</div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Tags - Only shown in branch context */}
          {isBranchContext && tags.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleTagToggle(tag.id)}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      formData.tag_ids.includes(tag.id)
                        ? 'bg-primary-100 text-primary-700 border-2 border-primary-500'
                        : 'bg-gray-100 text-gray-700 border-2 border-transparent hover:bg-gray-200'
                    }`}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Layout Mapping - Only in branch context */}
          {isBranchContext && branchId && (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-gray-700">
                  <Layers className="w-5 h-5" />
                  <span className="font-medium">Layout Mapping</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAreaMapping(!showAreaMapping)}
                  className="text-sm text-primary-600 hover:text-primary-700"
                >
                  {showAreaMapping ? 'Hide' : 'Configure'}
                </button>
              </div>
              <p className="text-xs text-gray-500">
                Link this service to areas or specific stations (seats, tables, counters).
              </p>

              {/* Summary of linked items */}
              {!showAreaMapping && (
                <div className="flex flex-wrap gap-2">
                  {linkingMode === 'area' && areaLinks.map((link) => {
                    const area = serviceAreas.find((a: StationArea) => a.id === link.area_id);
                    return (
                      <span
                        key={link.area_id}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-primary-100 text-primary-700 rounded-full text-xs"
                      >
                        <Layers className="w-3 h-3" />
                        {area?.name || `Area ${link.area_id}`}
                      </span>
                    );
                  })}
                  {linkingMode === 'station' && stationLinks.map((link, idx) => {
                    const area = serviceAreas.find((a: StationArea) => a.id === link.area_id);
                    const station = areaStations.find((s: Station) => s.id === link.station_id);
                    return (
                      <span
                        key={`${link.area_id}-${link.station_id || 'area'}-${idx}`}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs"
                      >
                        {link.scope_type === 'AREA' ? <Layers className="w-3 h-3" /> : <Target className="w-3 h-3" />}
                        {link.scope_type === 'AREA'
                          ? (area?.name || `Area ${link.area_id}`)
                          : (station?.label || `Station ${link.station_id}`)}
                      </span>
                    );
                  })}
                  {linkingMode === 'area' && areaLinks.length === 0 && (
                    <span className="text-xs text-gray-400">No areas linked</span>
                  )}
                  {linkingMode === 'station' && stationLinks.length === 0 && (
                    <span className="text-xs text-gray-400">No stations linked</span>
                  )}
                </div>
              )}

              {/* Layout mapping editor */}
              {showAreaMapping && (
                <div className="space-y-4 pt-2 border-t border-gray-200">
                  {/* Linking Mode Toggle */}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setLinkingMode('area')}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        linkingMode === 'area'
                          ? 'bg-primary-600 text-white'
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Layers className="w-4 h-4" />
                      Whole Areas
                    </button>
                    <button
                      type="button"
                      onClick={() => setLinkingMode('station')}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        linkingMode === 'station'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Target className="w-4 h-4" />
                      Specific Stations
                    </button>
                  </div>

                  {/* Area-level linking */}
                  {linkingMode === 'area' && (
                    <div className="space-y-3">
                      <p className="text-xs text-gray-500">
                        Select entire areas. All stations in these areas will be available for this service.
                      </p>
                      {areaLinks.map((link, index) => {
                        const area = serviceAreas.find((a: StationArea) => a.id === link.area_id);
                        return (
                          <div key={link.area_id} className="flex items-center gap-2 p-2 bg-white rounded-lg border border-gray-200">
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm text-gray-900 truncate">
                                {area?.name || `Area ${link.area_id}`}
                              </div>
                              <div className="text-xs text-gray-500">
                                {area?.object_type || 'Unknown type'}
                              </div>
                            </div>
                            <select
                              value={link.placement_mode}
                              onChange={(e) => {
                                const newLinks = [...areaLinks];
                                newLinks[index] = { ...link, placement_mode: e.target.value as PlacementMode };
                                setAreaLinks(newLinks);
                              }}
                              className="text-xs px-2 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-primary-500"
                            >
                              <option value="PER_TABLE">Per Table</option>
                              <option value="PER_SEAT">Per Seat</option>
                              <option value="PER_COUNTER_SLOT">Per Counter</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => setAreaLinks(areaLinks.filter((_, i) => i !== index))}
                              className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                      {serviceAreas.filter((a: StationArea) => !areaLinks.some(l => l.area_id === a.id)).length > 0 && (
                        <select
                          className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              const areaId = parseInt(e.target.value);
                              const area = serviceAreas.find((a: StationArea) => a.id === areaId);
                              const defaultMode: PlacementMode =
                                area?.object_type === 'SEAT' ? PlacementMode.PER_SEAT :
                                area?.object_type === 'COUNTER' ? PlacementMode.PER_COUNTER_SLOT : PlacementMode.PER_TABLE;
                              setAreaLinks([...areaLinks, {
                                area_id: areaId,
                                placement_mode: defaultMode,
                                priority: areaLinks.length,
                                is_active: true,
                              }]);
                              e.target.value = '';
                            }
                          }}
                        >
                          <option value="">+ Add area...</option>
                          {serviceAreas
                            .filter((a: StationArea) => !areaLinks.some(l => l.area_id === a.id))
                            .map((area: StationArea) => (
                              <option key={area.id} value={area.id}>
                                {area.name} ({area.object_type || 'Unknown'})
                              </option>
                            ))}
                        </select>
                      )}
                    </div>
                  )}

                  {/* Station-level linking */}
                  {linkingMode === 'station' && (
                    <div className="space-y-3">
                      <p className="text-xs text-gray-500">
                        Select specific stations (seats, tables, counters) for this service.
                      </p>

                      {/* Area selector for station picking */}
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Select Area to Pick Stations From
                        </label>
                        <select
                          value={selectedAreaForStations || ''}
                          onChange={(e) => setSelectedAreaForStations(e.target.value ? parseInt(e.target.value) : null)}
                          className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                        >
                          <option value="">Choose an area...</option>
                          {serviceAreas.map((area: StationArea) => (
                            <option key={area.id} value={area.id}>
                              {area.name} ({area.object_type || 'Unknown'})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Station selection grid */}
                      {selectedAreaForStations && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-gray-700">
                              Available Stations ({areaStations.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (!stationLinks.some(l => l.area_id === selectedAreaForStations && l.scope_type === 'AREA')) {
                                  setStationLinks([...stationLinks, {
                                    area_id: selectedAreaForStations,
                                    scope_type: 'AREA' as ScopeType,
                                    priority: stationLinks.length,
                                    is_active: true,
                                  }]);
                                }
                              }}
                              className="text-xs px-2 py-1 bg-primary-100 text-primary-700 rounded hover:bg-primary-200"
                            >
                              + Add Whole Area
                            </button>
                          </div>

                          {/* Station grid */}
                          <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-2 bg-white rounded-lg border border-gray-200">
                            {areaStations.map((station: Station) => {
                              const isSelected = stationLinks.some(
                                l => l.station_id === station.id && l.scope_type === 'STATION'
                              );
                              return (
                                <button
                                  key={station.id}
                                  type="button"
                                  onClick={() => {
                                    if (isSelected) {
                                      setStationLinks(stationLinks.filter(
                                        l => !(l.station_id === station.id && l.scope_type === 'STATION')
                                      ));
                                    } else {
                                      setStationLinks([...stationLinks, {
                                        area_id: selectedAreaForStations,
                                        station_id: station.id,
                                        scope_type: 'STATION' as ScopeType,
                                        priority: stationLinks.length,
                                        is_active: true,
                                      }]);
                                    }
                                  }}
                                  className={`p-2 rounded-lg text-xs font-medium transition-colors ${
                                    isSelected
                                      ? 'bg-emerald-500 text-white'
                                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                  }`}
                                >
                                  <Grid3X3 className="w-4 h-4 mx-auto mb-1" />
                                  {station.label || `#${station.id}`}
                                </button>
                              );
                            })}
                            {areaStations.length === 0 && (
                              <div className="col-span-4 text-center py-4 text-xs text-gray-500">
                                No stations in this area
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Selected stations summary */}
                      {stationLinks.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-xs font-medium text-gray-700">Selected ({stationLinks.length})</span>
                          <div className="flex flex-wrap gap-1">
                            {stationLinks.map((link, idx) => {
                              const area = serviceAreas.find((a: StationArea) => a.id === link.area_id);
                              const station = areaStations.find((s: Station) => s.id === link.station_id);
                              return (
                                <span
                                  key={`${link.area_id}-${link.station_id || 'area'}-${idx}`}
                                  className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs"
                                >
                                  {link.scope_type === 'AREA' ? <Layers className="w-3 h-3" /> : <Target className="w-3 h-3" />}
                                  {link.scope_type === 'AREA'
                                    ? (area?.name || `Area ${link.area_id}`)
                                    : (station?.label || `Station ${link.station_id}`)}
                                  <button
                                    type="button"
                                    onClick={() => setStationLinks(stationLinks.filter((_, i) => i !== idx))}
                                    className="ml-1 text-emerald-500 hover:text-emerald-700"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {serviceAreas.length === 0 && (
                    <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
                      No service areas configured. Go to Stations → Floors & Areas to create service areas first.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Sessions Management - Only for session-type services */}
          {isSessionService && service?.id && (
            <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-700">
                  <Calendar className="w-5 h-5" />
                  <span className="font-medium">Sessions</span>
                  <span className="text-xs bg-indigo-200 text-indigo-700 px-2 py-0.5 rounded-full">
                    {sessions.length} session{sessions.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSessions(!showSessions)}
                  className="text-sm text-indigo-600 hover:text-indigo-700"
                >
                  {showSessions ? 'Hide' : 'Manage'}
                </button>
              </div>

              {showSessions && (
                <div className="space-y-4 pt-2 border-t border-indigo-200">
                  {/* Add/Edit Session Form */}
                  {showAddSession ? (
                    <div className="bg-white p-4 rounded-lg border border-indigo-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">
                          {editingSession ? 'Edit Session' : 'Add New Session'}
                        </span>
                        <button
                          type="button"
                          onClick={resetSessionForm}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                          <label className="block text-xs text-gray-600 mb-1">Session Name</label>
                          <input
                            type="text"
                            value={sessionForm.name}
                            onChange={(e) => setSessionForm({ ...sessionForm, name: e.target.value })}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                            placeholder={`${service.name} - Session`}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Date *</label>
                          <input
                            type="date"
                            value={sessionForm.session_date}
                            onChange={(e) => setSessionForm({ ...sessionForm, session_date: e.target.value })}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Start Time *</label>
                          <input
                            type="time"
                            value={sessionForm.start_time}
                            onChange={(e) => setSessionForm({ ...sessionForm, start_time: e.target.value })}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">End Time</label>
                          <input
                            type="time"
                            value={sessionForm.end_time}
                            onChange={(e) => setSessionForm({ ...sessionForm, end_time: e.target.value })}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Price</label>
                          <input
                            type="number"
                            value={sessionForm.base_price}
                            onChange={(e) => setSessionForm({ ...sessionForm, base_price: e.target.value })}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                            placeholder="0.00"
                            step="0.01"
                            min="0"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Max Tickets/Booking</label>
                          <input
                            type="number"
                            value={sessionForm.max_tickets_per_booking}
                            onChange={(e) => setSessionForm({ ...sessionForm, max_tickets_per_booking: e.target.value })}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                            placeholder="10"
                            min="1"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={resetSessionForm}
                          className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={editingSession ? handleUpdateSession : handleAddSession}
                          disabled={createSessionMutation.isPending || updateSessionMutation.isPending}
                          className="px-4 py-1.5 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {createSessionMutation.isPending || updateSessionMutation.isPending
                            ? 'Saving...'
                            : editingSession ? 'Update' : 'Add Session'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowAddSession(true)}
                      className="flex items-center gap-2 w-full px-3 py-2 text-sm text-indigo-600 bg-white border border-dashed border-indigo-300 rounded-lg hover:bg-indigo-50"
                    >
                      <Plus className="w-4 h-4" />
                      Add Session
                    </button>
                  )}

                  {/* Sessions List */}
                  {sessionsLoading ? (
                    <div className="text-center py-4 text-sm text-gray-500">Loading sessions...</div>
                  ) : sessions.length > 0 ? (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {sessions.map((session) => (
                        <div
                          key={session.id}
                          className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm text-gray-800">
                                {session.name || `Session ${session.id}`}
                              </span>
                              <span className={`text-xs px-2 py-0.5 rounded-full ${
                                session.status === 'on_sale' ? 'bg-green-100 text-green-700' :
                                session.status === 'sold_out' ? 'bg-red-100 text-red-700' :
                                session.status === 'cancelled' ? 'bg-gray-100 text-gray-700' :
                                session.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                                'bg-yellow-100 text-yellow-700'
                              }`}>
                                {session.status}
                              </span>
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              {session.session_date} • {session.start_time}
                              {session.end_time && ` - ${session.end_time}`}
                              {session.base_price > 0 && ` • $${session.base_price}`}
                            </div>
                            <div className="text-xs text-gray-400 mt-0.5">
                              {session.available_seats}/{session.total_seats} available
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleEditSession(session)}
                              className="p-1.5 text-gray-400 hover:text-indigo-600 rounded"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSession(session.id)}
                              disabled={deleteSessionMutation.isPending}
                              className="p-1.5 text-gray-400 hover:text-red-600 rounded disabled:opacity-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-sm text-gray-500">
                      No sessions yet. Add your first session above.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Advanced Settings Toggle */}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-2 w-full px-4 py-3 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
          >
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            Advanced Settings
          </button>

          {showAdvanced && (
            <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              {/* Availability Windows */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700">Availability Window</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="start_time" className="block text-xs text-gray-600 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      id="start_time"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="end_time" className="block text-xs text-gray-600 mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      id="end_time"
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                </div>
              </div>

              {/* Capacity Settings */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700">Capacity Settings</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="max_per_slot" className="block text-xs text-gray-600 mb-1">
                      Max Per Slot
                    </label>
                    <input
                      type="number"
                      id="max_per_slot"
                      value={formData.max_per_slot}
                      onChange={(e) => setFormData({ ...formData, max_per_slot: e.target.value })}
                      min="1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      placeholder="1"
                    />
                  </div>
                  <div>
                    <label htmlFor="total_capacity" className="block text-xs text-gray-600 mb-1">
                      Daily Capacity
                    </label>
                    <input
                      type="number"
                      id="total_capacity"
                      value={formData.total_capacity}
                      onChange={(e) => setFormData({ ...formData, total_capacity: e.target.value })}
                      min="1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      placeholder="Unlimited"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 mt-3">
                  <input
                    type="checkbox"
                    id="requires_staff"
                    checked={formData.requires_staff}
                    onChange={(e) => setFormData({ ...formData, requires_staff: e.target.checked })}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">Requires Staff Assignment</span>
                </label>
              </div>
            </div>
          )}

          {/* Active Status */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
            />
            <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
              Active (visible to customers)
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Updating...' : 'Update Service'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

