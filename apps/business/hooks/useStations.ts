'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { stationService } from '@mot/api-client';
import type {
  StationStatus,
  StationStatusTransition,
  StationArea,
  Station,
  StationSession,
  StationBoardResponse,
  CreateStationStatusRequest,
  UpdateStationStatusRequest,
  CreateStationStatusTransitionRequest,
  UpdateStationStatusTransitionRequest,
  ValidateTransitionRequest,
  ValidateTransitionResponse,
  CreateStationAreaRequest,
  UpdateStationAreaRequest,
  CreateStationRequest,
  UpdateStationRequest,
  CreateStationSessionRequest,
  UpdateStationSessionRequest,
  GetStationAnalyticsRequest,
  // Layout types
  UpdateStationLayoutRequest,
  BulkUpdateStationLayoutsRequest,
  CreateStationLayoutConfigRequest,
  UpdateStationLayoutConfigRequest,
  FindAvailableStationsRequest,
  // Assignment types
  AutoAssignStationRequest,
  AssignStationRequest,
  UnassignStationRequest,
  // Floor types
  CreateFloorRequest,
  UpdateFloorRequest,
  // Service Area Link types
  ServiceAreaLink,
  CreateServiceAreaLinkRequest,
  UpdateServiceAreaLinkRequest,
  BulkServiceAreaLinkRequest,
  // Service Station Link types (granular station-level linking)
  ServiceStationLink,
  CreateServiceStationLinkRequest,
  UpdateServiceStationLinkRequest,
  BulkServiceStationLinkRequest,
  // Area Hierarchy and Allocation types
  AreaAllocationResponse,
  AreaLoadResponse,
  AreaCapacityResponse,
  AreaHierarchyResponse,
  // Bulk creation types
  BulkCreateSeatsRequest,
  BulkCreateTablesRequest,
  // Floor Plan types
  FloorPlan,
  FloorPlanListItem,
  CreateFloorPlanRequest,
  UpdateFloorPlanRequest,
  // Layout V2 types (HTML+SVG editor)
  StationLayoutV2DTO,
  StationLayoutV2ListResponse,
  CreateStationLayoutV2Request,
  UpdateStationLayoutV2Request,
} from '@mot/types';

// ============================================
// Query Keys
// ============================================

export const stationKeys = {
  all: ['stations'] as const,
  statuses: (businessId: number) => [...stationKeys.all, 'statuses', businessId] as const,
  status: (statusId: number) => [...stationKeys.all, 'status', statusId] as const,
  transitions: (businessId: number) => [...stationKeys.all, 'transitions', businessId] as const,
  transitionsFromStatus: (businessId: number, statusId: number) => [...stationKeys.all, 'transitions', businessId, 'from', statusId] as const,
  floors: (branchId: number) => [...stationKeys.all, 'floors', branchId] as const,
  floor: (floorId: number) => [...stationKeys.all, 'floor', floorId] as const,
  areas: (businessId: number, branchId: number) => [...stationKeys.all, 'areas', businessId, branchId] as const,
  stations: (businessId: number, branchId: number) => [...stationKeys.all, 'list', businessId, branchId] as const,
  station: (stationId: number) => [...stationKeys.all, 'detail', stationId] as const,
  board: (businessId: number, branchId: number) => [...stationKeys.all, 'board', businessId, branchId] as const,
  groupsBoard: (businessId: number, branchId: number) => [...stationKeys.all, 'groupsBoard', businessId, branchId] as const,
  groups: (branchId: number) => [...stationKeys.all, 'groups', branchId] as const,
  seatsForGroup: (groupId: number) => [...stationKeys.all, 'seatsForGroup', groupId] as const,
  sessions: (businessId: number, branchId: number, stationId: number) => [...stationKeys.all, 'sessions', businessId, branchId, stationId] as const,
  activeSession: (businessId: number, branchId: number, stationId: number) => [...stationKeys.all, 'activeSession', businessId, branchId, stationId] as const,
  analytics: (businessId: number, startDate: string, endDate: string) => [...stationKeys.all, 'analytics', businessId, startDate, endDate] as const,
  // Service Area Links
  serviceAreaLinks: (serviceId: number) => [...stationKeys.all, 'serviceAreaLinks', serviceId] as const,
  areaServiceLinks: (areaId: number) => [...stationKeys.all, 'areaServiceLinks', areaId] as const,
  serviceAreaLink: (linkId: number) => [...stationKeys.all, 'serviceAreaLink', linkId] as const,
  // Service Station Links (granular station-level linking)
  serviceStationLinks: (serviceId: number) => [...stationKeys.all, 'serviceStationLinks', serviceId] as const,
  areaStationLinks: (areaId: number) => [...stationKeys.all, 'areaStationLinks', areaId] as const,
  stationServiceLinks: (stationId: number) => [...stationKeys.all, 'stationServiceLinks', stationId] as const,
  serviceStationLink: (linkId: number) => [...stationKeys.all, 'serviceStationLink', linkId] as const,
  // Area Hierarchy and Allocation
  areaHierarchy: (branchId: number) => [...stationKeys.all, 'areaHierarchy', branchId] as const,
  serviceAreas: (branchId: number) => [...stationKeys.all, 'serviceAreas', branchId] as const,
  areasByFloor: (floorId: number) => [...stationKeys.all, 'areasByFloor', floorId] as const,
  rootAreasByFloor: (floorId: number) => [...stationKeys.all, 'rootAreasByFloor', floorId] as const,
  childAreas: (areaId: number) => [...stationKeys.all, 'childAreas', areaId] as const,
  descendantAreas: (areaId: number) => [...stationKeys.all, 'descendantAreas', areaId] as const,
  areaLoad: (areaId: number, serviceId: number) => [...stationKeys.all, 'areaLoad', areaId, serviceId] as const,
  areaCapacity: (areaId: number) => [...stationKeys.all, 'areaCapacity', areaId] as const,
  // Floor Plans (SVG-based visual layout)
  floorPlans: (branchId: number) => [...stationKeys.all, 'floorPlans', branchId] as const,
  floorPlan: (planId: number) => [...stationKeys.all, 'floorPlan', planId] as const,
  defaultFloorPlan: (branchId: number) => [...stationKeys.all, 'defaultFloorPlan', branchId] as const,
  // Layout V2 (HTML+SVG editor)
  layoutsV2: (branchId: number) => [...stationKeys.all, 'layoutsV2', branchId] as const,
  layoutV2: (layoutId: number) => [...stationKeys.all, 'layoutV2', layoutId] as const,
  defaultLayoutV2: (branchId: number) => [...stationKeys.all, 'defaultLayoutV2', branchId] as const,
};

