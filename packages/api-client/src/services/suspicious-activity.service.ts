import { apiClient } from '../core/http-client';

// ============================================
// INTERFACES
// ============================================

export interface SuspiciousActivity {
  id: number;
  user_id?: number;
  business_id?: number;
  activity_type: string;
  activity_description: string;
  risk_score: number;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  activity_context?: Record<string, any>;
  ip_address?: string;
  device_fingerprint?: string;
  status: 'pending' | 'investigating' | 'confirmed' | 'false_positive' | 'resolved';
  investigated_by?: number;
  investigated_at?: string;
  resolution_notes?: string;
  detected_at: string;
  created_at: string;
}

export interface FraudDetectionRule {
  id: number;
  rule_name: string;
  rule_description?: string;
  rule_type: 'velocity' | 'pattern' | 'threshold' | 'anomaly';
  rule_conditions: Record<string, any>;
  risk_score_impact: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActivityPattern {
  id: number;
  user_id?: number;
  business_id?: number;
  pattern_type: string;
  pattern_data: Record<string, any>;
  frequency: number;
  last_occurrence: string;
  is_normal: boolean;
  confidence_score: number;
  created_at: string;
  updated_at: string;
}

export interface SecurityAlert {
  id: number;
  alert_type: string;
  alert_severity: 'info' | 'warning' | 'critical';
  alert_message: string;
  alert_context?: Record<string, any>;
  related_activity_id?: number;
  user_id?: number;
  business_id?: number;
  status: 'new' | 'acknowledged' | 'investigating' | 'resolved';
  acknowledged_by?: number;
  acknowledged_at?: string;
  resolved_by?: number;
  resolved_at?: string;
  created_at: string;
}

export interface IPBlacklist {
  id: number;
  ip_address: string;
  reason: string;
  blocked_by?: number;
  blocked_at: string;
  expires_at?: string;
  is_active: boolean;
  created_at: string;
}

export interface DeviceFingerprint {
  id: number;
  user_id?: number;
  device_hash: string;
  device_info: Record<string, any>;
  first_seen_at: string;
  last_seen_at: string;
  is_trusted: boolean;
  risk_score: number;
  created_at: string;
  updated_at: string;
}

// ============================================
// ENHANCED SUSPICIOUS ACTIVITY SERVICE
// ============================================

class EnhancedSuspiciousActivityService {
  // Suspicious Activities
  async createSuspiciousActivity(data: Partial<SuspiciousActivity>): Promise<SuspiciousActivity> {
    return apiClient.post('/security/suspicious-activities', data);
  }

  async updateSuspiciousActivity(id: number, data: Partial<SuspiciousActivity>): Promise<SuspiciousActivity> {
    return apiClient.put(`/security/suspicious-activities/${id}`, data);
  }

  async getSuspiciousActivity(id: number): Promise<SuspiciousActivity> {
    return apiClient.get(`/security/suspicious-activities/${id}`);
  }

  async getSuspiciousActivities(params?: {
    user_id?: number;
    business_id?: number;
    activity_type?: string;
    risk_level?: string;
    status?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }): Promise<{ activities: SuspiciousActivity[]; total: number }> {
    return apiClient.get('/security/suspicious-activities', { params });
  }

  async getSuspiciousActivitySummary(params?: {
    start_date?: string;
    end_date?: string;
  }): Promise<{
    total_activities: number;
    by_risk_level: Record<string, number>;
    by_status: Record<string, number>;
    by_type: Record<string, number>;
  }> {
    return apiClient.get('/security/suspicious-activities/summary', { params });
  }

  // Fraud Detection Rules
  async createFraudDetectionRule(data: Partial<FraudDetectionRule>): Promise<FraudDetectionRule> {
    return apiClient.post('/security/fraud-detection-rules', data);
  }

  async updateFraudDetectionRule(id: number, data: Partial<FraudDetectionRule>): Promise<FraudDetectionRule> {
    return apiClient.put(`/security/fraud-detection-rules/${id}`, data);
  }

  async getFraudDetectionRule(id: number): Promise<FraudDetectionRule> {
    return apiClient.get(`/security/fraud-detection-rules/${id}`);
  }

  async getFraudDetectionRules(params?: {
    rule_type?: string;
    is_active?: boolean;
  }): Promise<{ rules: FraudDetectionRule[]; total: number }> {
    return apiClient.get('/security/fraud-detection-rules', { params });
  }

  async deleteFraudDetectionRule(id: number): Promise<void> {
    return apiClient.delete(`/security/fraud-detection-rules/${id}`);
  }

  async toggleFraudDetectionRule(id: number, data: {
    is_active: boolean;
  }): Promise<FraudDetectionRule> {
    return apiClient.post(`/security/fraud-detection-rules/${id}/toggle`, data);
  }

