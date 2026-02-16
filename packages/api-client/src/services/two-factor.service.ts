import { apiClient } from '../core/http-client';

// ============================================
// INTERFACES
// ============================================

export interface TwoFactorSettings {
  id: number;
  user_id: number;
  is_enabled: boolean;
  method: 'sms' | 'email' | 'authenticator' | 'backup_code';
  phone_number?: string;
  email?: string;
  secret_key?: string;
  backup_codes_count: number;
  last_used_at?: string;
  enabled_at?: string;
  created_at: string;
  updated_at: string;
}

export interface OTPVerification {
  id: number;
  user_id: number;
  otp_code: string;
  otp_type: 'login' | 'setup' | 'transaction' | 'password_reset';
  delivery_method: 'sms' | 'email';
  is_verified: boolean;
  verified_at?: string;
  expires_at: string;
  created_at: string;
}

export interface BackupCode {
  id: number;
  user_id: number;
  code: string;
  is_used: boolean;
  used_at?: string;
  created_at: string;
}

export interface TrustedDevice {
  id: number;
  user_id: number;
  device_name: string;
  device_fingerprint: string;
  device_info?: Record<string, any>;
  ip_address?: string;
  is_trusted: boolean;
  trusted_at: string;
  last_used_at?: string;
  expires_at?: string;
  created_at: string;
}

export interface TwoFactorAuditLog {
  id: number;
  user_id: number;
  action_type: string;
  action_description: string;
  ip_address?: string;
  device_info?: Record<string, any>;
  success: boolean;
  failure_reason?: string;
  created_at: string;
}

// ============================================
// ENHANCED TWO FACTOR SERVICE
// ============================================

class EnhancedTwoFactorService {
  // 2FA Settings Management
  async enable2FA(data: {
    method: 'sms' | 'email' | 'authenticator';
    phone_number?: string;
    email?: string;
  }): Promise<{
    settings: TwoFactorSettings;
    qr_code?: string;
    secret_key?: string;
  }> {
    return apiClient.post('/2fa/enable', data);
  }

  async verify2FASetup(data: {
    otp_code: string;
  }): Promise<{
    success: boolean;
    backup_codes?: string[];
  }> {
    return apiClient.post('/2fa/verify-setup', data);
  }

  async disable2FA(data: {
    password: string;
    otp_code?: string;
  }): Promise<{ success: boolean }> {
    return apiClient.post('/2fa/disable', data);
  }

  async get2FASettings(): Promise<TwoFactorSettings> {
    return apiClient.get('/2fa/settings');
  }

  async update2FASettings(data: Partial<TwoFactorSettings>): Promise<TwoFactorSettings> {
    return apiClient.put('/2fa/settings', data);
  }

  // OTP Management
  async sendOTP(data: {
    delivery_method: 'sms' | 'email';
    otp_type?: 'login' | 'setup' | 'transaction' | 'password_reset';
  }): Promise<{
    success: boolean;
    expires_in: number;
  }> {
    return apiClient.post('/2fa/otp/send', data);
  }

  async verifyOTP(data: {
    otp_code: string;
    otp_type?: string;
  }): Promise<{
    success: boolean;
    token?: string;
  }> {
    return apiClient.post('/2fa/otp/verify', data);
  }

  // Login Verification
  async verify2FALogin(data: {
    user_id: number;
    otp_code?: string;
    backup_code?: string;
    trust_device?: boolean;
  }): Promise<{
    success: boolean;
    token?: string;
    trusted_device_id?: number;
  }> {
    return apiClient.post('/2fa/verify-login', data);
  }

  async check2FARequired(params?: {
    user_id?: number;
    device_fingerprint?: string;
  }): Promise<{
    required: boolean;
    method?: string;
    trusted_device?: boolean;
  }> {
    return apiClient.get('/2fa/check-required', { params });
  }

  // Backup Codes
  async generateBackupCodes(): Promise<{
    backup_codes: string[];
    generated_at: string;
  }> {
    return apiClient.post('/2fa/backup-codes/generate');
  }

  async useBackupCode(data: {
    backup_code: string;
  }): Promise<{
    success: boolean;
    remaining_codes: number;
  }> {
    return apiClient.post('/2fa/backup-codes/use', data);
  }

  async getBackupCodesStatus(): Promise<{
    total_codes: number;
    used_codes: number;
    remaining_codes: number;
    last_generated_at?: string;
  }> {
    return apiClient.get('/2fa/backup-codes/status');
  }

  // Trusted Devices
  async trustDevice(data: {
    device_name: string;
    device_fingerprint: string;
    device_info?: Record<string, any>;
    trust_duration_days?: number;
  }): Promise<TrustedDevice> {
    return apiClient.post('/2fa/trusted-devices', data);
  }

  async revokeDevice(id: number): Promise<{ success: boolean }> {
    return apiClient.delete(`/2fa/trusted-devices/${id}`);
  }

  async getTrustedDevices(): Promise<TrustedDevice[]> {
    return apiClient.get('/2fa/trusted-devices');
  }

  // Audit Logs
  async getAuditLogs(params?: {
    action_type?: string;
    success?: boolean;
    start_date?: string;
    end_date?: string;
    page?: number;
    limit?: number;
  }): Promise<{ logs: TwoFactorAuditLog[]; total: number }> {
    return apiClient.get('/2fa/audit-logs', { params });
  }

  // Admin Functions
  async enforce2FA(data: {
    user_id?: number;
    business_id?: number;
    role?: string;
    enforce: boolean;
  }): Promise<{
    affected_users: number;
    success: boolean;
  }> {
    return apiClient.post('/2fa/enforce', data);
  }

  async unlockAccount(data: {
    user_id: number;
    reason: string;
  }): Promise<{
    success: boolean;
    message: string;
  }> {
    return apiClient.post('/2fa/unlock-account', data);
  }
}

export const enhancedTwoFactorService = new EnhancedTwoFactorService();

