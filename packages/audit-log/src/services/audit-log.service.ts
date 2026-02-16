/**
 * Audit Log Service
 * 
 * Generic service for creating and retrieving audit logs
 */

import axios from 'axios';
import type {
  AuditLogEntry,
  AuditLogFilters,
  AuditLogQuery,
  AuditLogResponse,
  AuditLogStats,
  CreateAuditLogRequest,
  ExportFormat,
} from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

class AuditLogService {
  /**
   * Create an audit log entry
   */
  async createLog(request: CreateAuditLogRequest): Promise<AuditLogEntry> {
    try {
      const response = await axios.post<AuditLogEntry>(
        `${API_BASE_URL}/audit-logs`,
        {
          ...request,
          severity: request.severity || 'info',
          status: request.status || 'success',
        },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      console.error('Failed to create audit log:', error);
      throw error;
    }
  }

  /**
   * Get audit logs with filters
   */
  async getLogs(filters?: AuditLogFilters): Promise<PaginatedResponse<AuditLogEntry>> {
    try {
      const response = await axios.get<PaginatedResponse<AuditLogEntry>>(
        `${API_BASE_URL}/audit-logs`,
        {
          params: filters,
          withCredentials: true,
        }
      );
      return response.data;
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
      throw error;
    }
  }

  /**
   * Get a single audit log entry by ID
   */
  async getLogById(id: number): Promise<AuditLogEntry> {
    try {
      const response = await axios.get<AuditLogEntry>(
        `${API_BASE_URL}/audit-logs/${id}`,
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      console.error('Failed to fetch audit log:', error);
      throw error;
    }
  }

  /**
   * Get audit logs for a specific user
   */
  async getUserLogs(userId: number, filters?: Omit<AuditLogFilters, 'actor_id'>): Promise<PaginatedResponse<AuditLogEntry>> {
    return this.getLogs({ ...filters, actor_id: userId });
  }

  /**
   * Get audit logs for a specific business
   */
  async getBusinessLogs(businessId: number, filters?: Omit<AuditLogFilters, 'business_id'>): Promise<PaginatedResponse<AuditLogEntry>> {
    return this.getLogs({ ...filters, business_id: businessId });
  }

  /**
   * Get audit logs for a specific target
   */
  async getTargetLogs(targetType: string, targetId: number, filters?: Omit<AuditLogFilters, 'target_type' | 'target_id'>): Promise<PaginatedResponse<AuditLogEntry>> {
    return this.getLogs({ ...filters, target_type: targetType, target_id: targetId });
  }

  /**
   * Query audit logs with advanced filters (POST endpoint)
   */
  async queryLogs(query: AuditLogQuery): Promise<AuditLogResponse> {
    try {
      const response = await axios.post<AuditLogResponse>(
        `${API_BASE_URL}/audit/query`,
        query,
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      console.error('Failed to query audit logs:', error);
      throw error;
    }
  }

  /**
   * Get audit log statistics
   */
  async getStats(filters?: AuditLogFilters): Promise<AuditLogStats> {
    try {
      const response = await axios.get<AuditLogStats>(
        `${API_BASE_URL}/audit-logs/stats`,
        {
          params: filters,
          withCredentials: true,
        }
      );
      return response.data;
    } catch (error) {
      console.error('Failed to fetch audit log stats:', error);
      throw error;
    }
  }

  /**
   * Export audit logs (returns CSV, JSON, or Excel)
   */
  async exportLogs(filters?: AuditLogFilters, format: ExportFormat = 'csv'): Promise<Blob> {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/audit-logs/export`,
        {
          params: { ...filters, format },
          responseType: 'blob',
          withCredentials: true,
        }
      );
      return response.data;
    } catch (error) {
      console.error('Failed to export audit logs:', error);
      throw error;
    }
  }
}

export const auditLogService = new AuditLogService();
export default auditLogService;