// ============================================
// Station Status Hooks
// ============================================

/**
 * Get all station statuses for a business
 */
export function useStationStatuses(businessId: number, options?: { enabled?: boolean; activeOnly?: boolean }) {
  return useQuery({
    queryKey: stationKeys.statuses(businessId),
    queryFn: () => stationService.getStatuses(businessId, options?.activeOnly),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Create a new station status
 */
export function useCreateStationStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateStationStatusRequest }) =>
      stationService.createStatus(businessId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.statuses(variables.businessId) });
    },
  });
}

/**
 * Update a station status
 */
export function useUpdateStationStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ statusId, data }: { statusId: number; data: UpdateStationStatusRequest }) =>
      stationService.updateStatus(statusId, data),
    onSuccess: () => {
      // Invalidate all status queries since we don't know the businessId
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

/**
 * Delete a station status
 */
export function useDeleteStationStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (statusId: number) => stationService.deleteStatus(statusId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

/**
 * Seed default station statuses
 */
export function useSeedDefaultStationStatuses() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (businessId: number) => stationService.seedDefaultStatuses(businessId),
    onSuccess: (_, businessId) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.statuses(businessId) });
    },
  });
}

// ============================================
// Floor Hooks
// ============================================

/**
 * Get all floors for a branch
 */
export function useFloors(branchId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: stationKeys.floors(branchId),
    queryFn: () => stationService.getFloors(branchId),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Get a floor by ID
 */
export function useFloor(floorId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: stationKeys.floor(floorId),
    queryFn: () => stationService.getFloorById(floorId),
    enabled: options?.enabled !== false && !!floorId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Get floor wizard status (for step gating)
 */
export function useFloorStatus(floorId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...stationKeys.floor(floorId), 'status'],
    queryFn: () => stationService.getFloorStatus(floorId),
    enabled: options?.enabled !== false && !!floorId,
    staleTime: 30 * 1000, // 30 seconds - status can change frequently
    gcTime: 60 * 1000,
  });
}

/**
 * Create a new floor
 */
export function useCreateFloor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, data }: { businessId: number; branchId: number; data: CreateFloorRequest }) =>
      stationService.createFloor(businessId, branchId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.floors(variables.branchId) });
    },
  });
}

/**
 * Update a floor
 */
export function useUpdateFloor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ floorId, branchId, data }: { floorId: number; branchId: number; data: UpdateFloorRequest }) =>
      stationService.updateFloor(floorId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.floors(variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.floor(variables.floorId) });
    },
  });
}

/**
 * Delete a floor
 */
export function useDeleteFloor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ floorId, branchId }: { floorId: number; branchId: number }) =>
      stationService.deleteFloor(floorId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.floors(variables.branchId) });
    },
  });
}

// ============================================
// Station Area Hooks
// ============================================

/**
 * Get all station areas for a branch
 */
export function useStationAreas(businessId: number, branchId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: stationKeys.areas(businessId, branchId),
    queryFn: () => stationService.getAreas(branchId),
    enabled: options?.enabled !== false && !!businessId && !!branchId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Create a new station area
 */
export function useCreateStationArea() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, data }: { businessId: number; branchId: number; data: CreateStationAreaRequest }) =>
      stationService.createArea(businessId, branchId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.areas(variables.businessId, variables.branchId) });
    },
  });
}

/**
 * Update a station area
 */
