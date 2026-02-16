// ============================================================================
// Operational Excellence - Part 3 (Phases 21-23)
// ============================================================================

// ============================================================================
// Phase 21: Personalized Dashboards
// ============================================================================
export interface DashboardLayout {
  id: number;
  user_id: number;
  layout_name: string;
  layout_type: 'business_owner' | 'manager' | 'staff' | 'customer' | 'admin';
  is_default: boolean;
  grid_configuration: Record<string, any>;
  widgets: DashboardWidget[];
  created_at: string;
  updated_at: string;
}

export interface DashboardWidget {
  id: number;
  layout_id: number;
  widget_type: string;
  widget_title: string;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  configuration: Record<string, any>;
  refresh_interval_seconds?: number;
  is_visible: boolean;
  order_index: number;
}

export interface WidgetData {
  widget_id: number;
  data: Record<string, any>;
  last_updated: string;
  next_refresh?: string;
}

// ============================================================================
// Phase 22: Live Timeline View
// ============================================================================
export interface TimelineView {
  id: number;
  business_id: number;
  view_name: string;
  view_type: 'day' | 'week' | 'month' | 'custom';
  display_mode: 'grid' | 'list' | 'calendar';
  time_slot_duration_minutes: number;
  visible_hours_start: string;
  visible_hours_end: string;
  show_capacity: boolean;
  show_staff: boolean;
  show_resources: boolean;
  color_scheme: 'status' | 'priority' | 'type' | 'custom';
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface TimelineEvent {
  id: number;
  business_id: number;
  event_type: 'booking' | 'appointment' | 'block' | 'break' | 'maintenance' | 'custom';
  event_title: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  staff_id?: number;
  service_id?: number;
  resource_id?: number;
  customer_id?: number;
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  color?: string;
  notes?: string;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface TimelineCapacitySnapshot {
  id: number;
  business_id: number;
  snapshot_time: string;
  total_capacity: number;
  used_capacity: number;
  available_capacity: number;
  utilization_percentage: number;
  concurrent_events: number;
  staff_utilization: Record<string, number>;
  resource_utilization: Record<string, number>;
}

export interface TimelineDragOperation {
  id: number;
  event_id: number;
  operation_type: 'move' | 'resize' | 'create' | 'delete';
  original_start_time: string;
  original_end_time: string;
  new_start_time?: string;
  new_end_time?: string;
  original_staff_id?: number;
  new_staff_id?: number;
  original_resource_id?: number;
  new_resource_id?: number;
  validation_status: 'pending' | 'valid' | 'conflict' | 'invalid';
  conflict_reason?: string;
  performed_by: number;
  performed_at: string;
  applied: boolean;
  reverted: boolean;
}

export interface TimelineFilter {
  id: number;
  user_id: number;
  filter_name: string;
  event_types?: string[];
  statuses?: string[];
  staff_ids?: number[];
  service_ids?: number[];
  resource_ids?: number[];
  priorities?: string[];
  date_range_start?: string;
  date_range_end?: string;
  is_public: boolean;
  is_default: boolean;
  usage_count: number;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// Phase 23: Dark/Light Theme Sync
// ============================================================================
export interface ThemePreference {
  id: number;
  user_id: number;
  business_id?: number;
  theme_mode: 'light' | 'dark' | 'auto';
  current_theme: 'light' | 'dark';
  os_preference: 'light' | 'dark' | 'no-preference';
  manual_override: boolean;
  override_timestamp?: string;
  scheduled_switch_enabled: boolean;
  light_mode_start_time?: string;
  dark_mode_start_time?: string;
  application_scope: 'dashboard' | 'mobile' | 'web' | 'all';
  color_palette_id?: number;
  high_contrast: boolean;
  reduce_motion: boolean;
  transition_duration_ms: number;
  sync_across_devices: boolean;
  created_at: string;
  updated_at: string;
}

export interface ThemeColorPalette {
  id: number;
  palette_name: string;
  palette_type: 'light' | 'dark' | 'both';
  is_public: boolean;
  is_default: boolean;
  category?: string;
  light_primary?: string;
  light_secondary?: string;
  light_accent?: string;
  light_background?: string;
  light_surface?: string;
  light_text_primary?: string;
  light_text_secondary?: string;
  dark_primary?: string;
  dark_secondary?: string;
  dark_accent?: string;
  dark_background?: string;
  dark_surface?: string;
  dark_text_primary?: string;
  dark_text_secondary?: string;
  usage_count: number;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface ThemeSwitchHistory {
  id: number;
  user_id: number;
  from_theme: 'light' | 'dark';
  to_theme: 'light' | 'dark';
  trigger_type: 'manual' | 'os_change' | 'schedule' | 'auto';
  device_type: 'web' | 'mobile' | 'tablet' | 'desktop';
  platform?: string;
  browser?: string;
  switched_at: string;
}

// ============================================================================
// Common Request/Response Types
// ============================================================================
export interface PaginatedRequest {
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  search?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    current_page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
    has_next: boolean;
    has_previous: boolean;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
}

export interface BulkOperationRequest<T> {
  operations: T[];
  validate_only?: boolean;
  stop_on_error?: boolean;
}

export interface BulkOperationResponse {
  total: number;
  successful: number;
  failed: number;
  results: {
    index: number;
    success: boolean;
    error?: string;
    data?: any;
  }[];
}

// ============================================================================
// Real-time/WebSocket Types
// ============================================================================
export interface WebSocketMessage<T = any> {
  event: string;
  data: T;
  timestamp: string;
  request_id?: string;
}

export interface RealtimeUpdate {
  entity_type: string;
  entity_id: number;
  action: 'created' | 'updated' | 'deleted';
  data: Record<string, any>;
  user_id?: number;
  timestamp: string;
}

// ============================================================================
// Analytics & Reporting Types
// ============================================================================
export interface DateRangeFilter {
  start_date: string;
  end_date: string;
  period: 'day' | 'week' | 'month' | 'quarter' | 'year' | 'custom';
}

export interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string | string[];
    borderWidth?: number;
  }[];
}

export interface ExportRequest {
  format: 'csv' | 'excel' | 'pdf' | 'json';
  filters?: Record<string, any>;
  columns?: string[];
  include_headers?: boolean;
}

