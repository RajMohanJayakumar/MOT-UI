/**
 * Station Types
 * Type definitions for stations, station areas, station sessions, and station settings
 */

// ============================================
// Enums
// ============================================

export enum StationSessionStatus {
  ACTIVE = 'active',
  ORDERING = 'ordering',
  SERVED = 'served',
  BILLING_REQUESTED = 'billing_requested',
  BILL_SETTLED = 'bill_settled',
  ENDED = 'ended',
}

/**
 * Station Assignment Mode - how a station was assigned to an order/booking
 * - unassigned: No station assigned
 * - user_chosen: Station was manually selected by user/staff
 * - auto_assigned: Station was automatically assigned by the system
 */
export enum StationAssignmentMode {
  UNASSIGNED = 'unassigned',
  USER_CHOSEN = 'user_chosen',
  AUTO_ASSIGNED = 'auto_assigned',
}

/**
 * Station Kind - defines the type of bookable resource
 * - table: Restaurant table
 * - seat: Individual seat (e.g., theatre seat)
 * - chair: Individual chair (e.g., salon chair)
 * - room: Private room
 * - screen: Theatre screen (parent of seats)
 * - bay: Service bay (e.g., car wash bay)
 * - counter: Counter seat
 * - generic: Generic resource
 */
export enum StationKind {
  TABLE = 'table',
  SEAT = 'seat',
  CHAIR = 'chair',
  ROOM = 'room',
  SCREEN = 'screen',
  BAY = 'bay',
  COUNTER = 'counter',
  GENERIC = 'generic',
}

/**
 * Station Shape - for layout rendering
 */
export enum StationShape {
  RECTANGLE = 'rectangle',
  CIRCLE = 'circle',
  SQUARE = 'square',
  OVAL = 'oval',
}

/**
 * Seat Type - classification for theatre/venue seating
 */
export enum SeatType {
  STANDARD = 'standard',
  PREMIUM = 'premium',
  VIP = 'vip',
  WHEELCHAIR = 'wheelchair',
  COMPANION = 'companion',
  BLOCKED = 'blocked',
  AISLE = 'aisle',
  DBOX = 'dbox', // D-BOX motion seats
}

/**
 * Default price modifiers for seat types (as percentage or fixed amount)
 */
export const SEAT_TYPE_PRICE_MODIFIERS: Record<SeatType, { modifier: number; type: 'percentage' | 'fixed' }> = {
  [SeatType.STANDARD]: { modifier: 0, type: 'fixed' },
  [SeatType.PREMIUM]: { modifier: 25, type: 'percentage' }, // +25%
  [SeatType.VIP]: { modifier: 50, type: 'percentage' }, // +50%
  [SeatType.WHEELCHAIR]: { modifier: 0, type: 'fixed' },
  [SeatType.COMPANION]: { modifier: 0, type: 'fixed' },
  [SeatType.BLOCKED]: { modifier: 0, type: 'fixed' },
  [SeatType.AISLE]: { modifier: 0, type: 'fixed' },
  [SeatType.DBOX]: { modifier: 100, type: 'percentage' }, // +100% for D-BOX
};

// ============================================
// Station Status (Custom per business)
// ============================================