export function useUpdateStationArea() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, areaId, data }: { businessId: number; branchId: number; areaId: number; data: UpdateStationAreaRequest }) =>
      stationService.updateArea(businessId, branchId, areaId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.areas(variables.businessId, variables.branchId) });
    },
  });
}

/**
 * Delete a station area
 */
export function useDeleteStationArea() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, areaId }: { businessId: number; branchId: number; areaId: number }) =>
      stationService.deleteArea(businessId, branchId, areaId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.areas(variables.businessId, variables.branchId) });
    },
  });
}

// ============================================
// Station Hooks
// ============================================

/**
 * Get all stations for a branch
 */
export function useStations(businessId: number, branchId: number, areaId?: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...stationKeys.stations(businessId, branchId), areaId],
    queryFn: () => stationService.getStations(businessId, branchId, areaId),
    enabled: options?.enabled !== false && !!businessId && !!branchId,
    staleTime: 30 * 1000, // 30 seconds for live data
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get station board (live view)
 */
export function useStationBoard(businessId: number, branchId: number, options?: { enabled?: boolean; refetchInterval?: number }) {
  return useQuery({
    queryKey: stationKeys.board(businessId, branchId),
    queryFn: () => stationService.getStationBoard(businessId, branchId),
    enabled: options?.enabled !== false && !!businessId && !!branchId,
    staleTime: 10 * 1000, // 10 seconds for live data
    gcTime: 60 * 1000,
    refetchInterval: options?.refetchInterval ?? 30000, // Auto-refresh every 30 seconds
  });
}

/**
 * Create a new station
 */
export function useCreateStation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, data }: { businessId: number; branchId: number; data: CreateStationRequest }) =>
      stationService.createStation(businessId, branchId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.stations(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.board(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.groupsBoard(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.groups(variables.branchId) });
    },
  });
}

/**
 * Update a station
 */
export function useUpdateStation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, stationId, data }: { businessId: number; branchId: number; stationId: number; data: UpdateStationRequest }) =>
      stationService.updateStation(businessId, branchId, stationId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.stations(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.board(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.groupsBoard(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.groups(variables.branchId) });
    },
  });
}

/**
 * Delete a station
 */
export function useDeleteStation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, stationId }: { businessId: number; branchId: number; stationId: number }) =>
      stationService.deleteStation(businessId, branchId, stationId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.stations(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.board(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.groupsBoard(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.groups(variables.branchId) });
    },
  });
}

/**
 * Bulk create seats (theatre-style)
 */
export function useBulkCreateSeats() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, data }: { businessId: number; branchId: number; data: BulkCreateSeatsRequest }) =>
      stationService.bulkCreateSeats(businessId, branchId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.stations(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.board(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.groupsBoard(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.groups(variables.branchId) });
    },
  });
}

/**
 * Bulk create tables (restaurant-style)
 */
export function useBulkCreateTables() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, branchId, data }: { businessId: number; branchId: number; data: BulkCreateTablesRequest }) =>
      stationService.bulkCreateTables(businessId, branchId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.stations(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.board(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.groupsBoard(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.groups(variables.branchId) });
    },
  });
}

// ============================================
// Station Status Transition Hooks
// ============================================

/**
 * Get all station status transitions for a business
 */
export function useStationTransitions(businessId: number, options?: { enabled?: boolean; activeOnly?: boolean }) {
  return useQuery({
    queryKey: stationKeys.transitions(businessId),
    queryFn: () => stationService.getTransitions(businessId, options?.activeOnly),
    enabled: options?.enabled !== false && !!businessId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Get transitions from a specific status
 */
export function useTransitionsFromStatus(businessId: number, statusId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: stationKeys.transitionsFromStatus(businessId, statusId),
    queryFn: () => stationService.getTransitionsFromStatus(businessId, statusId),
    enabled: options?.enabled !== false && !!businessId && !!statusId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Create a new station status transition
 */
export function useCreateStationTransition() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: CreateStationStatusTransitionRequest }) =>
      stationService.createTransition(businessId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.transitions(variables.businessId) });
    },
  });
}

/**
 * Update a station status transition
 */
export function useUpdateStationTransition() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ transitionId, data }: { transitionId: number; data: UpdateStationStatusTransitionRequest }) =>
      stationService.updateTransition(transitionId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

/**
 * Delete a station status transition
 */
export function useDeleteStationTransition() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (transitionId: number) => stationService.deleteTransition(transitionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

/**
 * Validate a transition
 */
export function useValidateTransition() {
  return useMutation({
    mutationFn: ({ businessId, data }: { businessId: number; data: ValidateTransitionRequest }) =>
      stationService.validateTransition(businessId, data),
  });
}

/**
 * Seed default transitions
 */
export function useSeedDefaultTransitions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (businessId: number) => stationService.seedDefaultTransitions(businessId),
    onSuccess: (_, businessId) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.transitions(businessId) });
    },
  });
}

// ============================================
// Station Session Hooks
// ============================================

/**
 * Get sessions for a station
 */
