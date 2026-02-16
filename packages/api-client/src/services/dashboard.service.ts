// Business & Admin Dashboard Service
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

// Create axios instance with credentials
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ============================================
// TYPES
// ============================================

export interface DashboardOverview {
  total_orders: number;
  active_orders: number;
  completed_orders: number;
  total_revenue: number;
  today_revenue: number;
  queue_length: number;
  average_wait_time: number;
  upcoming_appointments: number;
}

export interface RealtimeMetrics {
  active_orders: number;
  queue_length: number;
  current_wait_time: number;
  staff_online: number;
  last_updated: string;
}

export interface ActiveOrder {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  status: string;
  total_amount: number;
  created_at: string;
  estimated_completion?: string;
}

export interface QueueStatus {
  total_in_queue: number;
  waiting: number;
  in_service: number;
  average_wait_time: number;
  queue_entries: any[];
}

export interface StaffPerformance {
  staff_id: number;
  staff_name: string;
  orders_completed: number;
  customers_served: number;
  average_service_time: number;
  rating: number;
}

export interface RevenueChartData {
  date: string;
  revenue: number;
  orders: number;
}

export interface TopProduct {
  product_id: number;
  product_name: string;
  quantity_sold: number;
  revenue: number;
}

export interface RecentActivity {
  id: number;
  activity_type: string;
  description: string;
  user_name?: string;
  created_at: string;
}

export interface UpcomingAppointment {
  id: number;
  customer_name: string;
  customer_phone?: string;
  service_name: string;
  appointment_time: string;
  duration: number;
  status: string;
}

export interface PlatformStats {
  total_users: number;
  total_businesses: number;
  total_orders: number;
  total_revenue: number;
  active_users_today: number;
  pending_approvals: number;
}

export interface AuditLog {
  id: number;
  user_id: number;
  user_name: string;
  action: string;
  entity_type: string;
  entity_id: number;
  changes: any;
  ip_address: string;
  created_at: string;
}

export interface DashboardSystemHealth {
  status: 'healthy' | 'degraded' | 'down';
  database: 'connected' | 'disconnected';
  redis: 'connected' | 'disconnected';
  api_response_time: number;
  uptime: number;
}

// ============================================
// BUSINESS DASHBOARD ROUTES
// ============================================

export const businessDashboardService = {
  // Dashboard overview
  getDashboardOverview: async (businessId?: number): Promise<DashboardOverview> => {
    const response = await api.get('/dashboard/overview', { params: { business_id: businessId } });
    return response.data;
  },

  // Realtime metrics
  getRealtimeMetrics: async (businessId?: number): Promise<RealtimeMetrics> => {
    const response = await api.get('/dashboard/realtime', { params: { business_id: businessId } });
    return response.data;
  },

  // Active orders
  getActiveOrders: async (businessId?: number): Promise<ActiveOrder[]> => {
    const response = await api.get('/dashboard/orders/active', { params: { business_id: businessId } });
    return response.data;
  },

  // Queue status
  getQueueStatus: async (businessId?: number): Promise<QueueStatus> => {
    const response = await api.get('/dashboard/queue/status', { params: { business_id: businessId } });
    return response.data;
  },

  // Staff performance
  getStaffPerformance: async (businessId?: number, period?: string): Promise<StaffPerformance[]> => {
    const response = await api.get('/dashboard/staff/performance', { params: { business_id: businessId, period } });
    return response.data;
  },

  // Revenue chart
  getRevenueChart: async (businessId?: number, period?: string): Promise<RevenueChartData[]> => {
    const response = await api.get('/dashboard/revenue/chart', { params: { business_id: businessId, period } });
    return response.data;
  },

  // Top products
  getTopProducts: async (businessId?: number, limit?: number): Promise<TopProduct[]> => {
    const response = await api.get('/dashboard/products/top', { params: { business_id: businessId, limit } });
    return response.data;
  },

  // Recent activity
  getRecentActivity: async (businessId?: number, limit?: number): Promise<RecentActivity[]> => {
    const response = await api.get('/dashboard/activity', { params: { business_id: businessId, limit } });
    return response.data;
  },

  // Upcoming appointments
  getUpcomingAppointments: async (businessId?: number, limit?: number): Promise<UpcomingAppointment[]> => {
    const response = await api.get('/dashboard/appointments/upcoming', { params: { business_id: businessId, limit } });
    return response.data;
  },

  // Update order status
  updateOrderStatus: async (orderId: number, status: string): Promise<any> => {
    const response = await api.put(`/dashboard/orders/${orderId}/status`, { status });
    return response.data;
  },

  // Queue management
  serveQueueEntry: async (queueId: number): Promise<any> => {
    const response = await api.post(`/dashboard/queue/${queueId}/serve`);
    return response.data;
  },

  skipQueueEntry: async (queueId: number): Promise<any> => {
    const response = await api.post(`/dashboard/queue/${queueId}/skip`);
    return response.data;
  },

  markNoShow: async (queueId: number): Promise<any> => {
    const response = await api.post(`/dashboard/queue/${queueId}/no-show`);
    return response.data;
  },
};