export interface StationStatus {
  id: number;
  business_id: number;
  name: string;
  display_name: string;
  color?: string;
  icon?: string;
  description?: string;
  is_occupied: boolean;
  is_available: boolean;
  is_initial: boolean;
  is_system: boolean;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateStationStatusRequest {
  name: string;
  display_name: string;
  color?: string;
  icon?: string;
  description?: string;
  is_occupied?: boolean;
  is_available?: boolean;
  is_initial?: boolean;
  sort_order?: number;
}

export interface UpdateStationStatusRequest {
  name?: string;
  display_name?: string;
  color?: string;
  icon?: string;
  description?: string;
  is_occupied?: boolean;
  is_available?: boolean;
  is_initial?: boolean;
  sort_order?: number;
  is_active?: boolean;
}

// ============================================
// Station Status Transitions
// ============================================

// Auto-trigger event types
export type AutoTriggerEvent =
  | 'session_start'
  | 'session_end'
  | 'order_placed'
  | 'order_completed'
  | 'payment_received'
  | 'manual_clean';

export interface StationStatusTransition {
  id: number;
  business_id: number;
  from_status_id: number;
  to_status_id: number;
  from_status?: StationStatus;
  to_status?: StationStatus;
  name?: string;
  requires_confirmation: boolean;
  auto_trigger_event?: AutoTriggerEvent;
  auto_trigger_delay_seconds: number;
  allowed_roles?: number[];
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateStationStatusTransitionRequest {
  from_status_id: number;
  to_status_id: number;
  name?: string;
  requires_confirmation?: boolean;
  auto_trigger_event?: AutoTriggerEvent;
  auto_trigger_delay_seconds?: number;
  allowed_roles?: number[];
  sort_order?: number;
}

export interface UpdateStationStatusTransitionRequest {
  name?: string;
  requires_confirmation?: boolean;
  auto_trigger_event?: AutoTriggerEvent;
  auto_trigger_delay_seconds?: number;
  allowed_roles?: number[];
  sort_order?: number;
  is_active?: boolean;
}

export interface ValidateTransitionRequest {
  from_status_id: number;
  to_status_id: number;
}

export interface ValidateTransitionResponse {
  is_valid: boolean;
  requires_confirmation: boolean;
  transition_name?: string;
  message?: string;
}

// ============================================
// Object Type (for service areas)
// ============================================

/**
 * ObjectType - defines the type of units in a service area
 * Each service area contains exactly ONE type of unit
 * - TABLE: Restaurant tables
 * - SEAT: Individual seats (theatre, stadium)
 * - COUNTER: Counter positions (bar, diner)
 */
export enum ObjectType {
  TABLE = 'TABLE',
  SEAT = 'SEAT',
  COUNTER = 'COUNTER',
}

// ============================================
// Layout Configuration (Data-Driven Station Config)
// ============================================

/**
 * LayoutType - how stations are generated in a service area
 * - GRID: Row/column based layout (theatres, stadiums, exam halls)
 * - FREEFORM_TEMPLATE: Template-based layout (restaurants with tables)
 * - THEATRE: Cinema-style layout with sections, column groups, and seat types
 */
export enum LayoutType {
  GRID = 'GRID',
  FREEFORM_TEMPLATE = 'FREEFORM_TEMPLATE',
  THEATRE = 'THEATRE',
}

/**
 * NumberingStrategy - how stations are numbered in a grid
 */
export enum NumberingStrategy {
  ROW_WISE = 'ROW_WISE', // A1, A2, A3... B1, B2, B3...
  COLUMN_WISE = 'COLUMN_WISE', // A1, B1, C1... A2, B2, C2...
  SNAKE = 'SNAKE', // A1, A2, A3... B3, B2, B1... (alternating direction)
  CUSTOM = 'CUSTOM', // Custom numbering pattern
}

/**
 * SpacingPreset - predefined spacing for freeform templates
 */
export enum SpacingPreset {
  COMPACT = 'COMPACT',
  NORMAL = 'NORMAL',
  LOOSE = 'LOOSE',
}

/**
 * TableOrientation - arrangement of tables in freeform layout
 */
export enum TableOrientation {
  HORIZONTAL = 'HORIZONTAL',
  VERTICAL = 'VERTICAL',
  MIXED = 'MIXED',
}

/**
 * GridLayoutConfig - configuration for GRID layout type
 * Used for theatres, stadiums, exam halls, etc.
 * All fields except rows/columns are optional with sensible defaults.
 */
export interface GridLayoutConfig {
  rows: number;
  columns: number;
  rowGap?: number; // Gap between rows in logical units (default: 1)
  columnGap?: number; // Gap between columns in logical units (default: 1)
  aisleColumns?: number[]; // Column indices that are aisles (0-based)
  aisleRows?: number[]; // Row indices that are aisles (0-based)
  numberingStrategy?: NumberingStrategy; // Default: ROW_WISE
  stationType?: StationKind; // SEAT, CHAIR, etc. (default: SEAT)
  rowLabelPattern?: 'ALPHA' | 'NUMERIC' | 'CUSTOM'; // A,B,C or 1,2,3 (default: ALPHA)
  startRowLabel?: string; // Custom start label (e.g., 'AA')
  startColNumber?: number; // Custom start column number
  seatTypeMap?: Record<string, SeatType>; // Map of "row-col" to seat type
  priceModifierMap?: Record<string, number>; // Map of "row-col" to price modifier
}

/**
 * FreeformTemplateLayoutConfig - configuration for FREEFORM_TEMPLATE layout
 * Used for restaurants, cafes, bars, etc.
 * All fields except tableCount/seatsPerTable are optional with sensible defaults.
 */
export interface FreeformTemplateLayoutConfig {
  tableCount: number;
  seatsPerTable: number; // Default seats per table
  spacingPreset?: SpacingPreset; // Default: COMFORTABLE
  orientation?: TableOrientation; // Default: HORIZONTAL
  tableShape?: StationShape; // Default table shape (default: RECTANGLE)
  tableCapacity?: number; // Default capacity per table
  labelPrefix?: string; // e.g., 'T' for T1, T2, T3...
  labelStartNumber?: number; // Starting number for labels
  columnCount?: number; // Number of columns to arrange tables
}

/**
 * TheatreLayoutConfig - cinema-style layout with sections, rows, and seats
 * Stored as JSON and used by CinemaLayoutEditor
 */
export interface TheatreLayoutConfig {
  sections: Array<{
    id: string;
    name: string;
    position: 'top' | 'main' | 'bottom';
    columnGroups: Array<{
      id: string;
      name: string;
      maxSeats: number;
      gapAfter: number;
      alignment: 'left' | 'center' | 'right';
    }>;
    rows: Array<{
      label: string;
      alignment: 'left' | 'center' | 'right';
      isPathwayAfter?: boolean;
      seats: Array<{
        id: string;
        row: string;
        col: number;
        groupId: string;
        type: 'standard' | 'dbox' | 'wheelchair' | 'unavailable';
      }>;
    }>;
  }>;
  screenWidth: number;
  pathwayPositions: number[];
  // Display settings
  seatSize?: number; // Seat size in pixels (default: 22)
  seatGap?: number; // Gap between seats horizontally (default: 4)
  rowGap?: number; // Gap between rows vertically (default: 6)
}

/**
 * ServiceAreaLayoutConfig - unified config for service area layout
 */
export interface ServiceAreaLayoutConfig {
  layoutType: LayoutType;
  grid?: GridLayoutConfig;
  template?: FreeformTemplateLayoutConfig;
  theatre?: TheatreLayoutConfig; // Theatre/cinema layout
  lastGeneratedAt?: string; // ISO timestamp of last generation
  generatedCount?: number; // Number of stations generated
}

/**
 * StationDraft - a generated station before saving to database
 * Used for preview and bulk creation
 */
export interface StationDraft {
  logical_key: string; // Deterministic key for matching on regeneration
  label: string;
  kind: StationKind;
  capacity?: number;
  row_label?: string;
  col_number?: number;
  section_name?: string;
  section_color?: string;
  seat_type?: SeatType;
  price_modifier?: number;
  // Grid position (0-based row/col for rendering, not storage)
  gridRow?: number;
  gridCol?: number;
  // Whether this position is an aisle (skip station creation)
  isAisle?: boolean;
}

/**
 * PlacementMode - how units are assigned within a service area
 * - PER_TABLE: Assign one table at a time
 * - PER_SEAT: Assign one seat at a time
 * - PER_COUNTER_SLOT: Assign one counter position at a time
 */
export enum PlacementMode {
  PER_TABLE = 'PER_TABLE',
  PER_SEAT = 'PER_SEAT',
  PER_COUNTER_SLOT = 'PER_COUNTER_SLOT',
}

/**
 * RoutingMode - how customers are routed to service areas
 * - AVAILABILITY: Route to area with most available capacity
 * - ROUND_ROBIN: Rotate through areas based on lowest load
 */
export enum RoutingMode {
  AVAILABILITY = 'AVAILABILITY',
  ROUND_ROBIN = 'ROUND_ROBIN',
}

// ============================================
// Floor
// ============================================

/**
 * Floor setup status - wizard completion state
 */
export type FloorSetupStatus = 'draft' | 'areas_configured' | 'mappings_configured' | 'active';

export interface Floor {
  id: number;
  business_id: number;
  branch_id: number;
  name: string;
  description?: string;
  color?: string;
  sort_order: number;
  is_active: boolean;
  setup_status: FloorSetupStatus;
  created_at: string;
  updated_at: string;
  // Joined fields
  areas?: StationArea[];
}

/**
 * Floor status response - computed status for wizard step gating
 */
export interface FloorStatusResponse {
  floor_id: number;
  setup_status: FloorSetupStatus;
  has_areas: boolean;
  has_service_areas: boolean;
  has_stations: boolean;
  has_service_mappings: boolean;
  is_complete: boolean;
  can_advance_to_areas: boolean;
  can_advance_to_mappings: boolean;
  can_advance_to_review: boolean;
  can_activate: boolean;
}

export interface CreateFloorRequest {
  name: string;
  description?: string;
  color?: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface UpdateFloorRequest {
  name?: string;
  description?: string;
  color?: string;
  sort_order?: number;
  is_active?: boolean;
  setup_status?: FloorSetupStatus;
}

// ============================================
// Station Area
// ============================================

export interface StationArea {
  id: number;
  business_id: number;
  branch_id: number;
  floor_id?: number;
  parent_area_id?: number;
  name: string;
  description?: string;
  // Service area configuration
  is_service_area: boolean;
  object_type?: ObjectType;
  // Data-driven layout configuration (replaces canvas positioning)
  layout_type?: LayoutType;
  layout_config?: ServiceAreaLayoutConfig;
  // Visual styling (kept for tree/preview display)
  color?: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Joined fields
  floor?: Floor;
  parent_area?: StationArea;
  children?: StationArea[];
  stations?: Station[];
}

export interface CreateStationAreaRequest {
  floor_id?: number;
  parent_area_id?: number;
  name: string;
  description?: string;
  is_service_area?: boolean;
  object_type?: ObjectType;
  // Data-driven layout configuration
  layout_type?: LayoutType;
  layout_config?: ServiceAreaLayoutConfig;
  color?: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface UpdateStationAreaRequest {
  floor_id?: number;
  parent_area_id?: number;
  name?: string;
  description?: string;
  is_service_area?: boolean;
  object_type?: ObjectType;
  // Data-driven layout configuration
  layout_type?: LayoutType;
  layout_config?: ServiceAreaLayoutConfig;
  color?: string;
  sort_order?: number;
  is_active?: boolean;
}

// ============================================
// Service Area Link
// ============================================

export interface ServiceAreaLink {
  id: number;
  service_id: number;
  area_id: number;
  placement_mode: PlacementMode;
  priority: number;
  label_for_ui?: string;
  is_active: boolean;
  // Routing configuration
  routing_mode: RoutingMode;
  max_concurrent: number;
  is_default: boolean;
  created_at: string;
  updated_at: string;
  // Joined fields
  area?: StationArea;
}

export interface CreateServiceAreaLinkRequest {
  service_id: number;
  area_id: number;
  placement_mode?: PlacementMode;
  priority?: number;
  label_for_ui?: string;
  is_active?: boolean;
  // Routing configuration
  routing_mode?: RoutingMode;
  max_concurrent?: number;
  is_default?: boolean;
}

export interface UpdateServiceAreaLinkRequest {
  placement_mode?: PlacementMode;
  priority?: number;
  label_for_ui?: string;
  is_active?: boolean;
  // Routing configuration
  routing_mode?: RoutingMode;
  max_concurrent?: number;
  is_default?: boolean;
}

export interface ServiceAreaLinkItemRequest {
  area_id: number;
  placement_mode?: PlacementMode;
  priority?: number;
  label_for_ui?: string;
  is_active?: boolean;
  // Routing configuration
  routing_mode?: RoutingMode;
  max_concurrent?: number;
  is_default?: boolean;
}

export interface BulkServiceAreaLinkRequest {
  service_id: number;
  links: ServiceAreaLinkItemRequest[];
}

// ============================================
// Service Station Link (granular station-level linking)
// ============================================

export type ScopeType = 'AREA' | 'STATION';

export interface ServiceStationLink {
  id: number;
  service_id: number;
  area_id: number;
  station_id?: number;
  scope_type: ScopeType;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Joined fields
  area?: StationArea;
  station?: Station;
}

export interface CreateServiceStationLinkRequest {
  service_id: number;
  area_id: number;
  station_id?: number;
  scope_type?: ScopeType;
  priority?: number;
  is_active?: boolean;
}

export interface UpdateServiceStationLinkRequest {
  station_id?: number;
  scope_type?: ScopeType;
  priority?: number;
  is_active?: boolean;
}

export interface ServiceStationLinkItemRequest {
  area_id: number;
  station_id?: number;
  scope_type?: ScopeType;
  priority?: number;
  is_active?: boolean;
}

export interface BulkServiceStationLinkRequest {
  service_id: number;
  links: ServiceStationLinkItemRequest[];
}

// ============================================
// Area Allocation & Hierarchy
// ============================================

/**
 * Response when picking an area for a service
 */
export interface AreaAllocationResponse {
  area_id: number;
  area_name: string;
  routing_mode: RoutingMode;
  current_load: number;
  max_capacity: number;
  available_capacity: number;
}

/**
 * Response for area load query
 */
export interface AreaLoadResponse {
  area_id: number;
  service_id: number;
  current_load: number;
}

/**
 * Response for area capacity query
 */
export interface AreaCapacityResponse {
  area_id: number;
  total_capacity: number;
  station_count: number;
}

/**
 * Nested area structure with children
 */
export interface AreaWithChildren extends StationArea {
  children?: AreaWithChildren[];
}

/**
 * Floor with nested areas hierarchy
 */
export interface FloorWithAreas extends Floor {
  areas?: AreaWithChildren[];
}

/**
 * Full area hierarchy response for a branch
 */
export interface AreaHierarchyResponse {
  branch_id: number;
  floors: FloorWithAreas[];
}

// ============================================
// Station
// ============================================

export interface Station {
  id: number;
  business_id: number;
  branch_id: number;
  area_id?: number;
  label: string;
  capacity?: number;
  status_id?: number;
  status?: StationStatus;
  qr_token?: string;
  qr_token_hash?: string;
  created_at: string;
  updated_at: string;
  // Joined fields
  area_name?: string;
  active_session?: StationSession;