export function useStationSessions(
  businessId: number,
  branchId: number,
  stationId: number,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: stationKeys.sessions(businessId, branchId, stationId),
    queryFn: () => stationService.getSessions(businessId, branchId, stationId),
    enabled: options?.enabled !== false && !!businessId && !!branchId && !!stationId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get active session for a station
 */
export function useActiveSession(
  businessId: number,
  branchId: number,
  stationId: number,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: stationKeys.activeSession(businessId, branchId, stationId),
    queryFn: () => stationService.getActiveSession(businessId, branchId, stationId),
    enabled: options?.enabled !== false && !!businessId && !!branchId && !!stationId,
    staleTime: 10 * 1000,
    gcTime: 60 * 1000,
  });
}

/**
 * Start a new session
 */
export function useStartSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      branchId,
      stationId,
      data,
    }: {
      businessId: number;
      branchId: number;
      stationId: number;
      data: CreateStationSessionRequest;
    }) => stationService.startSession(businessId, branchId, stationId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.sessions(variables.businessId, variables.branchId, variables.stationId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.activeSession(variables.businessId, variables.branchId, variables.stationId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.board(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.stations(variables.businessId, variables.branchId) });
    },
  });
}

/**
 * Update a session
 */
export function useUpdateSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      branchId,
      stationId,
      sessionId,
      data,
    }: {
      businessId: number;
      branchId: number;
      stationId: number;
      sessionId: number;
      data: UpdateStationSessionRequest;
    }) => stationService.updateSession(businessId, branchId, stationId, sessionId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.sessions(variables.businessId, variables.branchId, variables.stationId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.activeSession(variables.businessId, variables.branchId, variables.stationId) });
    },
  });
}

/**
 * End a session
 */
export function useEndSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      branchId,
      stationId,
      sessionId,
    }: {
      businessId: number;
      branchId: number;
      stationId: number;
      sessionId: number;
    }) => stationService.endSession(businessId, branchId, stationId, sessionId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.sessions(variables.businessId, variables.branchId, variables.stationId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.activeSession(variables.businessId, variables.branchId, variables.stationId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.board(variables.businessId, variables.branchId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.stations(variables.businessId, variables.branchId) });
    },
  });
}

/**
 * Link an order to a session
 */
export function useLinkOrderToSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      branchId,
      stationId,
      sessionId,
      orderId,
    }: {
      businessId: number;
      branchId: number;
      stationId: number;
      sessionId: number;
      orderId: number;
    }) => stationService.linkOrderToSession(businessId, branchId, stationId, sessionId, orderId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.sessions(variables.businessId, variables.branchId, variables.stationId) });
    },
  });
}

// ============================================
// Station Analytics Hooks
// ============================================

/**
 * Get station analytics
 */
export function useStationAnalytics(
  params: GetStationAnalyticsRequest,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: stationKeys.analytics(params.business_id, params.start_date, params.end_date),
    queryFn: () => stationService.getAnalytics(params),
    enabled: options?.enabled !== false && !!params.business_id && !!params.start_date && !!params.end_date,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

// ============================================
// Station Layout Hooks
// ============================================

/**
 * Get stations with layout data for floor plan editor
 */
export function useStationsWithLayout(branchId: number, areaId?: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...stationKeys.all, 'layout', branchId, areaId],
    queryFn: () => stationService.getStationsWithLayout(branchId, areaId),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Update single station layout
 */
export function useUpdateStationLayout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ stationId, data }: { stationId: number; data: UpdateStationLayoutRequest }) =>
      stationService.updateStationLayout(stationId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

/**
 * Bulk update multiple station layouts
 */
export function useBulkUpdateStationLayouts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ branchId, data }: { branchId: number; data: BulkUpdateStationLayoutsRequest }) =>
      stationService.bulkUpdateStationLayouts(branchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

/**
 * Get child stations (e.g., seats of a screen)
 */
export function useChildStations(stationId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...stationKeys.all, 'children', stationId],
    queryFn: () => stationService.getChildStations(stationId),
    enabled: options?.enabled !== false && !!stationId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

// ============================================
// Station Layout Config Hooks
// ============================================

/**
 * Get saved layout configurations for a branch
 */
export function useLayoutConfigs(branchId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...stationKeys.all, 'layoutConfigs', branchId],
    queryFn: () => stationService.getLayoutConfigs(branchId),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Create layout configuration
 */
export function useCreateLayoutConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ branchId, data }: { branchId: number; data: CreateStationLayoutConfigRequest }) =>
      stationService.createLayoutConfig(branchId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [...stationKeys.all, 'layoutConfigs', variables.branchId] });
    },
  });
}

/**
 * Update layout configuration
 */
export function useUpdateLayoutConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ layoutId, data }: { layoutId: number; data: UpdateStationLayoutConfigRequest }) =>
      stationService.updateLayoutConfig(layoutId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

/**
 * Delete layout configuration
 */
export function useDeleteLayoutConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (layoutId: number) => stationService.deleteLayoutConfig(layoutId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

// ============================================
// Station Availability Hooks
// ============================================

/**
 * Check station availability for a time slot
 */
export function useStationAvailability(
  stationId: number,
  date: string,
  startTime: string,
  endTime: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: [...stationKeys.all, 'availability', stationId, date, startTime, endTime],
    queryFn: () => stationService.checkStationAvailability(stationId, date, startTime, endTime),
    enabled: options?.enabled !== false && !!stationId && !!date && !!startTime && !!endTime,
    staleTime: 30 * 1000,
    gcTime: 60 * 1000,
  });
}

