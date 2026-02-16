'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@mot/api-client/core';

// ============================================
// TypeScript Interfaces
// ============================================

export interface ServiceCategory {
  id?: number;
  business_id: number;
  name: string;
  description?: string;
  sort_order?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ServiceTag {
  id?: number;
  business_id: number;
  name: string;
  color?: string;
  tag_type?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Service {
  id?: number;
  business_id: number;
  category_id?: number;
  name: string;
  description?: string;
  // Pricing
  base_price?: number;
  discount_price?: number;
  // Duration & Buffer
  duration_mins?: number;
  buffer_mins?: number;
  // Service Type
  service_type?: 'appointment' | 'reservation' | 'booking' | 'other';
  service_type_other?: string;
  // Availability Windows
  start_time?: string;
  end_time?: string;
  // Capacity & Staff
  requires_staff?: boolean;
  max_per_slot?: number;
  total_capacity?: number;
  // Queue & Waitlist (Core MOT features)
  enable_queue?: boolean;
  enable_waitlist?: boolean;
  waitlist_limit?: number;
  // Tax Configuration
  tax_group_id?: number;
  // Status
  is_active?: boolean;
  is_draft?: boolean;
  image_url?: string;
  created_at?: string;
  updated_at?: string;
  tag_ids?: number[];
  // Populated fields
  category?: ServiceCategory;
  tags?: ServiceTag[];
}

// ============================================
// API Functions (defined inline to bypass barrel optimization)
// ============================================

const serviceCategoryApi = {
  create: async (data: Partial<ServiceCategory> & { branch_id?: number; parent_category_id?: number }): Promise<ServiceCategory> => {
    // Backend expects business_id as query parameter, not in body
    const { business_id, ...bodyData } = data;
    const response: any = await apiClient.post('/service-categories', bodyData, {
      params: { business_id },
    });
    console.log('[serviceCategoryApi] create response:', response);
    // Backend returns: { is_error, message, data }
    return response.data || response;
  },
  getByBusiness: async (businessId: number, branchId?: number): Promise<ServiceCategory[]> => {
    const params: any = { business_id: businessId };
    if (branchId) params.branch_id = branchId;

    const response: any = await apiClient.get('/service-categories', { params });

    console.log('[serviceCategoryApi] Raw response:', response);

    // HTTP client now extracts inner data, so response is { categories: [], total_count, ... }
    if (response?.categories && Array.isArray(response.categories)) {
      console.log('[serviceCategoryApi] ✅ Returning categories:', response.categories);
      return response.categories;
    }

    // Fallback: if response is already an array
    if (Array.isArray(response)) {
      console.log('[serviceCategoryApi] ✅ Response is array:', response);
      return response;
    }

    console.error('[serviceCategoryApi] ❌ Unexpected response format:', response);
    return [];
  },
  update: async (id: number, data: Partial<ServiceCategory>): Promise<ServiceCategory> => {
    const { business_id, ...bodyData } = data;
    const response: any = await apiClient.put(`/service-categories/${id}`, bodyData, {
      params: { business_id },
    });
    return response.data || response;
  },
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/service-categories/${id}`);
  },
};

const serviceTagApi = {
  create: async (data: Partial<ServiceTag> & { branch_id?: number; parent_tag_id?: number; applies_to?: string }): Promise<ServiceTag> => {
    // Backend expects business_id in the request body for service tags
    const response: any = await apiClient.post('/tags', data);
    console.log('[serviceTagApi] create response:', response);
    // HTTP client now extracts inner data, so response is { tag: {...} }
    if (response?.tag) {
      console.log('[serviceTagApi] ✅ Returning tag:', response.tag);
      return response.tag;
    }
    // Fallback for direct tag object
    return response;
  },
  getByBusiness: async (businessId: number, branchId?: number, appliesTo?: string): Promise<ServiceTag[]> => {
    const params: any = { business_id: businessId };
    if (branchId) params.branch_id = branchId;
    if (appliesTo) params.applies_to = appliesTo;

    const response: any = await apiClient.get('/tags', { params });
    console.log('[serviceTagApi] getByBusiness response:', response);

    // HTTP client now extracts inner data, so response is { tags: [], total_count, ... }
    if (response?.tags && Array.isArray(response.tags)) {
      console.log('[serviceTagApi] ✅ Returning tags:', response.tags);
      return response.tags;
    }

    // Fallback: if response is already an array
    if (Array.isArray(response)) {
      console.log('[serviceTagApi] ✅ Response is array:', response);
      return response;
    }

    console.error('[serviceTagApi] ❌ Unexpected response format:', response);
    return [];
  },
  update: async (id: number, data: Partial<ServiceTag>): Promise<ServiceTag> => {
    const { business_id, ...bodyData } = data;
    const response: any = await apiClient.put(`/tags/${id}`, bodyData, {
      params: { business_id },
    });
    console.log('[serviceTagApi] update response:', response);
    // HTTP client now extracts inner data, so response is { tag: {...} }
    if (response?.tag) {
      console.log('[serviceTagApi] ✅ Returning updated tag:', response.tag);
      return response.tag;
    }
    // Fallback for direct tag object
    return response.data || response;
  },
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/tags/${id}`);
  },
};