// ============================================
// ADMIN DASHBOARD ROUTES
// ============================================

export const adminDashboardService = {
  // Platform stats
  getPlatformStats: async (): Promise<PlatformStats> => {
    const response = await api.get('/admin/stats');
    return response.data;
  },

  getDashboardStats: async (): Promise<any> => {
    const response = await api.get('/admin/dashboard/stats');
    return response.data;
  },

  // Audit logs
  getAuditLogs: async (params?: { user_id?: number; action?: string; start_date?: string; end_date?: string; limit?: number; offset?: number }): Promise<AuditLog[]> => {
    const response = await api.get('/admin/audit-logs', { params });
    return response.data;
  },

  exportAuditLogs: async (params?: { start_date?: string; end_date?: string }): Promise<Blob> => {
    const response = await api.get('/admin/audit-logs/export', { params, responseType: 'blob' });
    return response.data;
  },

  // Activity
  getRecentActivity: async (limit?: number): Promise<RecentActivity[]> => {
    const response = await api.get('/admin/activity', { params: { limit } });
    return response.data;
  },

  getDashboardActivity: async (limit?: number): Promise<RecentActivity[]> => {
    const response = await api.get('/admin/dashboard/activity', { params: { limit } });
    return response.data;
  },

  // System health
  getSystemHealth: async (): Promise<DashboardSystemHealth> => {
    const response = await api.get('/admin/health');
    return response.data;
  },

  // User management
  getUserManagement: async (params?: { status?: string; role?: string; limit?: number; offset?: number }): Promise<any> => {
    const response = await api.get('/admin/dashboard/users', { params });
    return response.data;
  },

  updateUserStatus: async (userId: number, status: string): Promise<any> => {
    const response = await api.put(`/admin/dashboard/users/${userId}/status`, { status });
    return response.data;
  },

  // Unified user management
  getAllUsers: async (params?: { role?: string; status?: string; search?: string; limit?: number; offset?: number }): Promise<any> => {
    const response = await api.get('/admin/users', { params });
    return response.data;
  },

  getUserById: async (userId: number): Promise<any> => {
    const response = await api.get(`/admin/users/${userId}`);
    return response.data;
  },

  activateUser: async (userId: number): Promise<any> => {
    const response = await api.post(`/admin/users/${userId}/activate`);
    return response.data;
  },

  deactivateUser: async (userId: number): Promise<any> => {
    const response = await api.post(`/admin/users/${userId}/deactivate`);
    return response.data;
  },

  bulkUserAction: async (action: string, userIds: number[]): Promise<any> => {
    const response = await api.post('/admin/users/bulk-action', { action, user_ids: userIds });
    return response.data;
  },

  getUserActivity: async (userId: number, params?: { limit?: number; offset?: number }): Promise<any> => {
    const response = await api.get(`/admin/users/${userId}/activity`, { params });
    return response.data;
  },

  // Super admin role management
  assignAdminRole: async (userId: number, permissions?: string[]): Promise<any> => {
    const response = await api.post(`/super-admin/users/${userId}/assign-admin`, { permissions });
    return response.data;
  },

  revokeAdminRole: async (userId: number): Promise<any> => {
    const response = await api.post(`/super-admin/users/${userId}/revoke-admin`);
    return response.data;
  },

  getAllAdmins: async (): Promise<any> => {
    const response = await api.get('/super-admin/admins');
    return response.data;
  },

  getAdminActivityLogs: async (adminId: number, params?: { limit?: number; offset?: number }): Promise<any> => {
    const response = await api.get(`/super-admin/admins/${adminId}/activity`, { params });
    return response.data;
  },

  // Analytics
  getRevenueTrends: async (params?: { period?: string; start_date?: string; end_date?: string }): Promise<any> => {
    const response = await api.get('/admin/analytics/revenue-trends', { params });
    return response.data;
  },

  getTopBusinesses: async (params?: { period?: string; limit?: number }): Promise<any> => {
    const response = await api.get('/admin/analytics/top-businesses', { params });
    return response.data;
  },

  getUserAcquisitionTrends: async (params?: { period?: string; start_date?: string; end_date?: string }): Promise<any> => {
    const response = await api.get('/admin/analytics/user-acquisition', { params });
    return response.data;
  },

  getOrderTrends: async (params?: { period?: string; start_date?: string; end_date?: string }): Promise<any> => {
    const response = await api.get('/admin/analytics/order-trends', { params });
    return response.data;
  },
};

export default {
  business: businessDashboardService,
  admin: adminDashboardService,
};

