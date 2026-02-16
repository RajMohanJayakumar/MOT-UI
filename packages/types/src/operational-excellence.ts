// ============================================================================
// Operational Excellence - Comprehensive Type Definitions
// All 23 Phases + Core Platform Features
// ============================================================================

// ============================================================================
// Phase 1: Smart Time Windows
// ============================================================================
export interface OperationWindow {
  id: number;
  business_id: number;
  operation_mode: 'product_listing' | 'queue_management' | 'both';
  window_name: string;
  start_time: string;
  end_time: string;
  days_of_week: string[];
  auto_enable: boolean;
  auto_disable: boolean;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateOperationWindowRequest {
  business_id: number;
  operation_mode: 'product_listing' | 'queue_management' | 'both';
  window_name: string;
  start_time: string;
  end_time: string;
  days_of_week: string[];
  auto_enable?: boolean;
  auto_disable?: boolean;
  priority?: number;
}

// ============================================================================
// Phase 2: Smart Slot Auto-Refill
// ============================================================================
export interface SlotRefillConfig {
  id: number;
  business_id: number;
  service_id?: number;
  refill_strategy: 'fixed_interval' | 'demand_based' | 'predictive' | 'hybrid';
  refill_interval_minutes?: number;
  min_available_slots: number;
  max_slots_per_refill: number;
  advance_booking_days: number;
  enable_auto_refill: boolean;
  enable_cancellation_refill: boolean;
  cancellation_refill_delay_minutes: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SlotRefillHistory {
  id: number;
  config_id: number;
  refill_trigger: 'scheduled' | 'threshold' | 'cancellation' | 'manual';
  slots_added: number;
  refill_timestamp: string;
  success: boolean;
  error_message?: string;
}

// ============================================================================
// Phase 3: Predictive Load Balancing
// ============================================================================
export interface LoadBalancingRule {
  id: number;
  business_id: number;
  rule_name: string;
  rule_type: 'time_based' | 'capacity_based' | 'demand_based' | 'hybrid';
  source_branch_id?: number;
  target_branch_ids: number[];
  trigger_threshold: number;
  redistribution_percentage: number;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CapacitySnapshot {
  id: number;
  branch_id: number;
  snapshot_time: string;
  total_capacity: number;
  used_capacity: number;
  available_capacity: number;
  utilization_percentage: number;
  queue_length: number;
  avg_wait_time_minutes: number;
}

// ============================================================================
// Phase 4: Duplicate Setup Templates
// ============================================================================
export interface OperationTemplate {
  id: number;
  template_name: string;
  template_type: 'business' | 'branch' | 'service' | 'menu';
  source_business_id?: number;
  source_branch_id?: number;
  is_public: boolean;
  category: string;
  description?: string;
  configuration: Record<string, any>;
  usage_count: number;
  rating: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TemplateApplication {
  id: number;
  template_id: number;
  target_business_id?: number;
  target_branch_id?: number;
  applied_by: number;
  application_status: 'pending' | 'in_progress' | 'completed' | 'failed';
  applied_at: string;
  completed_at?: string;
  error_message?: string;
}

// ============================================================================
// Phase 5: Smart Notifications
// ============================================================================
export interface SmartNotification {
  id: number;
  notification_type: 'booking_reminder' | 'queue_update' | 'order_status' | 'promotion' | 'system_alert';
  recipient_type: 'customer' | 'business' | 'staff' | 'admin';
  recipient_id: number;
  title: string;
  message: string;
  channels: ('push' | 'email' | 'sms' | 'in_app')[];
  priority: 'low' | 'medium' | 'high' | 'urgent';
  scheduled_at?: string;
  sent_at?: string;
  delivery_status: 'pending' | 'sent' | 'delivered' | 'failed' | 'read';
  metadata?: Record<string, any>;
  created_at: string;
}

export interface NotificationPreference {
  id: number;
  user_id: number;
  notification_type: string;
  enable_push: boolean;
  enable_email: boolean;
  enable_sms: boolean;
  enable_in_app: boolean;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
  updated_at: string;
}

// ============================================================================
// Phase 6: In-App Feedback & Rating
// ============================================================================
export interface FeedbackSubmission {
  id: number;
  business_id: number;
  customer_id: number;
  feedback_type: 'service' | 'product' | 'experience' | 'suggestion' | 'complaint';
  rating: number;
  title: string;
  description: string;
  category?: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  status: 'pending' | 'reviewed' | 'resolved' | 'closed';
  response?: string;
  responded_at?: string;
  responded_by?: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface RatingBreakdown {
  business_id: number;
  average_rating: number;
  total_ratings: number;
  five_star: number;
  four_star: number;
  three_star: number;
  two_star: number;
  one_star: number;
  sentiment_positive: number;
  sentiment_neutral: number;
  sentiment_negative: number;
}

// ============================================================================
// Phase 7: In-App Chat
// ============================================================================
export interface ChatConversation {
  id: number;
  business_id: number;
  customer_id: number;
  staff_id?: number;
  conversation_type: 'support' | 'inquiry' | 'complaint' | 'general';
  status: 'active' | 'waiting' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high';
  last_message_at: string;
  unread_count_customer: number;
  unread_count_business: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  sender_type: 'customer' | 'business' | 'system';
  sender_id: number;
  message_type: 'text' | 'image' | 'file' | 'system';
  content: string;
  attachments?: string[];
  is_read: boolean;
  read_at?: string;
  sent_at: string;
}

// ============================================================================
// Phase 8: Business Insights Dashboard
// ============================================================================
export interface BusinessInsight {
  id: number;
  business_id: number;
  insight_type: 'revenue' | 'customer' | 'operations' | 'marketing' | 'performance';
  insight_category: string;
  title: string;
  description: string;
  metric_value: number;
  metric_change_percentage: number;
  trend: 'up' | 'down' | 'stable';
  severity: 'info' | 'warning' | 'critical' | 'success';
  actionable: boolean;
  recommended_action?: string;
  generated_at: string;
  expires_at?: string;
}

export interface PerformanceMetric {
  metric_name: string;
  current_value: number;
  previous_value: number;
  change_percentage: number;
  target_value?: number;
  unit: string;
  period: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

// ============================================================================
// Phase 9: Customer Trends & Loyalty
// ============================================================================
export interface CustomerLoyaltyProgram {
  id: number;
  business_id: number;
  program_name: string;
  program_type: 'points' | 'tier' | 'cashback' | 'subscription';
  points_per_dollar: number;
  redemption_rate: number;
  tier_thresholds?: Record<string, number>;
  benefits: Record<string, any>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerLoyaltyAccount {
  id: number;
  customer_id: number;
  program_id: number;
  current_points: number;
  lifetime_points: number;
  current_tier?: string;
  tier_progress_percentage: number;
  rewards_redeemed: number;
  last_activity_at: string;
  joined_at: string;
}

export interface CustomerTrend {
  trend_type: 'visit_frequency' | 'spending_pattern' | 'preference' | 'churn_risk';
  customer_segment: string;
  metric_value: number;
  trend_direction: 'increasing' | 'decreasing' | 'stable';
  confidence_score: number;
  period_start: string;
  period_end: string;
}

// ============================================================================
// Phase 10: Admin Analytics
// ============================================================================
export interface PlatformAnalytics {
  metric_name: string;
  metric_value: number;
  metric_type: 'count' | 'percentage' | 'currency' | 'duration';
  aggregation_period: 'hourly' | 'daily' | 'weekly' | 'monthly';
  timestamp: string;
  dimensions?: Record<string, string>;
}

export interface BusinessPerformanceReport {
  business_id: number;
  business_name: string;
  total_revenue: number;
  total_orders: number;
  total_customers: number;
  average_rating: number;
  active_services: number;
  completion_rate: number;
  growth_rate: number;
  health_score: number;
  period_start: string;
  period_end: string;
}