/**
 * Find available stations for a time slot
 */
export function useFindAvailableStations() {
  return useMutation({
    mutationFn: ({ branchId, data }: { branchId: number; data: FindAvailableStationsRequest }) =>
      stationService.findAvailableStations(branchId, data),
  });
}

/**
 * Get station bookings for a date
 */
export function useStationBookings(stationId: number, date: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...stationKeys.all, 'bookings', stationId, date],
    queryFn: () => stationService.getStationBookings(stationId, date),
    enabled: options?.enabled !== false && !!stationId && !!date,
    staleTime: 30 * 1000,
    gcTime: 60 * 1000,
  });
}

// ============================================
// Station Assignment Hooks
// ============================================

/**
 * Auto-assign a station to an order or booking
 */
export function useAutoAssignStation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ branchId, data }: { branchId: number; data: AutoAssignStationRequest }) =>
      stationService.autoAssignStation(branchId, data),
    onSuccess: () => {
      // Invalidate station queries to refresh availability
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

/**
 * Manually assign a station to an order or booking
 */
export function useAssignStation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ branchId, data }: { branchId: number; data: AssignStationRequest }) =>
      stationService.assignStation(branchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

/**
 * Unassign a station from an order or booking
 */
export function useUnassignStation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ branchId, data }: { branchId: number; data: UnassignStationRequest }) =>
      stationService.unassignStation(branchId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stationKeys.all });
    },
  });
}

// ============================================
// Station Hierarchy Hooks (Groups and Seats)
// ============================================

/**
 * Get only group-level stations (screens, rooms, generic without parent)
 * This is used for the Stations Dashboard which shows only Level-1 stations
 */
export function useStationGroups(branchId: number, areaId?: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...stationKeys.all, 'groups', branchId, areaId],
    queryFn: () => stationService.getStationGroups(branchId, areaId),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get station groups board with areas and statuses for the dashboard
 * This is the hierarchy-aware version of useStationBoard
 */
export function useStationGroupsBoard(
  businessId: number,
  branchId: number,
  options?: { enabled?: boolean; refetchInterval?: number }
) {
  return useQuery({
    queryKey: stationKeys.groupsBoard(businessId, branchId),
    queryFn: () => stationService.getStationGroupsBoard(businessId, branchId),
    enabled: options?.enabled !== false && !!businessId && !!branchId,
    staleTime: 10 * 1000, // 10 seconds for live data
    gcTime: 60 * 1000,
    refetchInterval: options?.refetchInterval ?? 30000, // Auto-refresh every 30 seconds
  });
}

/**
 * Get a station group with all its child seats/tables
 */
export function useGroupWithSeats(groupId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...stationKeys.all, 'groupWithSeats', groupId],
    queryFn: () => stationService.getGroupWithSeats(groupId),
    enabled: options?.enabled !== false && !!groupId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get all seats/tables belonging to a group
 */
export function useSeatsForGroup(groupId: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: stationKeys.seatsForGroup(groupId),
    queryFn: () => stationService.getSeatsForGroup(groupId),
    enabled: options?.enabled !== false && !!groupId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

// ============================================
// Service Area Link Hooks
// ============================================

/**
 * Get service-area links by service ID
 */
export function useServiceAreaLinks(serviceId: number, options?: { enabled?: boolean }) {
  return useQuery<ServiceAreaLink[]>({
    queryKey: stationKeys.serviceAreaLinks(serviceId),
    queryFn: () => stationService.getServiceAreaLinksByServiceId(serviceId),
    enabled: options?.enabled !== false && !!serviceId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get service-area links by area ID
 */
export function useAreaServiceLinks(areaId: number, options?: { enabled?: boolean }) {
  return useQuery<ServiceAreaLink[]>({
    queryKey: stationKeys.areaServiceLinks(areaId),
    queryFn: () => stationService.getServiceAreaLinksByAreaId(areaId),
    enabled: options?.enabled !== false && !!areaId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Create a service-area link
 */
export function useCreateServiceAreaLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateServiceAreaLinkRequest) =>
      stationService.createServiceAreaLink(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.serviceAreaLinks(variables.service_id) });
      queryClient.invalidateQueries({ queryKey: stationKeys.areaServiceLinks(variables.area_id) });
    },
  });
}

/**
 * Update a service-area link
 */
export function useUpdateServiceAreaLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ linkId, serviceId, areaId, data }: { linkId: number; serviceId: number; areaId: number; data: UpdateServiceAreaLinkRequest }) =>
      stationService.updateServiceAreaLink(linkId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.serviceAreaLinks(variables.serviceId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.areaServiceLinks(variables.areaId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.serviceAreaLink(variables.linkId) });
    },
  });
}

