/**
 * Station Service
 * Handles all station management API calls
 */

import { apiClient } from '../core/http-client';
import type {
  Station,
  StationArea,
  StationSession,
  StationSettings,
  StationStatus,
  StationStatusTransition,
  StationBoardResponse,
  CreateStationRequest,
  UpdateStationRequest,
  CreateStationAreaRequest,
  UpdateStationAreaRequest,
  CreateStationSessionRequest,
  UpdateStationSessionRequest,
  UpdateStationSettingsRequest,
  CreateStationStatusRequest,
  UpdateStationStatusRequest,
  CreateStationStatusTransitionRequest,
  UpdateStationStatusTransitionRequest,
  ValidateTransitionRequest,
  ValidateTransitionResponse,
  GetStationAnalyticsRequest,
  StationAnalyticsResponse,
  QRScanResponse,
  // Layout types
  UpdateStationLayoutRequest,
  BulkUpdateStationLayoutsRequest,
  StationLayoutConfig,
  CreateStationLayoutConfigRequest,
  UpdateStationLayoutConfigRequest,
  // Availability types
  FindAvailableStationsRequest,
  StationAvailabilityResponse,
  StationBookingsResponse,
  // Assignment types
  AutoAssignStationRequest,
  AutoAssignStationResponse,
  AssignStationRequest,
  UnassignStationRequest,
  StationAssignmentResponse,
  // Hierarchy types
  StationGroup,
  StationGroupsBoardResponse,
  // Floor types
  Floor,
  FloorStatusResponse,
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
  BulkCreateStationsResponse,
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

// Import enum as value (not type)
import { StationKind } from '@mot/types';

// Re-export types for consumers
export type {
  Station,
  StationArea,
  StationSession,
  StationSettings,
  StationStatus,
  FindAvailableStationsRequest,
  StationAvailabilityResponse,
  StationBookingsResponse,
  StationLayoutConfig,
  // Hierarchy types
  StationGroup,
  StationGroupsBoardResponse,
};

// Re-export enum as value
export { StationKind };

// ============================================
// Station Service
// ============================================

export const stationService = {
  // ============================================
  // Station Statuses
  // ============================================

  async getStatuses(businessId: number, activeOnly?: boolean): Promise<StationStatus[]> {
    const params = activeOnly !== undefined ? { active_only: activeOnly } : {};
    return apiClient.get<StationStatus[]>(`/biz/${businessId}/station-statuses`, { params });
  },

  async getStatus(statusId: number): Promise<StationStatus> {
    return apiClient.get<StationStatus>(`/station-statuses/${statusId}`);
  },

  async createStatus(businessId: number, data: CreateStationStatusRequest): Promise<StationStatus> {
    return apiClient.post<StationStatus>(`/biz/${businessId}/station-statuses`, data);
  },

  async updateStatus(statusId: number, data: UpdateStationStatusRequest): Promise<StationStatus> {
    return apiClient.put<StationStatus>(`/station-statuses/${statusId}`, data);
  },

  async deleteStatus(statusId: number): Promise<void> {
    return apiClient.delete(`/station-statuses/${statusId}`);
  },

  async seedDefaultStatuses(businessId: number): Promise<StationStatus[]> {
    return apiClient.post<StationStatus[]>(`/biz/${businessId}/station-statuses/seed`, {});
  },

  // ============================================
  // Floors
  // ============================================

  async getFloors(branchId: number): Promise<Floor[]> {
    return apiClient.get<Floor[]>(`/branches/${branchId}/floors`);
  },

  async getFloorById(floorId: number): Promise<Floor> {
    return apiClient.get<Floor>(`/floors/${floorId}`);
  },

  async createFloor(businessId: number, branchId: number, data: CreateFloorRequest): Promise<Floor> {
    return apiClient.post<Floor>(`/biz/${businessId}/branches/${branchId}/floors`, data);
  },

  async updateFloor(floorId: number, data: UpdateFloorRequest): Promise<Floor> {
    return apiClient.put<Floor>(`/floors/${floorId}`, data);
  },

  async deleteFloor(floorId: number): Promise<void> {
    return apiClient.delete(`/floors/${floorId}`);
  },

  async getFloorStatus(floorId: number): Promise<FloorStatusResponse> {
    return apiClient.get<FloorStatusResponse>(`/floors/${floorId}/status`);
  },

  // ============================================
  // Station Areas
  // ============================================

  async getAreas(branchId: number): Promise<StationArea[]> {
    return apiClient.get<StationArea[]>(`/branches/${branchId}/station-areas`);
  },

  async createArea(businessId: number, branchId: number, data: CreateStationAreaRequest): Promise<StationArea> {
    return apiClient.post<StationArea>(`/biz/${businessId}/branches/${branchId}/station-areas`, data);
  },

  async updateArea(businessId: number, branchId: number, areaId: number, data: UpdateStationAreaRequest): Promise<StationArea> {
    return apiClient.put<StationArea>(`/station-areas/${areaId}`, data);
  },

  async deleteArea(businessId: number, branchId: number, areaId: number): Promise<void> {
    return apiClient.delete(`/station-areas/${areaId}`);
  },

  // ============================================
  // Stations
  // ============================================

  async getStations(businessId: number, branchId: number, areaId?: number): Promise<Station[]> {
    const params = areaId ? { area_id: areaId } : {};
    const response = await apiClient.get<{ data: Station[]; total: number; page: number; page_size: number; total_pages: number }>(`/branches/${branchId}/stations`, { params });
    // Handle paginated response - extract data array
    if (response && typeof response === 'object' && 'data' in response) {
      return response.data || [];
    }
    // If response is already an array (fallback)
    if (Array.isArray(response)) {
      return response;
    }
    return [];
  },

  async getStation(businessId: number, branchId: number, stationId: number): Promise<Station> {
    return apiClient.get<Station>(`/stations/${stationId}`);
  },

  async createStation(businessId: number, branchId: number, data: CreateStationRequest): Promise<Station> {
    return apiClient.post<Station>(`/biz/${businessId}/branches/${branchId}/stations`, data);
  },

  async updateStation(businessId: number, branchId: number, stationId: number, data: UpdateStationRequest): Promise<Station> {
    return apiClient.put<Station>(`/stations/${stationId}`, data);
  },

  async deleteStation(businessId: number, branchId: number, stationId: number): Promise<void> {
    return apiClient.delete(`/stations/${stationId}`);
  },

  // ============================================
  // Bulk Station Creation
  // ============================================

  /**
   * Bulk create seats in a theatre-style layout
   * Creates multiple seats with row/column positioning
   */
  async bulkCreateSeats(
    businessId: number,
    branchId: number,
    data: BulkCreateSeatsRequest
  ): Promise<BulkCreateStationsResponse> {
    return apiClient.post<BulkCreateStationsResponse>(
      `/biz/${businessId}/branches/${branchId}/stations/bulk-seats`,
      data
    );
  },

  /**
   * Bulk create tables in a restaurant-style layout
   * Creates multiple tables with auto-numbering
   */
  async bulkCreateTables(
    businessId: number,
    branchId: number,
    data: BulkCreateTablesRequest
  ): Promise<BulkCreateStationsResponse> {
    return apiClient.post<BulkCreateStationsResponse>(
      `/biz/${businessId}/branches/${branchId}/stations/bulk-tables`,
      data
    );
  },

  // ============================================
  // Station Board (Live View)
  // ============================================

  async getStationBoard(businessId: number, branchId: number): Promise<StationBoardResponse> {
    return apiClient.get<StationBoardResponse>(`/biz/${businessId}/branches/${branchId}/station-board`);
  },

  // ============================================
  // Station Sessions
  // ============================================

  async getActiveSession(businessId: number, branchId: number, stationId: number): Promise<StationSession | null> {
    return apiClient.get<StationSession | null>(`/stations/${stationId}/active-session`);
  },

  async getSessions(businessId: number, branchId: number, stationId: number): Promise<StationSession[]> {
    return apiClient.get<StationSession[]>(`/stations/${stationId}/sessions`);
  },

  async startSession(businessId: number, branchId: number, stationId: number, data: CreateStationSessionRequest): Promise<StationSession> {
    return apiClient.post<StationSession>(`/stations/${stationId}/sessions`, data);
  },

  async updateSession(businessId: number, branchId: number, stationId: number, sessionId: number, data: UpdateStationSessionRequest): Promise<StationSession> {
    return apiClient.put<StationSession>(`/sessions/${sessionId}`, data);
  },

  async endSession(businessId: number, branchId: number, stationId: number, sessionId: number): Promise<StationSession> {
    return apiClient.post<StationSession>(`/sessions/${sessionId}/end`);
  },

  async linkOrderToSession(businessId: number, branchId: number, stationId: number, sessionId: number, orderId: number): Promise<void> {
    return apiClient.post(`/sessions/${sessionId}/orders`, { order_id: orderId });
  },

  // ============================================
  // Station Settings
  // ============================================

  async getSettings(businessId: number, branchId?: number): Promise<StationSettings> {
    const url = branchId
      ? `/biz/${businessId}/branches/${branchId}/station-settings`
      : `/biz/${businessId}/station-settings`;
    return apiClient.get<StationSettings>(url);
  },

  async updateSettings(businessId: number, data: UpdateStationSettingsRequest, branchId?: number): Promise<StationSettings> {
    const url = branchId
      ? `/biz/${businessId}/branches/${branchId}/station-settings`
      : `/biz/${businessId}/station-settings`;
    return apiClient.put<StationSettings>(url, data);
  },

  // ============================================
  // QR Code
  // ============================================

  async regenerateQRToken(businessId: number, branchId: number, stationId: number): Promise<{ qr_token: string }> {
    return apiClient.post(`/stations/${stationId}/regenerate-qr`);
  },

  async scanQR(token: string): Promise<QRScanResponse> {
    return apiClient.get<QRScanResponse>(`/qr/station/${token}`);
  },

  // ============================================
  // Analytics
  // ============================================

  async getAnalytics(params: GetStationAnalyticsRequest): Promise<StationAnalyticsResponse> {
    return apiClient.get<StationAnalyticsResponse>(`/biz/${params.business_id}/analytics/stations`, {
      params: {
        branch_id: params.branch_id,
        station_id: params.station_id,
        start_date: params.start_date,
        end_date: params.end_date,
        granularity: params.granularity,
      },
    });
  },

  // ============================================
  // Station Status Transitions
  // ============================================

  async getTransitions(businessId: number, activeOnly?: boolean): Promise<StationStatusTransition[]> {
    const params = activeOnly !== undefined ? { active_only: activeOnly } : {};
    return apiClient.get<StationStatusTransition[]>(`/biz/${businessId}/station-transitions`, { params });
  },

  async getTransition(transitionId: number): Promise<StationStatusTransition> {
    return apiClient.get<StationStatusTransition>(`/station-transitions/${transitionId}`);
  },

  async getTransitionsFromStatus(businessId: number, statusId: number): Promise<StationStatusTransition[]> {
    return apiClient.get<StationStatusTransition[]>(`/biz/${businessId}/station-statuses/${statusId}/transitions`);
  },

  async createTransition(businessId: number, data: CreateStationStatusTransitionRequest): Promise<StationStatusTransition> {
    return apiClient.post<StationStatusTransition>(`/biz/${businessId}/station-transitions`, data);
  },

  async updateTransition(transitionId: number, data: UpdateStationStatusTransitionRequest): Promise<StationStatusTransition> {
    return apiClient.put<StationStatusTransition>(`/station-transitions/${transitionId}`, data);
  },

  async deleteTransition(transitionId: number): Promise<void> {
    return apiClient.delete(`/station-transitions/${transitionId}`);
  },

  async validateTransition(businessId: number, data: ValidateTransitionRequest): Promise<ValidateTransitionResponse> {
    return apiClient.post<ValidateTransitionResponse>(`/biz/${businessId}/station-transitions/validate`, data);
  },

  async seedDefaultTransitions(businessId: number): Promise<void> {
    return apiClient.post(`/biz/${businessId}/station-transitions/seed`, {});
  },

  async executeAutoTransition(businessId: number, stationId: number, triggerEvent: string): Promise<Station> {
    return apiClient.post<Station>(`/biz/${businessId}/stations/${stationId}/auto-transition`, {}, {
      params: { trigger: triggerEvent },
    });
  },

  // ============================================
  // Station Layout (Drag-and-drop floor plan)
  // ============================================

  async getStationsWithLayout(branchId: number, areaId?: number): Promise<Station[]> {
    const params = areaId ? { area_id: areaId } : {};
    return apiClient.get<Station[]>(`/branches/${branchId}/stations/layout`, { params });
  },

  async updateStationLayout(stationId: number, data: UpdateStationLayoutRequest): Promise<Station> {
    return apiClient.put<Station>(`/stations/${stationId}/layout`, data);
  },

  async bulkUpdateStationLayouts(branchId: number, data: BulkUpdateStationLayoutsRequest): Promise<Station[]> {
    return apiClient.put<Station[]>(`/branches/${branchId}/stations/layout/bulk`, data);
  },

  async getStationsByKind(branchId: number, kind: StationKind | string): Promise<Station[]> {
    return apiClient.get<Station[]>(`/branches/${branchId}/stations/kind/${kind}`);
  },

  async getChildStations(stationId: number): Promise<Station[]> {
    return apiClient.get<Station[]>(`/stations/${stationId}/children`);
  },

  // ============================================
  // Station Layout Configs (Saved layouts)
  // ============================================

  async getLayoutConfigs(branchId: number): Promise<StationLayoutConfig[]> {
    return apiClient.get<StationLayoutConfig[]>(`/branches/${branchId}/station-layouts`);
  },

  async getLayoutConfig(layoutId: number): Promise<StationLayoutConfig> {
    return apiClient.get<StationLayoutConfig>(`/station-layouts/${layoutId}`);
  },

  async createLayoutConfig(branchId: number, data: CreateStationLayoutConfigRequest): Promise<StationLayoutConfig> {
    return apiClient.post<StationLayoutConfig>(`/branches/${branchId}/station-layouts`, data);
  },

  async updateLayoutConfig(layoutId: number, data: UpdateStationLayoutConfigRequest): Promise<StationLayoutConfig> {
    return apiClient.put<StationLayoutConfig>(`/station-layouts/${layoutId}`, data);
  },

  async deleteLayoutConfig(layoutId: number): Promise<void> {
    return apiClient.delete(`/station-layouts/${layoutId}`);
  },

  // ============================================
  // Station Availability (For bookings)
  // ============================================

  async checkStationAvailability(
    stationId: number,
    date: string,
    startTime: string,
    endTime: string
  ): Promise<StationAvailabilityResponse> {
    return apiClient.get<StationAvailabilityResponse>(`/stations/${stationId}/availability`, {
      params: { date, start_time: startTime, end_time: endTime },
    });
  },

  async findAvailableStations(branchId: number, data: FindAvailableStationsRequest): Promise<Station[]> {
    return apiClient.post<Station[]>(`/branches/${branchId}/stations/available`, data);
  },

  async getStationBookings(stationId: number, date: string): Promise<StationBookingsResponse> {
    return apiClient.get<StationBookingsResponse>(`/stations/${stationId}/bookings`, {
      params: { date },
    });
  },

  // ============================================
  // Station Assignment
  // ============================================

  /**
   * Auto-assign a station to an order or booking
   */
  async autoAssignStation(branchId: number, data: AutoAssignStationRequest): Promise<AutoAssignStationResponse> {
    return apiClient.post<AutoAssignStationResponse>(`/branches/${branchId}/stations/auto-assign`, data);
  },

  /**
   * Manually assign a station to an order or booking
   */
  async assignStation(branchId: number, data: AssignStationRequest): Promise<StationAssignmentResponse> {
    return apiClient.post<StationAssignmentResponse>(`/branches/${branchId}/stations/assign`, data);
  },

  /**
   * Unassign a station from an order or booking
   */
  async unassignStation(branchId: number, data: UnassignStationRequest): Promise<StationAssignmentResponse> {
    return apiClient.post<StationAssignmentResponse>(`/branches/${branchId}/stations/unassign`, data);
  },

  // ============================================
  // Station Hierarchy (Groups and Seats)
  // ============================================

  /**
   * Get only group-level stations (screens, rooms, generic without parent)
   * This is used for the Stations Dashboard which shows only Level-1 stations
   */
  async getStationGroups(branchId: number, areaId?: number): Promise<StationGroup[]> {
    const params = areaId ? { area_id: areaId } : {};
    return apiClient.get<StationGroup[]>(`/branches/${branchId}/station-groups`, { params });
  },

  /**
   * Get station groups board with areas and statuses for the dashboard
   * This is the hierarchy-aware version of getStationBoard
   */
  async getStationGroupsBoard(businessId: number, branchId: number): Promise<StationGroupsBoardResponse> {
    return apiClient.get<StationGroupsBoardResponse>(`/biz/${businessId}/branches/${branchId}/station-groups-board`);
  },

  /**
   * Get a station group with all its child seats/tables
   */
  async getGroupWithSeats(groupId: number): Promise<StationGroup> {
    return apiClient.get<StationGroup>(`/station-groups/${groupId}`);
  },

  /**
   * Get all seats/tables belonging to a group
   */
  async getSeatsForGroup(groupId: number): Promise<Station[]> {
    return apiClient.get<Station[]>(`/station-groups/${groupId}/seats`);
  },

  // ============================================
  // Service Area Links
  // ============================================

  /**
   * Create a service-area link
   */
  async createServiceAreaLink(data: CreateServiceAreaLinkRequest): Promise<ServiceAreaLink> {
    return apiClient.post<ServiceAreaLink>('/service-area-links', data);
  },

  /**
   * Get service-area links by service ID
   */
  async getServiceAreaLinksByServiceId(serviceId: number): Promise<ServiceAreaLink[]> {
    return apiClient.get<ServiceAreaLink[]>(`/services/${serviceId}/area-links`);
  },

  /**
   * Get service-area links by area ID
   */
  async getServiceAreaLinksByAreaId(areaId: number): Promise<ServiceAreaLink[]> {
    return apiClient.get<ServiceAreaLink[]>(`/station-areas/${areaId}/service-links`);
  },

  /**
   * Get a service-area link by ID
   */
  async getServiceAreaLinkById(linkId: number): Promise<ServiceAreaLink> {
    return apiClient.get<ServiceAreaLink>(`/service-area-links/${linkId}`);
  },

  /**
   * Update a service-area link
   */
  async updateServiceAreaLink(linkId: number, data: UpdateServiceAreaLinkRequest): Promise<ServiceAreaLink> {
    return apiClient.put<ServiceAreaLink>(`/service-area-links/${linkId}`, data);
  },

  /**
   * Delete a service-area link
   */
  async deleteServiceAreaLink(linkId: number): Promise<void> {
    return apiClient.delete(`/service-area-links/${linkId}`);
  },

  /**
   * Bulk update service-area links for a service
   */
  async bulkUpdateServiceAreaLinks(serviceId: number, data: BulkServiceAreaLinkRequest): Promise<ServiceAreaLink[]> {
    return apiClient.post<ServiceAreaLink[]>(`/services/${serviceId}/area-links/bulk`, data);
  },

  // ============================================
  // Service Station Links (granular station-level linking)
  // ============================================

  /**
   * Create a service-station link
   */
  async createServiceStationLink(data: CreateServiceStationLinkRequest): Promise<ServiceStationLink> {
    return apiClient.post<ServiceStationLink>('/service-station-links', data);
  },

  /**
   * Get service-station links by service ID
   */
  async getServiceStationLinksByServiceId(serviceId: number): Promise<ServiceStationLink[]> {
    return apiClient.get<ServiceStationLink[]>(`/services/${serviceId}/station-links`);
  },

  /**
   * Get service-station links by area ID
   */
  async getServiceStationLinksByAreaId(areaId: number): Promise<ServiceStationLink[]> {
    return apiClient.get<ServiceStationLink[]>(`/station-areas/${areaId}/station-links`);
  },

  /**
   * Get service-station links by station ID
   */
  async getServiceStationLinksByStationId(stationId: number): Promise<ServiceStationLink[]> {
    return apiClient.get<ServiceStationLink[]>(`/stations/${stationId}/service-links`);
  },

  /**
   * Get a service-station link by ID
   */
  async getServiceStationLinkById(linkId: number): Promise<ServiceStationLink> {
    return apiClient.get<ServiceStationLink>(`/service-station-links/${linkId}`);
  },

  /**
   * Update a service-station link
   */
  async updateServiceStationLink(linkId: number, data: UpdateServiceStationLinkRequest): Promise<ServiceStationLink> {
    return apiClient.put<ServiceStationLink>(`/service-station-links/${linkId}`, data);
  },

  /**
   * Delete a service-station link
   */
  async deleteServiceStationLink(linkId: number): Promise<void> {
    return apiClient.delete(`/service-station-links/${linkId}`);
  },

  /**
   * Bulk update service-station links for a service
   */
  async bulkUpdateServiceStationLinks(serviceId: number, data: BulkServiceStationLinkRequest): Promise<ServiceStationLink[]> {
    return apiClient.post<ServiceStationLink[]>(`/services/${serviceId}/station-links/bulk`, data);
  },

  // ============================================
  // Area Allocation (Routing customers to service areas)
  // ============================================

  /**
   * Pick the best area for a service based on routing mode (availability/round-robin)
   */
  async pickAreaForService(branchId: number, serviceId: number): Promise<AreaAllocationResponse> {
    return apiClient.get<AreaAllocationResponse>(`/branches/${branchId}/services/${serviceId}/pick-area`);
  },

  /**
   * Get current load of an area for a service
   */
  async getAreaLoad(areaId: number, serviceId: number): Promise<AreaLoadResponse> {
    return apiClient.get<AreaLoadResponse>(`/station-areas/${areaId}/services/${serviceId}/load`);
  },

  /**
   * Get capacity of an area
   */
  async getAreaCapacity(areaId: number): Promise<AreaCapacityResponse> {
    return apiClient.get<AreaCapacityResponse>(`/station-areas/${areaId}/capacity`);
  },

  // ============================================
  // Nested Area Operations
  // ============================================

  /**
   * Get all areas for a floor
   */
  async getAreasByFloorId(floorId: number): Promise<StationArea[]> {
    return apiClient.get<StationArea[]>(`/floors/${floorId}/areas`);
  },

  /**
   * Get root areas (no parent) for a floor
   */
  async getRootAreasByFloorId(floorId: number): Promise<StationArea[]> {
    return apiClient.get<StationArea[]>(`/floors/${floorId}/root-areas`);
  },

  /**
   * Get child areas of a parent area
   */
  async getChildAreas(areaId: number): Promise<StationArea[]> {
    return apiClient.get<StationArea[]>(`/station-areas/${areaId}/children`);
  },

  /**
   * Get all service areas for a branch
   */
  async getServiceAreas(branchId: number): Promise<StationArea[]> {
    return apiClient.get<StationArea[]>(`/branches/${branchId}/service-areas`);
  },

  /**
   * Get all descendant areas of an area
   */
  async getDescendantAreas(areaId: number): Promise<StationArea[]> {
    return apiClient.get<StationArea[]>(`/station-areas/${areaId}/descendants`);
  },

  /**
   * Get full area hierarchy for a branch (floors -> areas -> sub-areas)
   */
  async getAreaHierarchy(branchId: number): Promise<AreaHierarchyResponse> {
    return apiClient.get<AreaHierarchyResponse>(`/branches/${branchId}/area-hierarchy`);
  },

  // ============================================
  // Floor Plans (SVG-based visual layout)
  // ============================================

  /**
   * Create a new floor plan
   */
  async createFloorPlan(
    businessId: number,
    branchId: number,
    data: CreateFloorPlanRequest
  ): Promise<FloorPlan> {
    return apiClient.post<FloorPlan>(
      `/biz/${businessId}/branches/${branchId}/floor-plans`,
      data
    );
  },

  /**
   * Get all floor plans for a branch (list view, without elements)
   */
  async getFloorPlans(branchId: number): Promise<FloorPlanListItem[]> {
    return apiClient.get<FloorPlanListItem[]>(`/branches/${branchId}/floor-plans`);
  },

  /**
   * Get the default floor plan for a branch
   */
  async getDefaultFloorPlan(branchId: number): Promise<FloorPlan | null> {
    return apiClient.get<FloorPlan | null>(`/branches/${branchId}/floor-plans/default`);
  },

  /**
   * Get a floor plan by ID (includes elements)
   */
  async getFloorPlanById(planId: number): Promise<FloorPlan> {
    return apiClient.get<FloorPlan>(`/floor-plans/${planId}`);
  },

  /**
   * Update a floor plan
   */
  async updateFloorPlan(planId: number, data: UpdateFloorPlanRequest): Promise<FloorPlan> {
    return apiClient.put<FloorPlan>(`/floor-plans/${planId}`, data);
  },

  /**
   * Delete a floor plan
   */
  async deleteFloorPlan(planId: number): Promise<void> {
    return apiClient.delete(`/floor-plans/${planId}`);
  },

  // ============================================
  // Station Layout V2 (HTML+SVG Editor)
  // ============================================

  /**
   * Create a new layout V2
   */
  async createLayoutV2(
    businessId: number,
    branchId: number,
    data: CreateStationLayoutV2Request
  ): Promise<StationLayoutV2DTO> {
    return apiClient.post<StationLayoutV2DTO>(
      `/biz/${businessId}/branches/${branchId}/layouts-v2`,
      data
    );
  },

  /**
   * Get all layouts V2 for a branch (list view, without items for performance)
   */
  async getLayoutsV2(branchId: number): Promise<StationLayoutV2ListResponse[]> {
    return apiClient.get<StationLayoutV2ListResponse[]>(`/branches/${branchId}/layouts-v2`);
  },

  /**
   * Get the default layout V2 for a branch
   */
  async getDefaultLayoutV2(branchId: number): Promise<StationLayoutV2DTO | null> {
    return apiClient.get<StationLayoutV2DTO | null>(`/branches/${branchId}/layouts-v2/default`);
  },

  /**
   * Get a layout V2 by ID (includes rows and items)
   */
  async getLayoutV2ById(layoutId: number): Promise<StationLayoutV2DTO> {
    return apiClient.get<StationLayoutV2DTO>(`/layouts-v2/${layoutId}`);
  },

  /**
   * Update a layout V2
   */
  async updateLayoutV2(layoutId: number, data: UpdateStationLayoutV2Request): Promise<StationLayoutV2DTO> {
    return apiClient.put<StationLayoutV2DTO>(`/layouts-v2/${layoutId}`, data);
  },

  /**
   * Delete a layout V2
   */
  async deleteLayoutV2(layoutId: number): Promise<void> {
    return apiClient.delete(`/layouts-v2/${layoutId}`);
  },

  // ============================================
  // AREA USAGE
  // ============================================

  /**
   * Get services that use this area's layout
   */
  async getAreaUsage(areaId: number): Promise<{ service_count: number; service_ids: number[] }> {
    return apiClient.get<{ service_count: number; service_ids: number[] }>(`/station-areas/${areaId}/usage`);
  },

  /**
   * Get audit logs for a station area
   */
  async getAreaAuditLogs(areaId: number, page: number = 1, pageSize: number = 20): Promise<{
    logs: Array<{
      id: number;
      action_type: string;
      entity_type: string;
      entity_id: number;
      user_id?: number;
      action_description: string;
      old_values?: Record<string, unknown>;
      new_values?: Record<string, unknown>;
      changed_fields?: string[];
      created_at: string;
    }>;
    total_count: number;
    page: number;
    page_size: number;
  }> {
    return apiClient.get(`/audit-logs`, {
      params: {
        entity_type: 'station_area',
        entity_id: areaId,
        page,
        page_size: pageSize,
      },
    });
  },

  // ============================================
  // LAYOUT VERSIONS (Draft/Live Workflow)
  // ============================================

  /**
   * Create a new layout version (draft)
   */
  async createLayoutVersion(areaId: number, data: {
    layout_mode: 'flexible' | 'structured' | 'theatre';
    layout_data: Record<string, unknown>;
    change_summary?: string;
  }): Promise<{
    id: number;
    area_id: number;
    version_number: number;
    status: 'draft' | 'live' | 'archived';
    layout_mode: string;
    layout_data: Record<string, unknown>;
    change_summary?: string;
    created_at: string;
  }> {
    return apiClient.post(`/station-areas/${areaId}/layout-versions`, data);
  },

  /**
   * Get layout version history for an area
   */
  async getLayoutVersionHistory(areaId: number): Promise<Array<{
    id: number;
    area_id: number;
    version_number: number;
    status: 'draft' | 'live' | 'archived';
    layout_mode: string;
    layout_data: Record<string, unknown>;
    change_summary?: string;
    published_at?: string;
    created_at: string;
    created_by?: number;
  }>> {
    const response = await apiClient.get<{ data: { versions: Array<{
      id: number;
      area_id: number;
      version_number: number;
      status: 'draft' | 'live' | 'archived';
      layout_mode: string;
      layout_data: Record<string, unknown>;
      change_summary?: string;
      published_at?: string;
      created_at: string;
      created_by?: number;
    }> } }>(`/station-areas/${areaId}/layout-versions`);
    return response?.data?.versions || [];
  },

  /**
   * Get a specific layout version
   */
  async getLayoutVersion(versionId: number): Promise<{
    id: number;
    area_id: number;
    version_number: number;
    status: 'draft' | 'live' | 'archived';
    layout_mode: string;
    layout_data: Record<string, unknown>;
    change_summary?: string;
    published_at?: string;
    created_at: string;
  }> {
    return apiClient.get(`/layout-versions/${versionId}`);
  },

  /**
   * Update a layout version (only drafts can be updated)
   */
  async updateLayoutVersion(versionId: number, data: {
    layout_data?: Record<string, unknown>;
    change_summary?: string;
  }): Promise<{
    id: number;
    area_id: number;
    version_number: number;
    status: 'draft' | 'live' | 'archived';
    layout_mode: string;
    layout_data: Record<string, unknown>;
    change_summary?: string;
    created_at: string;
  }> {
    return apiClient.put(`/layout-versions/${versionId}`, data);
  },

  /**
   * Publish a draft layout version (makes it live)
   */
  async publishLayoutVersion(versionId: number, data?: {
    change_summary?: string;
  }): Promise<{
    id: number;
    area_id: number;
    version_number: number;
    status: 'live';
    layout_mode: string;
    layout_data: Record<string, unknown>;
    change_summary?: string;
    published_at: string;
    created_at: string;
  }> {
    return apiClient.post(`/layout-versions/${versionId}/publish`, data || {});
  },

  /**
   * Revert to a previous layout version
   */
  async revertToLayoutVersion(areaId: number, versionId: number): Promise<{
    id: number;
    area_id: number;
    version_number: number;
    status: 'draft';
    layout_mode: string;
    layout_data: Record<string, unknown>;
    change_summary?: string;
    created_at: string;
  }> {
    return apiClient.post(`/station-areas/${areaId}/layout-versions/${versionId}/revert`, {});
  },
};

export default stationService;