  // Station kind (table, seat, room, screen, etc.)
  kind: StationKind;

  // Parent station (e.g., screen for seats)
  parent_station_id?: number;
  parent_station?: Station;
  children?: Station[];

  // Logical key for data-driven regeneration (deterministic identifier)
  logical_key?: string; // e.g., "SVC{areaId}-R{row}-C{col}" for grid layouts

  // Theatre grid positioning (for seat maps - derived from layout config)
  row_label?: string; // A, B, C, etc.
  col_number?: number; // 1, 2, 3, etc.

  // Section grouping
  section_name?: string; // Left, Center, Right, Balcony, etc.
  section_color?: string; // Hex color for section visualization

  // Seat type and pricing
  seat_type?: SeatType;
  price_modifier?: number; // e.g., 1.2 for premium seats
  price_modifier_type?: 'percentage' | 'fixed';

  // Booking constraints
  min_booking_duration_minutes?: number;
  max_booking_duration_minutes?: number;
  buffer_time_minutes?: number; // Time between bookings for cleanup

  // Booking state
  is_active?: boolean;
  is_bookable?: boolean;
  sort_order?: number;
  notes?: string;

  // Canvas position for flexible layout (persisted for drag-and-drop editor)
  position_x?: number;
  position_y?: number;
  position_width?: number;
  position_height?: number;
  position_rotation?: number;
}

export interface CreateStationRequest {
  label: string;
  area_id?: number;
  capacity?: number;
  kind?: StationKind;
  parent_station_id?: number;
  logical_key?: string;
  row_label?: string;
  col_number?: number;
  section_name?: string;
  section_color?: string;
  seat_type?: SeatType;
  price_modifier?: number;
  price_modifier_type?: 'percentage' | 'fixed';
  min_booking_duration_minutes?: number;
  max_booking_duration_minutes?: number;
  buffer_time_minutes?: number;
  is_bookable?: boolean;
  sort_order?: number;
}

export interface UpdateStationRequest {
  label?: string;
  area_id?: number;
  capacity?: number;
  status_id?: number;
  kind?: StationKind;
  parent_station_id?: number;
  logical_key?: string;
  row_label?: string;
  col_number?: number;
  section_name?: string;
  section_color?: string;
  seat_type?: SeatType;
  price_modifier?: number;
  price_modifier_type?: 'percentage' | 'fixed';
  min_booking_duration_minutes?: number;
  max_booking_duration_minutes?: number;
  buffer_time_minutes?: number;
  is_active?: boolean;
  is_bookable?: boolean;
  sort_order?: number;
}

// ============================================
// Station Session
// ============================================

export interface StationSession {
  id: number;
  station_id: number;
  customer_id?: number;
  guest_count?: number;
  status: StationSessionStatus;
  started_at: string;
  ended_at?: string;
  notes?: string;
  created_by?: number;
  created_at: string;
  updated_at: string;
  // Joined fields
  station_label?: string;
  customer_name?: string;
  orders?: StationSessionOrder[];
}

export interface StationSessionOrder {
  id: number;
  session_id: number;
  order_id: number;
  created_at: string;
}

export interface CreateStationSessionRequest {
  customer_id?: number;
  guest_count?: number;
  notes?: string;
}

export interface UpdateStationSessionRequest {
  status?: StationSessionStatus;
  guest_count?: number;
  notes?: string;
}

// ============================================
// Station Settings
// ============================================

export interface StationSettings {
  id: number;
  business_id: number;
  branch_id?: number;
  label_singular: string;
  label_plural: string;
  enable_qr_ordering: boolean;
  auto_end_session_on_bill_settle: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpdateStationSettingsRequest {
  label_singular?: string;
  label_plural?: string;
  enable_qr_ordering?: boolean;
  auto_end_session_on_bill_settle?: boolean;
}

// ============================================
// Station Board (Live View)
// ============================================

export interface StationBoardItem {
  station: Station;
  active_session?: StationSession;
}

export interface StationBoardResponse {
  stations: StationBoardItem[];
  areas: StationArea[];
  statuses: StationStatus[];
  summary: StationBoardSummary;
}

export interface StationStatusCountEntry {
  status_id: number;
  status_name: string;
  display_name: string;
  color?: string;
  count: number;
}

export interface StationBoardSummary {
  total: number;
  by_status: StationStatusCountEntry[];
}

// ============================================
// Station Analytics
// ============================================

export interface GetStationAnalyticsRequest {
  business_id: number;
  branch_id?: number;
  station_id?: number;
  start_date: string;
  end_date: string;
  granularity?: 'hour' | 'day' | 'week';
}

export interface StationAnalyticsResponse {
  summary: StationAnalyticsSummary;
  by_station: StationAnalyticsByStation[];
  utilization_over_time: StationUtilizationBucket[];
}

export interface StationAnalyticsSummary {
  total_sessions: number;
  avg_session_duration_min: number;
  avg_occupancy_rate: number;
  total_dine_in_revenue: number;
  avg_group_size: number;
  avg_bill_per_session: number;
}

export interface StationAnalyticsByStation {
  station_id: number;
  label: string;
  area_name?: string;
  session_count: number;
  avg_session_duration_min: number;
  occupancy_rate: number;
  total_revenue: number;
}

export interface StationUtilizationBucket {
  bucket_start: string;
  bucket_end: string;
  avg_occupancy_rate: number;
  active_session_count: number;
}

// ============================================
// QR Scan
// ============================================

export interface QRScanResponse {
  station_id: number;
  station_label: string;
  branch_id: number;
  branch_name: string;
  business_id: number;
  business_name: string;
  active_session?: StationSession;
  enable_qr_ordering: boolean;
}

// ============================================
// Station Layout (Data-Driven)
// ============================================

export interface UpdateStationLayoutRequest {
  logical_key?: string;
  row_label?: string;
  col_number?: number;
  // Canvas position for flexible layout
  position_x?: number;
  position_y?: number;
  position_width?: number;
  position_height?: number;
  position_rotation?: number;
}

export interface StationLayoutItem {
  station_id: number;
  logical_key?: string;
  row_label?: string;
  col_number?: number;
  // Canvas position for flexible layout
  position_x?: number;
  position_y?: number;
  position_width?: number;
  position_height?: number;
  position_rotation?: number;
}

export interface BulkUpdateStationLayoutsRequest {
  layouts: StationLayoutItem[];
}

// ============================================
// Station Layout Config (Saved layouts - Data-Driven)
// ============================================

export interface StationLayoutConfig {
  id: number;
  business_id: number;
  branch_id: number;
  area_id?: number;
  name: string;
  description?: string;
  layout_type: LayoutType;
  metadata?: string; // JSON string of layout configuration
  is_default: boolean;
  is_active: boolean;
  version: number;
  created_by?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateStationLayoutConfigRequest {
  name: string;
  description?: string;
  area_id?: number;
  layout_type?: LayoutType;
  metadata?: string;
  is_default?: boolean;
}

export interface UpdateStationLayoutConfigRequest {
  name?: string;
  description?: string;
  layout_type?: LayoutType;
  metadata?: string;
  is_default?: boolean;
  is_active?: boolean;
}

// ============================================
// Station Availability
// ============================================

export interface FindAvailableStationsRequest {
  date: string;
  start_time: string;
  end_time: string;
  kind?: StationKind;
  min_capacity?: number;
  area_id?: number;
}

export interface StationAvailabilityResponse {
  station_id: number;
  is_available: boolean;
  next_available_time?: string;
  conflicting_bookings?: StationBookingSlot[];
}

export interface StationBookingSlot {
  booking_id: number;
  start_time: string;
  end_time: string;
  customer_name?: string;
}

export interface StationBookingsResponse {
  station_id: number;
  date: string;
  bookings: StationBookingSlot[];
}

// ============================================
// Station Assignment (for orders/bookings)
// ============================================

export type StationAssignmentEntityType = 'order' | 'booking';

export interface AutoAssignStationRequest {
  entity_type: StationAssignmentEntityType;
  entity_id: number;
  kind?: string; // Optional: filter by station kind
}

export interface AutoAssignStationResponse {
  station_id: number;
  station_label: string;
  entity_type: StationAssignmentEntityType;
  entity_id: number;
  assignment_mode: StationAssignmentMode;
  assigned_at: string;
}

export interface AssignStationRequest {
  entity_type: StationAssignmentEntityType;
  entity_id: number;
  station_id: number;
}

export interface UnassignStationRequest {
  entity_type: StationAssignmentEntityType;
  entity_id: number;
}

export interface StationAssignmentResponse {
  entity_type: StationAssignmentEntityType;
  entity_id: number;
  station_id?: number;
  station_label?: string;
  assignment_mode: StationAssignmentMode;
  assigned_at?: string;
}

// ============================================
// Station Hierarchy (Groups and Seats)
// ============================================

/**
 * Group-level station kinds (Level-1)
 * These are the "venues" that contain seats/tables
 */
export const GROUP_STATION_KINDS: StationKind[] = [
  StationKind.SCREEN,
  StationKind.ROOM,
  StationKind.GENERIC,
];

/**
 * Seat-level station kinds (Level-2)
 * These are the atomic bookable units inside groups
 */
export const SEAT_STATION_KINDS: StationKind[] = [
  StationKind.SEAT,
  StationKind.TABLE,
  StationKind.CHAIR,
  StationKind.COUNTER,
  StationKind.BAY,
];

/**
 * Check if a station is a group (Level-1)
 */
export function isStationGroup(station: Station): boolean {
  return (
    station.parent_station_id === undefined &&
    GROUP_STATION_KINDS.includes(station.kind)
  );
}

/**
 * Check if a station is a seat/table (Level-2)
 */
export function isStationSeat(station: Station): boolean {
  return station.parent_station_id !== undefined;
}

/**
 * StationGroup represents a group-level station with aggregated child stats
 * This is used for the Stations Dashboard which shows only group-level stations
 */
export interface StationGroup {
  id: number;
  business_id: number;
  branch_id: number;
  area_id?: number;
  kind: StationKind;
  label: string;
  capacity?: number;
  status_id?: number;
  notes?: string;
  sort_order: number;
  is_active: boolean;
  is_bookable: boolean;