const serviceApi = {
  create: async (data: Partial<Service> & { tag_ids?: number[]; branch_id?: number; parent_service_id?: number }): Promise<Service> => {
    // Backend expects business_id as query parameter, not in body
    const { business_id, ...bodyData } = data;
    const response = await apiClient.post<Service>('/services', bodyData, {
      params: { business_id },
    });
    return response;
  },
  getById: async (id: number): Promise<Service> => {
    const response = await apiClient.get<Service>(`/services/${id}`);
    return response;
  },
  getByBusiness: async (businessId: number, branchId?: number): Promise<Service[]> => {
    const params: any = { business_id: businessId };
    if (branchId) params.branch_id = branchId;

    const response = await apiClient.get<{ services: Service[] }>('/services', { params });
    return (response as any)?.services || [];
  },
  getByCategory: async (categoryId: number): Promise<Service[]> => {
    const response = await apiClient.get<{ services: Service[] }>(`/service-categories/${categoryId}/services`);
    return (response as any)?.services || [];
  },
  update: async (id: number, data: Partial<Service> & { tag_ids?: number[] }): Promise<Service> => {
    const { business_id, ...bodyData } = data;
    const response = await apiClient.put<Service>(`/services/${id}`, bodyData, {
      params: { business_id },
    });
    return response;
  },
  bulkCreate: async (services: Service[]): Promise<Service[]> => {
    const response = await apiClient.post<Service[]>('/services/bulk', { services });
    return response || [];
  },
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/services/${id}`);
  },
};

// ============================================
// Query Keys
// ============================================

export const serviceKeys = {
  all: ['services'] as const,
  list: (businessId: number) => [...serviceKeys.all, 'list', businessId] as const,
  detail: (serviceId: number) => [...serviceKeys.all, 'detail', serviceId] as const,
  byCategory: (categoryId: number) => [...serviceKeys.all, 'byCategory', categoryId] as const,
  categories: (businessId: number) => [...serviceKeys.all, 'categories', businessId] as const,
  tags: (businessId: number) => [...serviceKeys.all, 'tags', businessId] as const,
};

// ============================================
// Service Hooks
// ============================================

/**
 * Get all services for a business (optionally filtered by branch)
 */
export function useServices(businessId: number, options?: { enabled?: boolean; branchId?: number }) {
  return useQuery({
    queryKey: options?.branchId
      ? [...serviceKeys.list(businessId), 'branch', options.branchId]
      : serviceKeys.list(businessId),
    queryFn: () => serviceApi.getByBusiness(businessId, options?.branchId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Get single service
 */
export function useService(serviceId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: serviceKeys.detail(serviceId),
    queryFn: () => serviceApi.getById(serviceId),
    enabled: options?.enabled !== false && !!serviceId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get services by category
 */
export function useServicesByCategory(categoryId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: serviceKeys.byCategory(categoryId),
    queryFn: () => serviceApi.getByCategory(categoryId),
    enabled: options?.enabled !== false && !!categoryId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Create service
 */
export function useCreateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Service & { tag_ids?: number[] }) => serviceApi.create(data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: serviceKeys.list(data.business_id) });
      }
      if (data.category_id) {
        queryClient.invalidateQueries({ queryKey: serviceKeys.byCategory(data.category_id) });
      }
    },
  });
}

/**
 * Bulk create services
 */
export function useBulkCreateServices() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ services, businessId }: { services: Service[]; businessId: number }) =>
      serviceApi.bulkCreate(services),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.list(variables.businessId) });
    },
  });
}

/**
 * Update service
 */
export function useUpdateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ serviceId, data }: { serviceId: number; data: Partial<Service> & { tag_ids?: number[] } }) =>
      serviceApi.update(serviceId, data),
    onSuccess: (data) => {
      if (data.id) {
        queryClient.invalidateQueries({ queryKey: serviceKeys.detail(data.id) });
      }
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: serviceKeys.list(data.business_id) });
      }
      if (data.category_id) {
        queryClient.invalidateQueries({ queryKey: serviceKeys.byCategory(data.category_id) });
      }
    },
  });
}

/**
 * Delete service
 */
export function useDeleteService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ serviceId, businessId }: { serviceId: number; businessId: number }) =>
      serviceApi.delete(serviceId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.detail(variables.serviceId) });
      queryClient.invalidateQueries({ queryKey: serviceKeys.list(variables.businessId) });
    },
  });
}

// ============================================
// Service Category Hooks
// ============================================

/**
 * Get service categories for a business (optionally filtered by branch)
 */
export function useServiceCategories(businessId: number, options?: { enabled?: boolean; branchId?: number }) {
  return useQuery({
    queryKey: options?.branchId
      ? [...serviceKeys.categories(businessId), 'branch', options.branchId]
      : serviceKeys.categories(businessId),
    queryFn: () => serviceCategoryApi.getByBusiness(businessId, options?.branchId),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

/**
 * Create service category
 */
export function useCreateServiceCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => serviceCategoryApi.create(data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: serviceKeys.categories(data.business_id) });
      }
    },
  });
}

/**
 * Update service category
 */
export function useUpdateServiceCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, data }: { categoryId: number; data: any }) =>
      serviceCategoryApi.update(categoryId, data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: serviceKeys.categories(data.business_id) });
      }
    },
  });
}

/**
 * Delete service category
 */
export function useDeleteServiceCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, businessId }: { categoryId: number; businessId: number }) =>
      serviceCategoryApi.delete(categoryId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.categories(variables.businessId) });
    },
  });
}

// ============================================
// Service Tag Hooks
// ============================================

/**
 * Get service tags for a business (optionally filtered by branch and applies_to)
 */
export function useServiceTags(businessId: number, options?: { enabled?: boolean; branchId?: number; appliesTo?: string }) {
  return useQuery({
    queryKey: options?.branchId
      ? [...serviceKeys.tags(businessId), 'branch', options.branchId, options.appliesTo || 'all']
      : [...serviceKeys.tags(businessId), options?.appliesTo || 'all'],
    queryFn: () => serviceTagApi.getByBusiness(businessId, options?.branchId, options?.appliesTo),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

/**
 * Create service tag
 */
export function useCreateServiceTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => serviceTagApi.create(data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: serviceKeys.tags(data.business_id) });
      }
    },
  });
}

/**
 * Update service tag
 */
export function useUpdateServiceTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tagId, data }: { tagId: number; data: any }) => serviceTagApi.update(tagId, data),
    onSuccess: (data) => {
      if (data.business_id) {
        queryClient.invalidateQueries({ queryKey: serviceKeys.tags(data.business_id) });
      }
    },
  });
}

/**
 * Delete service tag
 */
export function useDeleteServiceTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tagId, businessId }: { tagId: number; businessId: number }) => serviceTagApi.delete(tagId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.tags(variables.businessId) });
    },
  });
}

// ============================================
// Session Hooks (for session-based services)
// ============================================

import { bookingApi, Session, SessionSeat, CreateSessionRequest, UpdateSessionRequest, ReserveSessionSeatsRequest, ReserveSessionSeatsResponse } from '@mot/api-client';

export const sessionKeys = {
  all: ['sessions'] as const,
  list: (branchId: number) => [...sessionKeys.all, 'list', branchId] as const,
  byService: (branchId: number, serviceId: number) => [...sessionKeys.all, 'byService', branchId, serviceId] as const,
  byDate: (branchId: number, date: string) => [...sessionKeys.all, 'byDate', branchId, date] as const,
  detail: (sessionId: number) => [...sessionKeys.all, 'detail', sessionId] as const,
  seats: (sessionId: number) => [...sessionKeys.all, 'seats', sessionId] as const,
};

/**
 * Get all sessions for a branch (optionally filtered by service or date)
 */
export function useSessions(branchId: number, options?: { enabled?: boolean; serviceId?: number; date?: string }) {
  const queryKey = options?.serviceId
    ? sessionKeys.byService(branchId, options.serviceId)
    : options?.date
      ? sessionKeys.byDate(branchId, options.date)
      : sessionKeys.list(branchId);

  return useQuery({
    queryKey,
    queryFn: () => bookingApi.getSessions(branchId, options?.serviceId, options?.date),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 2 * 60 * 1000, // 2 minutes (sessions change more frequently)
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Get single session by ID
 */
export function useSession(sessionId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: sessionKeys.detail(sessionId),
    queryFn: () => bookingApi.getSessionById(sessionId),
    enabled: options?.enabled !== false && !!sessionId,
    staleTime: 1 * 60 * 1000, // 1 minute
  });
}

/**
 * Get seats for a session
 */
export function useSessionSeats(sessionId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: sessionKeys.seats(sessionId),
    queryFn: () => bookingApi.getSessionSeats(sessionId),
    enabled: options?.enabled !== false && !!sessionId,
    staleTime: 30 * 1000, // 30 seconds (seats change frequently)
    refetchInterval: 30 * 1000, // Auto-refresh every 30 seconds
  });
}

/**
 * Create session
 */
export function useCreateSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateSessionRequest }) =>
      bookingApi.createSession(businessId, data),
    onSuccess: (data) => {
      if (data.branch_id) {
        queryClient.invalidateQueries({ queryKey: sessionKeys.list(data.branch_id) });
        if (data.service_id) {
          queryClient.invalidateQueries({ queryKey: sessionKeys.byService(data.branch_id, data.service_id) });
        }
      }
    },
  });
}

/**
 * Update session
 */
export function useUpdateSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, data }: { sessionId: number; data: UpdateSessionRequest }) =>
      bookingApi.updateSession(sessionId, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: sessionKeys.detail(data.id) });
      if (data.branch_id) {
        queryClient.invalidateQueries({ queryKey: sessionKeys.list(data.branch_id) });
        if (data.service_id) {
          queryClient.invalidateQueries({ queryKey: sessionKeys.byService(data.branch_id, data.service_id) });
        }
      }
    },
  });
}

/**
 * Delete session
 */
export function useDeleteSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, branchId, serviceId }: { sessionId: number; branchId: number; serviceId?: number }) =>
      bookingApi.deleteSession(sessionId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: sessionKeys.detail(variables.sessionId) });
      queryClient.invalidateQueries({ queryKey: sessionKeys.list(variables.branchId) });
      if (variables.serviceId) {
        queryClient.invalidateQueries({ queryKey: sessionKeys.byService(variables.branchId, variables.serviceId) });
      }
    },
  });
}

/**
 * Reserve seats for a session
 */
export function useReserveSessionSeats() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, data }: { sessionId: number; data: ReserveSessionSeatsRequest }) =>
      bookingApi.reserveSessionSeats(sessionId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: sessionKeys.seats(variables.sessionId) });
      queryClient.invalidateQueries({ queryKey: sessionKeys.detail(variables.sessionId) });
    },
  });
}

// Re-export session types for convenience
export type { Session, SessionSeat, CreateSessionRequest, UpdateSessionRequest, ReserveSessionSeatsRequest, ReserveSessionSeatsResponse };

