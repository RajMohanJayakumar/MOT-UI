// ============================================================================
// Operational Excellence - Part 2 (Phases 11-23)
// ============================================================================

// ============================================================================
// Phase 11: Advanced Logging & Monitoring
// ============================================================================
export interface SystemLog {
  id: number;
  log_level: 'debug' | 'info' | 'warning' | 'error' | 'critical';
  log_source: string;
  log_category: string;
  message: string;
  stack_trace?: string;
  user_id?: number;
  business_id?: number;
  request_id?: string;
  metadata?: Record<string, any>;
  timestamp: string;
}

export interface MonitoringAlert {
  id: number;
  alert_type: 'performance' | 'error' | 'security' | 'capacity' | 'availability';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  affected_component: string;
  metric_value?: number;
  threshold_value?: number;
  status: 'active' | 'acknowledged' | 'resolved';
  triggered_at: string;
  resolved_at?: string;
  assigned_to?: number;
}

// ============================================================================
// Phase 12: Suspicious Activity Monitor
// ============================================================================
export interface SuspiciousActivity {
  id: number;
  activity_type: 'login_attempt' | 'payment_fraud' | 'data_breach' | 'bot_activity' | 'abuse';
  risk_score: number;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  user_id?: number;
  ip_address: string;
  user_agent: string;
  location?: string;
  description: string;
  indicators: string[];
  status: 'detected' | 'investigating' | 'confirmed' | 'false_positive' | 'resolved';
  detected_at: string;
  resolved_at?: string;
}

export interface SecurityRule {
  id: number;
  rule_name: string;
  rule_type: 'rate_limit' | 'geo_block' | 'pattern_match' | 'anomaly_detection';
  conditions: Record<string, any>;
  action: 'block' | 'challenge' | 'alert' | 'log';
  priority: number;
  is_active: boolean;
  created_at: string;
}

// ============================================================================
// Phase 13: Two-Factor Authentication
// ============================================================================
export interface TwoFactorAuth {
  id: number;
  user_id: number;
  method: 'totp' | 'sms' | 'email' | 'backup_codes';
  is_enabled: boolean;
  is_verified: boolean;
  secret_key?: string;
  backup_codes?: string[];
  phone_number?: string;
  email?: string;
  last_used_at?: string;
  created_at: string;
  updated_at: string;
}

export interface TrustedDevice {
  id: number;
  user_id: number;
  device_name: string;
  device_fingerprint: string;
  device_type: 'web' | 'mobile' | 'tablet' | 'desktop';
  browser?: string;
  os?: string;
  ip_address: string;
  location?: string;
  is_trusted: boolean;
  last_used_at: string;
  expires_at?: string;
  created_at: string;
}

// ============================================================================
// Phase 14: Multi-Language Support (i18n)
// ============================================================================
export interface Language {
  id: number;
  language_code: string;
  language_name: string;
  native_name: string;
  is_rtl: boolean;
  is_active: boolean;
  is_default: boolean;
  flag_emoji: string;
  created_at: string;
}

export interface Translation {
  id: number;
  language_id: number;
  translation_key: string;
  translation_value: string;
  context?: string;
  category: string;
  is_verified: boolean;
  updated_at: string;
}

export interface UserLanguagePreference {
  user_id: number;
  preferred_language_id: number;
  fallback_language_id?: number;
  auto_detect: boolean;
  updated_at: string;
}

// ============================================================================
// Phase 15: Multi-Currency Support
// ============================================================================
export interface Currency {
  id: number;
  currency_code: string;
  currency_name: string;
  currency_symbol: string;
  decimal_places: number;
  is_active: boolean;
  is_default: boolean;
  created_at: string;
}

export interface ExchangeRate {
  id: number;
  from_currency_id: number;
  to_currency_id: number;
  rate: number;
  source: string;
  updated_at: string;
}

export interface PriceInCurrency {
  product_id?: number;
  service_id?: number;
  currency_id: number;
  price: number;
  original_price?: number;
  discount_percentage?: number;
}