/**
 * Delete a service-area link
 */
export function useDeleteServiceAreaLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ linkId, serviceId, areaId }: { linkId: number; serviceId: number; areaId: number }) =>
      stationService.deleteServiceAreaLink(linkId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.serviceAreaLinks(variables.serviceId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.areaServiceLinks(variables.areaId) });
    },
  });
}

/**
 * Bulk update service-area links for a service
 */
export function useBulkUpdateServiceAreaLinks() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ serviceId, data }: { serviceId: number; data: BulkServiceAreaLinkRequest }) =>
      stationService.bulkUpdateServiceAreaLinks(serviceId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.serviceAreaLinks(variables.serviceId) });
      // Invalidate all area links since we don't know which areas were affected
      queryClient.invalidateQueries({ queryKey: [...stationKeys.all, 'areaServiceLinks'] });
    },
  });
}

// ============================================
// Service Station Link Hooks (Granular Station-Level Linking)
// ============================================

/**
 * Get service-station links by service ID
 */
export function useServiceStationLinks(serviceId: number, options?: { enabled?: boolean }) {
  return useQuery<ServiceStationLink[]>({
    queryKey: stationKeys.serviceStationLinks(serviceId),
    queryFn: () => stationService.getServiceStationLinksByServiceId(serviceId),
    enabled: options?.enabled !== false && !!serviceId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get service-station links by area ID
 */
export function useAreaStationLinks(areaId: number, options?: { enabled?: boolean }) {
  return useQuery<ServiceStationLink[]>({
    queryKey: stationKeys.areaStationLinks(areaId),
    queryFn: () => stationService.getServiceStationLinksByAreaId(areaId),
    enabled: options?.enabled !== false && !!areaId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get service-station links by station ID
 */
export function useStationServiceLinks(stationId: number, options?: { enabled?: boolean }) {
  return useQuery<ServiceStationLink[]>({
    queryKey: stationKeys.stationServiceLinks(stationId),
    queryFn: () => stationService.getServiceStationLinksByStationId(stationId),
    enabled: options?.enabled !== false && !!stationId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Create a service-station link
 */
export function useCreateServiceStationLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateServiceStationLinkRequest) =>
      stationService.createServiceStationLink(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.serviceStationLinks(variables.service_id) });
      queryClient.invalidateQueries({ queryKey: stationKeys.areaStationLinks(variables.area_id) });
      if (variables.station_id) {
        queryClient.invalidateQueries({ queryKey: stationKeys.stationServiceLinks(variables.station_id) });
      }
    },
  });
}

/**
 * Update a service-station link
 */
export function useUpdateServiceStationLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ linkId, serviceId, areaId, stationId, data }: {
      linkId: number;
      serviceId: number;
      areaId: number;
      stationId?: number;
      data: UpdateServiceStationLinkRequest
    }) =>
      stationService.updateServiceStationLink(linkId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.serviceStationLinks(variables.serviceId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.areaStationLinks(variables.areaId) });
      if (variables.stationId) {
        queryClient.invalidateQueries({ queryKey: stationKeys.stationServiceLinks(variables.stationId) });
      }
      queryClient.invalidateQueries({ queryKey: stationKeys.serviceStationLink(variables.linkId) });
    },
  });
}

/**
 * Delete a service-station link
 */
export function useDeleteServiceStationLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ linkId, serviceId, areaId, stationId }: {
      linkId: number;
      serviceId: number;
      areaId: number;
      stationId?: number
    }) =>
      stationService.deleteServiceStationLink(linkId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.serviceStationLinks(variables.serviceId) });
      queryClient.invalidateQueries({ queryKey: stationKeys.areaStationLinks(variables.areaId) });
      if (variables.stationId) {
        queryClient.invalidateQueries({ queryKey: stationKeys.stationServiceLinks(variables.stationId) });
      }
    },
  });
}

/**
 * Bulk update service-station links for a service
 */
export function useBulkUpdateServiceStationLinks() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ serviceId, data }: { serviceId: number; data: BulkServiceStationLinkRequest }) =>
      stationService.bulkUpdateServiceStationLinks(serviceId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.serviceStationLinks(variables.serviceId) });
      // Invalidate all area and station links since we don't know which were affected
      queryClient.invalidateQueries({ queryKey: [...stationKeys.all, 'areaStationLinks'] });
      queryClient.invalidateQueries({ queryKey: [...stationKeys.all, 'stationServiceLinks'] });
    },
  });
}

// ============================================
// Area Hierarchy Hooks
// ============================================

/**
 * Get full area hierarchy for a branch (floors -> areas -> sub-areas)
 */