  // Activity Patterns
  async createActivityPattern(data: Partial<ActivityPattern>): Promise<ActivityPattern> {
    return apiClient.post('/security/activity-patterns', data);
  }

  async updateActivityPattern(id: number, data: Partial<ActivityPattern>): Promise<ActivityPattern> {
    return apiClient.put(`/security/activity-patterns/${id}`, data);
  }

  async getActivityPattern(id: number): Promise<ActivityPattern> {
    return apiClient.get(`/security/activity-patterns/${id}`);
  }

  async getActivityPatterns(params?: {
    user_id?: number;
    business_id?: number;
    pattern_type?: string;
    is_normal?: boolean;
  }): Promise<{ patterns: ActivityPattern[]; total: number }> {
    return apiClient.get('/security/activity-patterns', { params });
  }

  async detectAnomalies(data: {
    user_id?: number;
    business_id?: number;
    activity_data: Record<string, any>;
  }): Promise<{
    is_anomaly: boolean;
    risk_score: number;
    matched_patterns: ActivityPattern[];
  }> {
    return apiClient.post('/security/activity-patterns/detect-anomalies', data);
  }

  // Security Alerts
  async createSecurityAlert(data: Partial<SecurityAlert>): Promise<SecurityAlert> {
    return apiClient.post('/security/security-alerts', data);
  }

  async updateSecurityAlert(id: number, data: Partial<SecurityAlert>): Promise<SecurityAlert> {
    return apiClient.put(`/security/security-alerts/${id}`, data);
  }

  async getSecurityAlert(id: number): Promise<SecurityAlert> {
    return apiClient.get(`/security/security-alerts/${id}`);
  }

  async getSecurityAlerts(params?: {
    alert_type?: string;
    alert_severity?: string;
    status?: string;
    user_id?: number;
    business_id?: number;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }): Promise<{ alerts: SecurityAlert[]; total: number }> {
    return apiClient.get('/security/security-alerts', { params });
  }

  async getSecurityAlertSummary(params?: {
    start_date?: string;
    end_date?: string;
  }): Promise<{
    total_alerts: number;
    by_severity: Record<string, number>;
    by_status: Record<string, number>;
    by_type: Record<string, number>;
  }> {
    return apiClient.get('/security/security-alerts/summary', { params });
  }

  // IP Blacklist
  async createIPBlacklist(data: Partial<IPBlacklist>): Promise<IPBlacklist> {
    return apiClient.post('/security/ip-blacklist', data);
  }

  async updateIPBlacklist(id: number, data: Partial<IPBlacklist>): Promise<IPBlacklist> {
    return apiClient.put(`/security/ip-blacklist/${id}`, data);
  }

  async getIPBlacklist(id: number): Promise<IPBlacklist> {
    return apiClient.get(`/security/ip-blacklist/${id}`);
  }

  async getIPBlacklistEntries(params?: {
    is_active?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ entries: IPBlacklist[]; total: number }> {
    return apiClient.get('/security/ip-blacklist', { params });
  }

  async deleteIPBlacklist(id: number): Promise<void> {
    return apiClient.delete(`/security/ip-blacklist/${id}`);
  }

  async checkIPBlacklist(data: {
    ip_address: string;
  }): Promise<{
    is_blacklisted: boolean;
    entry?: IPBlacklist;
  }> {
    return apiClient.post('/security/ip-blacklist/check', data);
  }

  // Device Fingerprints
  async createDeviceFingerprint(data: Partial<DeviceFingerprint>): Promise<DeviceFingerprint> {
    return apiClient.post('/security/device-fingerprints', data);
  }

  async updateDeviceFingerprint(id: number, data: Partial<DeviceFingerprint>): Promise<DeviceFingerprint> {
    return apiClient.put(`/security/device-fingerprints/${id}`, data);
  }

  async getDeviceFingerprint(id: number): Promise<DeviceFingerprint> {
    return apiClient.get(`/security/device-fingerprints/${id}`);
  }

  async getDeviceFingerprintByHash(hash: string): Promise<DeviceFingerprint> {
    return apiClient.get(`/security/device-fingerprints/hash/${hash}`);
  }

  async getDeviceFingerprints(params?: {
    user_id?: number;
    is_trusted?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ fingerprints: DeviceFingerprint[]; total: number }> {
    return apiClient.get('/security/device-fingerprints', { params });
  }

  // Fraud Detection & Evaluation
  async evaluateFraudRules(data: {
    user_id?: number;
    business_id?: number;
    activity_data: Record<string, any>;
  }): Promise<{
    risk_score: number;
    risk_level: string;
    triggered_rules: FraudDetectionRule[];
    recommendations: string[];
  }> {
    return apiClient.post('/security/evaluate-fraud-rules', data);
  }
}

export const enhancedSuspiciousActivityService = new EnhancedSuspiciousActivityService();