// ============================================================================
// Phase 16: Region-Based Visibility
// ============================================================================
export interface Region {
  id: number;
  region_name: string;
  region_code: string;
  country_code: string;
  state_province?: string;
  city?: string;
  postal_codes?: string[];
  geo_fence?: Record<string, any>;
  timezone: string;
  is_active: boolean;
  created_at: string;
}

export interface RegionalContent {
  id: number;
  content_type: 'business' | 'product' | 'service' | 'promotion';
  content_id: number;
  region_ids: number[];
  visibility_rule: 'include' | 'exclude';
  is_active: boolean;
  created_at: string;
}

export interface RegionalCompliance {
  id: number;
  region_id: number;
  compliance_type: 'tax' | 'legal' | 'data_privacy' | 'business_hours';
  rules: Record<string, any>;
  is_mandatory: boolean;
  effective_date: string;
}

// ============================================================================
// Phase 17: Smart Recommendations
// ============================================================================
export interface Recommendation {
  id: number;
  recommendation_type: 'product' | 'service' | 'business' | 'content';
  target_user_id: number;
  recommended_item_id: number;
  recommendation_source: 'collaborative' | 'content_based' | 'hybrid' | 'trending';
  confidence_score: number;
  relevance_score: number;
  reason?: string;
  context?: Record<string, any>;
  is_clicked: boolean;
  is_converted: boolean;
  generated_at: string;
  expires_at?: string;
}

export interface UserPreference {
  id: number;
  user_id: number;
  preference_type: 'category' | 'price_range' | 'location' | 'feature';
  preference_key: string;
  preference_value: string;
  weight: number;
  learned_from: 'explicit' | 'implicit';
  updated_at: string;
}

// ============================================================================
// Phase 18: Business Verification Workflow
// ============================================================================
export interface BusinessVerification {
  id: number;
  business_id: number;
  verification_type: 'identity' | 'address' | 'license' | 'tax' | 'bank';
  verification_status: 'pending' | 'in_review' | 'approved' | 'rejected' | 'expired';
  submitted_documents: string[];
  reviewer_id?: number;
  review_notes?: string;
  rejection_reason?: string;
  submitted_at: string;
  reviewed_at?: string;
  expires_at?: string;
}

export interface VerificationDocument {
  id: number;
  verification_id: number;
  document_type: string;
  document_url: string;
  document_number?: string;
  issue_date?: string;
  expiry_date?: string;
  is_verified: boolean;
  uploaded_at: string;
}

// ============================================================================
// Phase 19: Health Score System
// ============================================================================
export interface HealthScore {
  id: number;
  business_id: number;
  overall_score: number;
  performance_score: number;
  reliability_score: number;
  customer_satisfaction_score: number;
  compliance_score: number;
  financial_health_score: number;
  score_trend: 'improving' | 'stable' | 'declining';
  risk_level: 'low' | 'medium' | 'high';
  recommendations: string[];
  calculated_at: string;
}

export interface HealthMetric {
  metric_name: string;
  metric_value: number;
  weight: number;
  threshold_warning: number;
  threshold_critical: number;
  status: 'healthy' | 'warning' | 'critical';
}

// ============================================================================
// Phase 20: Global Announcements
// ============================================================================
export interface Announcement {
  id: number;
  announcement_type: 'maintenance' | 'feature' | 'promotion' | 'alert' | 'news';
  target_audience: 'all' | 'customers' | 'businesses' | 'staff' | 'admins';
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  display_location: ('banner' | 'modal' | 'notification' | 'dashboard')[];
  start_date: string;
  end_date?: string;
  is_dismissible: boolean;
  is_active: boolean;
  created_by: number;
  created_at: string;
}

export interface AnnouncementView {
  id: number;
  announcement_id: number;
  user_id: number;
  viewed_at: string;
  dismissed_at?: string;
}