export function useAreaHierarchy(branchId: number, options?: { enabled?: boolean }) {
  return useQuery<AreaHierarchyResponse>({
    queryKey: stationKeys.areaHierarchy(branchId),
    queryFn: () => stationService.getAreaHierarchy(branchId),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get all service areas for a branch (areas with is_service_area=true)
 */
export function useServiceAreas(branchId: number, options?: { enabled?: boolean }) {
  return useQuery<StationArea[]>({
    queryKey: stationKeys.serviceAreas(branchId),
    queryFn: () => stationService.getServiceAreas(branchId),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get all areas for a floor
 */
export function useAreasByFloor(floorId: number, options?: { enabled?: boolean }) {
  return useQuery<StationArea[]>({
    queryKey: stationKeys.areasByFloor(floorId),
    queryFn: () => stationService.getAreasByFloorId(floorId),
    enabled: options?.enabled !== false && !!floorId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get root areas (no parent) for a floor
 */
export function useRootAreasByFloor(floorId: number, options?: { enabled?: boolean }) {
  return useQuery<StationArea[]>({
    queryKey: stationKeys.rootAreasByFloor(floorId),
    queryFn: () => stationService.getRootAreasByFloorId(floorId),
    enabled: options?.enabled !== false && !!floorId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get child areas of a parent area
 */
export function useChildAreas(areaId: number, options?: { enabled?: boolean }) {
  return useQuery<StationArea[]>({
    queryKey: stationKeys.childAreas(areaId),
    queryFn: () => stationService.getChildAreas(areaId),
    enabled: options?.enabled !== false && !!areaId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get all descendant areas of an area
 */
export function useDescendantAreas(areaId: number, options?: { enabled?: boolean }) {
  return useQuery<StationArea[]>({
    queryKey: stationKeys.descendantAreas(areaId),
    queryFn: () => stationService.getDescendantAreas(areaId),
    enabled: options?.enabled !== false && !!areaId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

// ============================================
// Area Allocation Hooks
// ============================================

/**
 * Pick the best area for a service based on routing mode
 */
export function usePickAreaForService(branchId: number, serviceId: number, options?: { enabled?: boolean }) {
  return useQuery<AreaAllocationResponse>({
    queryKey: [...stationKeys.all, 'pickArea', branchId, serviceId],
    queryFn: () => stationService.pickAreaForService(branchId, serviceId),
    enabled: options?.enabled !== false && !!branchId && !!serviceId,
    staleTime: 5 * 1000, // 5 seconds - this is real-time data
    gcTime: 30 * 1000,
  });
}

/**
 * Get current load of an area for a service
 */
export function useAreaLoad(areaId: number, serviceId: number, options?: { enabled?: boolean }) {
  return useQuery<AreaLoadResponse>({
    queryKey: stationKeys.areaLoad(areaId, serviceId),
    queryFn: () => stationService.getAreaLoad(areaId, serviceId),
    enabled: options?.enabled !== false && !!areaId && !!serviceId,
    staleTime: 10 * 1000, // 10 seconds - frequently changing
    gcTime: 60 * 1000,
  });
}

/**
 * Get capacity of an area
 */
export function useAreaCapacity(areaId: number, options?: { enabled?: boolean }) {
  return useQuery<AreaCapacityResponse>({
    queryKey: stationKeys.areaCapacity(areaId),
    queryFn: () => stationService.getAreaCapacity(areaId),
    enabled: options?.enabled !== false && !!areaId,
    staleTime: 60 * 1000, // 1 minute - relatively static
    gcTime: 5 * 60 * 1000,
  });
}

// ============================================
// Floor Plan Hooks (SVG-based visual layout)
// ============================================

/**
 * Get all floor plans for a branch (list view, without elements)
 */
export function useFloorPlans(branchId: number, options?: { enabled?: boolean }) {
  return useQuery<FloorPlanListItem[]>({
    queryKey: stationKeys.floorPlans(branchId),
    queryFn: () => stationService.getFloorPlans(branchId),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get a floor plan by ID (includes elements)
 */
export function useFloorPlan(planId: number, options?: { enabled?: boolean }) {
  return useQuery<FloorPlan>({
    queryKey: stationKeys.floorPlan(planId),
    queryFn: () => stationService.getFloorPlanById(planId),
    enabled: options?.enabled !== false && !!planId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Get the default floor plan for a branch
 */
export function useDefaultFloorPlan(branchId: number, options?: { enabled?: boolean }) {
  return useQuery<FloorPlan | null>({
    queryKey: stationKeys.defaultFloorPlan(branchId),
    queryFn: () => stationService.getDefaultFloorPlan(branchId),
    enabled: options?.enabled !== false && !!branchId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Create a new floor plan
 */
export function useCreateFloorPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      branchId,
      data,
    }: {
      businessId: number;
      branchId: number;
      data: CreateFloorPlanRequest;
    }) => stationService.createFloorPlan(businessId, branchId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.floorPlans(variables.branchId) });
    },
  });
}

/**
 * Update a floor plan
 */
export function useUpdateFloorPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      planId,
      branchId,
      data,
    }: {
      planId: number;
      branchId: number;
      data: UpdateFloorPlanRequest;
    }) => stationService.updateFloorPlan(planId, data),
    onSuccess: (result, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.floorPlans(variables.branchId) });
      queryClient.setQueryData(stationKeys.floorPlan(variables.planId), result);
    },
  });
}

/**
 * Delete a floor plan
 */
export function useDeleteFloorPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ planId, branchId }: { planId: number; branchId: number }) =>
      stationService.deleteFloorPlan(planId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.floorPlans(variables.branchId) });
      queryClient.removeQueries({ queryKey: stationKeys.floorPlan(variables.planId) });
    },
  });
}

// ============================================
// Layout V2 Hooks (HTML+SVG Editor)
// ============================================

/**
 * Get all layouts V2 for a branch (list view)
 */
export function useLayoutsV2(branchId: number, enabled = true) {
  return useQuery({
    queryKey: stationKeys.layoutsV2(branchId),
    queryFn: () => stationService.getLayoutsV2(branchId),
    enabled: enabled && branchId > 0,
  });
}

/**
 * Get a layout V2 by ID (includes rows and items)
 */
export function useLayoutV2(layoutId: number, enabled = true) {
  return useQuery({
    queryKey: stationKeys.layoutV2(layoutId),
    queryFn: () => stationService.getLayoutV2ById(layoutId),
    enabled: enabled && layoutId > 0,
  });
}

/**
 * Get the default layout V2 for a branch
 */
export function useDefaultLayoutV2(branchId: number, enabled = true) {
  return useQuery({
    queryKey: stationKeys.defaultLayoutV2(branchId),
    queryFn: () => stationService.getDefaultLayoutV2(branchId),
    enabled: enabled && branchId > 0,
  });
}

/**
 * Create a new layout V2
 */
export function useCreateLayoutV2() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      businessId,
      branchId,
      data,
    }: {
      businessId: number;
      branchId: number;
      data: CreateStationLayoutV2Request;
    }) => stationService.createLayoutV2(businessId, branchId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.layoutsV2(variables.branchId) });
    },
  });
}