  // Layout positioning
  pos_x?: number;
  pos_y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  shape?: StationShape;

  // Theatre grid positioning (for seat maps)
  row_label?: string;
  col_number?: number;

  // Section grouping
  section_name?: string;
  section_color?: string;

  // Seat type and pricing
  seat_type?: SeatType;
  price_modifier?: number;
  price_modifier_type?: 'percentage' | 'fixed';

  // Timestamps
  created_at: string;
  updated_at: string;

  // Aggregated stats from child seats/tables
  total_seats: number;
  occupied_seats: number;
  available_seats: number;
  total_capacity: number;

  // Related entities
  area?: StationArea;
  status?: StationStatus;
  children?: Station[];
}

/**
 * StationGroupsBoardResponse represents the station groups board view
 * This is the hierarchy-aware version of StationBoardResponse
 */
export interface StationGroupsBoardResponse {
  groups: StationGroup[];
  areas: StationArea[];
  statuses: StationStatus[];
}

/**
 * Layout type for station layout configs
 * - floor_plan: Branch-wide layout of Station Groups
 * - seat_map: Per-group layout of seats/tables
 */
export type StationLayoutType = 'floor_plan' | 'seat_map';

// ============================================
// Bulk Station Creation Types
// ============================================

/**
 * Configuration for a single row of seats in bulk creation
 */
export interface SeatRowConfig {
  row_label: string; // A, B, C, etc.
  start_col: number; // Starting column number
  end_col: number; // Ending column number
  skip_cols?: number[]; // Column numbers to skip (for aisles)
  seat_type?: SeatType; // standard, premium, vip, wheelchair, etc.
  price_modifier?: string; // Price adjustment e.g. "+50.00" or "-10.00"
  capacity?: number; // Default capacity per seat (usually 1)
}

/**
 * Request to bulk create seats (theatre-style)
 */
export interface BulkCreateSeatsRequest {
  area_id: number; // Must be a service area with object_type=SEAT
  rows: SeatRowConfig[];
  section_name?: string; // Optional section name for all seats
  section_color?: string; // Optional section color
}

/**
 * Configuration for a single table in bulk creation
 */
export interface TableConfig {
  label?: string; // Optional custom label (if not using auto-numbering)
  capacity: number;
  shape?: StationShape; // rectangle, circle, square, oval
}

/**
 * Request to bulk create tables (restaurant-style)
 */
export interface BulkCreateTablesRequest {
  area_id: number; // Must be a service area with object_type=TABLE
  tables: TableConfig[];
  label_prefix?: string; // Optional prefix like "T" for T1, T2, etc.
  start_number?: number; // Starting number for auto-labeling
  section_name?: string; // Optional section name for all tables
  section_color?: string; // Optional section color
}

/**
 * Response for bulk station creation
 */
export interface BulkCreateStationsResponse {
  success: boolean;
  message: string;
  created_count: number;
  stations: Station[];
  errors?: string[];
}

// ============================================
// Floor Plan Types (SVG-based visual layout)
// ============================================

/**
 * Floor Plan Element Type - types of draggable elements on the floor plan canvas
 */
export type FloorPlanElementType =
  | 'table'
  | 'seat'
  | 'chair'
  | 'wall'
  | 'area'
  | 'label'
  | 'door'
  | 'stage';

/**
 * Floor Plan Element - a single draggable element on the floor plan canvas
 */
export interface FloorPlanElement {
  id: string;
  type: FloorPlanElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  metadata: {
    label?: string;
    capacity?: number;
    stationLogicalKey?: string; // Link to Station record
    serviceAreaId?: number; // Link to ServiceArea record
    color?: string;
    shape?: 'rectangle' | 'circle' | 'square' | 'oval';
    [key: string]: unknown;
  };
}

/**
 * Floor Plan - a visual layout for a branch
 */
export interface FloorPlan {
  id: number;
  business_id: number;
  branch_id: number;
  floor_id?: number; // Link to logical floor entity
  name: string;
  description?: string;
  width: number;
  height: number;
  grid_size: number;
  elements: FloorPlanElement[];
  is_active: boolean;
  is_default: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/**
 * Floor Plan List Item - for listing floor plans (without elements for performance)
 */
export interface FloorPlanListItem {
  id: number;
  business_id: number;
  branch_id: number;
  floor_id?: number; // Link to logical floor entity
  name: string;
  description?: string;
  width: number;
  height: number;
  grid_size: number;
  element_count: number;
  is_active: boolean;
  is_default: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/**
 * Create Floor Plan Request
 */
export interface CreateFloorPlanRequest {
  name: string;
  description?: string;
  floor_id?: number; // Link to logical floor entity
  width?: number;
  height?: number;
  grid_size?: number;
  is_default?: boolean;
}

/**
 * Update Floor Plan Request
 */
export interface UpdateFloorPlanRequest {
  name?: string;
  description?: string;
  floor_id?: number; // Link to logical floor entity
  width?: number;
  height?: number;
  grid_size?: number;
  elements?: FloorPlanElement[];
  is_active?: boolean;
  is_default?: boolean;
  sort_order?: number;
}

// ============================================
// Station Layout V2 (HTML+SVG Editor - replaces Konva canvas)
// ============================================

/**
 * Layout Mode - defines the type of layout
 * - THEATRE: Row-based seating (cinema, stadium)
 * - RESTAURANT: Freeform tables
 * - COUNTER: Counter-style seating
 * - GENERIC: Generic layout
 */
export enum LayoutMode {
  THEATRE = 'THEATRE',
  RESTAURANT = 'RESTAURANT',
  COUNTER = 'COUNTER',
  GENERIC = 'GENERIC',
}

/**
 * Layout Item Kind - types of items in a layout
 */
export enum LayoutItemKind {
  STATION = 'STATION',
  SERVICE_AREA = 'SERVICE_AREA',
  LABEL = 'LABEL',
  WALL = 'WALL',
  DOOR = 'DOOR',
  STAGE = 'STAGE',
}

/**
 * Layout Item Mode - how the item is positioned
 * - ROW_BASED: Position computed from row config (for theatre seats)
 * - ABSOLUTE: Explicit x/y/w/h coordinates
 */
export enum LayoutItemMode {
  ROW_BASED = 'ROW_BASED',
  ABSOLUTE = 'ABSOLUTE',
}

/**
 * Layout Item Shape - shape of the item for SVG rendering
 */
export enum LayoutItemShape {
  RECT = 'RECT',
  CIRCLE = 'CIRCLE',
  POLYGON = 'POLYGON',
}

/**
 * Row Configuration - for theatre-style row-based layouts
 * Allows moving entire rows and adjusting seat spacing
 */
export interface RowConfigDTO {
  id?: number;
  row_index: number; // 0-based row index
  row_label: string; // A, B, C, etc.
  base_y: number; // Y position of the row (0-100 normalized)
  x_offset: number; // X offset for the row (0-100 normalized)
  seat_width: number; // Width of each seat
  seat_height: number; // Height of each seat
  seat_gap: number; // Gap between seats
  seat_count: number; // Number of seats in the row
  skip_columns?: number[]; // Column indices to skip (for aisles)
  seat_type?: string; // standard, premium, vip, etc.
  price_modifier?: number; // Price modifier for the row
  sort_order: number;
  section_index?: number; // Section index for grouping rows
  section_title?: string; // Section title for display
}

/**
 * Layout Item - a single item in the layout (station, label, wall, etc.)
 */
export interface LayoutItemDTO {
  id?: number;
  kind: LayoutItemKind;
  station_id?: number; // Link to Station record (for STATION kind)
  service_area_id?: number; // Link to ServiceArea record (for SERVICE_AREA kind)
  layout_mode: LayoutItemMode;
  // Row-based positioning (for THEATRE mode)
  row_index?: number;
  col_index?: number;
  // Absolute positioning (for RESTAURANT/COUNTER/GENERIC mode)
  x?: number; // 0-100 normalized
  y?: number; // 0-100 normalized
  width?: number; // 0-100 normalized
  height?: number; // 0-100 normalized
  rotation?: number; // Degrees
  // Visual properties
  shape: LayoutItemShape;
  polygon_points?: number[][]; // For POLYGON shape
  fill_color?: string;
  stroke_color?: string;
  stroke_width?: number;
  label?: string;
  font_size?: number;
  z_index: number;
  is_visible: boolean;
  sort_order: number;
}

/**
 * Station Layout V2 - complete layout with rows and items
 */
export interface StationLayoutV2DTO {
  id: number;
  business_id: number;
  branch_id: number;
  area_id?: number;
  name: string;
  description?: string;
  mode: LayoutMode;
  width: number; // Normalized width (default 100)
  height: number; // Normalized height (default 100)
  rows: RowConfigDTO[];
  items: LayoutItemDTO[];
  is_active: boolean;
  is_default: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

/**
 * Station Layout V2 List Response - for listing layouts (without items for performance)
 */
export interface StationLayoutV2ListResponse {
  id: number;
  business_id: number;
  branch_id: number;
  area_id?: number;
  name: string;
  description?: string;
  mode: LayoutMode;
  width: number;
  height: number;
  row_count: number;
  item_count: number;
  is_active: boolean;
  is_default: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

/**
 * Create Station Layout V2 Request
 */
export interface CreateStationLayoutV2Request {
  name: string;
  description?: string;
  area_id?: number;
  mode: LayoutMode;
  width?: number;
  height?: number;
  rows?: Omit<RowConfigDTO, 'id'>[];
  items?: Omit<LayoutItemDTO, 'id'>[];
  is_default?: boolean;
}

/**
 * Update Station Layout V2 Request
 */
export interface UpdateStationLayoutV2Request {
  name?: string;
  description?: string;
  mode?: LayoutMode;
  width?: number;
  height?: number;
  rows?: Omit<RowConfigDTO, 'id'>[];
  items?: Omit<LayoutItemDTO, 'id'>[];
  is_active?: boolean;
  is_default?: boolean;
}

// ============================================
// Station Layout Designer Types (TheaterSeatLayoutDesigner pattern)
// ============================================

/**
 * StationCellKind - types of cells in a station layout
 * - seat: Individual seat (theatre, stadium)
 * - table: Restaurant table
 * - counter: Counter position (bar, diner)
 * - serviceArea: Service area marker
 * - blank: Empty space / aisle
 */
export type StationCellKind = 'seat' | 'table' | 'counter' | 'serviceArea' | 'blank';

/**
 * StationCellStatus - runtime status of a cell
 */
export type StationCellStatus = 'available' | 'booked' | 'selected' | 'disabled' | 'reserved';

/**
 * StationCell - a single cell in the layout (seat, table, counter, etc.)
 * Mirrors TheaterSeat from react-seat-select-development
 */
export interface StationCell {
  id: string;
  label?: string;
  kind: StationCellKind;
  isBlank?: boolean;
  // Link to actual Station record (for runtime operations)
  stationId?: number;
  // Capacity (for tables)
  capacity?: number;
  // Pricing
  priceModifier?: number;
  priceModifierType?: 'percentage' | 'fixed';
  // Visual styling
  color?: string;
  shape?: 'circle' | 'square' | 'rectangle';
}

/**
 * StationRow - array of cells in a row
 */
export type StationRow = StationCell[];

/**
 * StationRowMap - map of row labels to rows (like TheaterSeatMap)
 */
export type StationRowMap = Partial<Record<string, StationRow>>;

/**
 * StationSection - a section in the layout (like TheaterSeatSection)
 * Contains rows of cells
 */
export interface StationSection {
  title?: string;
  price?: number;
  color?: string;
  cells: StationRowMap;
}

/**
 * StationGridLayoutConfig - complete layout configuration (like TheaterSeatConfig)
 * Array of sections, each containing rows of cells
 * Named differently from StationLayoutConfig to avoid conflict
 */
export type StationGridLayoutConfig = StationSection[];

/**
 * InspectorTarget - what is currently selected in the designer
 */
export type StationLayoutInspectorTarget =
  | { type: 'section'; sectionIndex: number }
  | { type: 'row'; sectionIndex: number; rowLabel: string }
  | { type: 'cell'; sectionIndex: number; rowLabel: string; cellIndex: number }
  | null;

// ============================================
// Station Assignment System (Generic Integration)
// ============================================

/**
 * Creation Mode Code - how an entity is created with station assignment
 */
export enum CreationModeCode {
  NO_STATION = 'NO_STATION',
  ASSIGN_STATION_NOW = 'ASSIGN_STATION_NOW',
  CREATE_BOOKING_AND_ASSIGN = 'CREATE_BOOKING_AND_ASSIGN',
  ATTACH_TO_EXISTING_ASSIGNMENT = 'ATTACH_TO_EXISTING_ASSIGNMENT',
  AUTO_ASSIGN_STATION = 'AUTO_ASSIGN_STATION',
}

/**
 * Creation Mode - configurable creation mode for orders/services
 */
export interface CreationMode {
  id: number;
  code: CreationModeCode | string;
  label: string;
  description?: string;
  icon?: string;
  sort_order: number;
  is_active: boolean;
}

/**
 * Order Type Creation Mode - creation mode config for an order type
 */
export interface OrderTypeCreationMode {
  id: number;
  order_type: 'dine_in' | 'takeaway' | 'delivery' | 'pickup';
  creation_mode: CreationMode;
  is_default: boolean;
  requires_station: boolean;
  requires_time_range: boolean;
  sort_order: number;
  is_active: boolean;
}

/**
 * Service Type Creation Mode - creation mode config for a service type
 */
export interface ServiceTypeCreationMode {
  id: number;
  service_type: string;
  creation_mode: CreationMode;
  is_default: boolean;
  requires_station: boolean;
  requires_time_range: boolean;
  allowed_station_kinds?: StationKind[];
  sort_order: number;
  is_active: boolean;
}

/**
 * Station Assignment Target Type - type of entity assigned to a station
 */
export type StationAssignmentTargetType = 'ORDER' | 'BOOKING' | 'SERVICE' | 'EVENT' | 'SESSION';

/**
 * Station Assignment Status - status of a station assignment
 */
export type StationAssignmentStatus = 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'no_show';

/**
 * Station Assignment - generic link between a station and any business entity
 */
export interface StationAssignment {
  id: number;
  business_id: number;
  branch_id: number;
  station_id: number;
  station_label: string;
  target_type: StationAssignmentTargetType;
  target_id: number;
  creation_mode_code?: CreationModeCode | string;
  start_time?: string;
  end_time?: string;
  role: string;
  status: StationAssignmentStatus;
  party_size?: number;
  notes?: string;
  assigned_by?: number;
  assigned_by_name?: string;
  assigned_at: string;
  confirmed_at?: string;
  activated_at?: string;
  completed_at?: string;
  cancelled_at?: string;
  station?: Station;
  created_at: string;
  updated_at: string;
}

/**
 * Station Assignment History - audit trail entry for assignment changes
 */
export interface StationAssignmentHistory {
  id: number;
  assignment_id: number;
  action: 'created' | 'confirmed' | 'activated' | 'moved' | 'cancelled' | 'completed' | 'no_show';
  from_station_id?: number;
  from_station_label?: string;
  to_station_id?: number;
  to_station_label?: string;
  from_status?: string;
  to_status?: string;
  reason?: string;
  performed_by?: number;
  performed_by_name?: string;
  performed_at: string;
}

/**
 * Order Station Assignment Request - station assignment details for order creation
 */
export interface OrderStationAssignmentRequest {
  station_id?: number;
  existing_assignment_id?: number;
  existing_session_id?: number;
  start_time?: string;
  end_time?: string;
  party_size?: number;
  notes?: string;
  preferred_station_kind?: StationKind;
  preferred_area_id?: number;
  preferred_min_capacity?: number;
}

/**
 * Booking Station Assignment Request - station assignment details for booking creation
 */
export interface BookingStationAssignmentRequest {
  station_id?: number;
  party_size?: number;
  notes?: string;
  preferred_station_kind?: StationKind;
  preferred_area_id?: number;
  preferred_min_capacity?: number;
}

/**
 * Create Station Assignment Request
 */
export interface CreateStationAssignmentRequest {
  station_id: number;
  target_type: StationAssignmentTargetType;
  target_id: number;
  creation_mode_code?: CreationModeCode | string;
  start_time?: string;
  end_time?: string;
  role?: string;
  party_size?: number;
  notes?: string;
}

/**
 * Update Station Assignment Request
 */
export interface UpdateStationAssignmentRequest {
  station_id?: number;
  start_time?: string;
  end_time?: string;
  role?: string;
  status?: StationAssignmentStatus;
  party_size?: number;
  notes?: string;
}

/**
 * Move Station Assignment Request
 */
export interface MoveStationAssignmentRequest {
  new_station_id: number;
  reason?: string;
}

/**
 * Cancel Station Assignment Request
 */
export interface CancelStationAssignmentRequest {
  reason?: string;
}

/**
 * Check Station Availability For Assignment Request
 */
export interface CheckStationAvailabilityForAssignmentRequest {
  station_id: number;
  start_time: string;
  end_time: string;
  exclude_assignment_id?: number;
}

/**
 * Station Availability For Assignment Response
 */
export interface StationAvailabilityForAssignmentResponse {
  station_id: number;
  is_available: boolean;
  conflicting_assignments?: StationAssignment[];
}