/**
 * Update a layout V2
 */
export function useUpdateLayoutV2() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      layoutId,
      branchId,
      data,
    }: {
      layoutId: number;
      branchId: number;
      data: UpdateStationLayoutV2Request;
    }) => stationService.updateLayoutV2(layoutId, data),
    onSuccess: (result, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.layoutsV2(variables.branchId) });
      queryClient.setQueryData(stationKeys.layoutV2(variables.layoutId), result);
    },
  });
}

/**
 * Delete a layout V2
 */
export function useDeleteLayoutV2() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ layoutId, branchId }: { layoutId: number; branchId: number }) =>
      stationService.deleteLayoutV2(layoutId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: stationKeys.layoutsV2(variables.branchId) });
      queryClient.removeQueries({ queryKey: stationKeys.layoutV2(variables.layoutId) });
    },
  });
}

// ============================================
// AREA USAGE HOOKS
// ============================================

/**
 * Hook to get services that use a specific area's layout
 */
export function useAreaUsage(areaId: number | null) {
  return useQuery({
    queryKey: ['area-usage', areaId],
    queryFn: () => stationService.getAreaUsage(areaId!),
    enabled: !!areaId,
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Hook to get audit logs for a specific area
 */
export function useAreaAuditLogs(areaId: number | null, page: number = 1, pageSize: number = 20) {
  return useQuery({
    queryKey: ['area-audit-logs', areaId, page, pageSize],
    queryFn: () => stationService.getAreaAuditLogs(areaId!, page, pageSize),
    enabled: !!areaId,
    staleTime: 30000, // 30 seconds
  });
}

// ============================================
// LAYOUT VERSION HOOKS (Draft/Live Workflow)
// ============================================

/**
 * Hook to get layout version history for an area
 */
export function useLayoutVersionHistory(areaId: number | null) {
  return useQuery({
    queryKey: ['layout-versions', areaId],
    queryFn: () => stationService.getLayoutVersionHistory(areaId!),
    enabled: !!areaId,
    staleTime: 30000,
  });
}

/**
 * Hook to create a new layout version (draft)
 */
export function useCreateLayoutVersion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ areaId, data }: { areaId: number; data: { layout_mode: 'flexible' | 'structured' | 'theatre'; layout_data: Record<string, unknown>; change_summary?: string } }) =>
      stationService.createLayoutVersion(areaId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['layout-versions', variables.areaId] });
    },
  });
}

/**
 * Hook to update a layout version
 */
export function useUpdateLayoutVersion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ versionId, areaId, data }: { versionId: number; areaId: number; data: { layout_data?: Record<string, unknown>; change_summary?: string } }) =>
      stationService.updateLayoutVersion(versionId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['layout-versions', variables.areaId] });
    },
  });
}

/**
 * Hook to publish a layout version
 */
export function usePublishLayoutVersion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ versionId, areaId, data }: { versionId: number; areaId: number; data?: { change_summary?: string } }) =>
      stationService.publishLayoutVersion(versionId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['layout-versions', variables.areaId] });
    },
  });
}

/**
 * Hook to revert to a previous layout version
 */
export function useRevertToLayoutVersion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ areaId, versionId }: { areaId: number; versionId: number }) =>
      stationService.revertToLayoutVersion(areaId, versionId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['layout-versions', variables.areaId] });
    },
  });
}
