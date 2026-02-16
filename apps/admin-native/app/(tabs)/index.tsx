import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  TextInput,
  Alert,
  Modal,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import { useNativeAuth } from '@mot/auth/native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type DashboardSection = 'main' | 'analytics' | 'audit' | 'billing' | 'payments' | 'referrals' | 'subscriptions' | 'support' | 'profile' | 'businesses' | 'users' | 'categories' | 'settings';
type AnalyticsMode = 'overview' | 'revenue' | 'users';
type SubscriptionTab = 'plans' | 'subscribers' | 'invoices';
type BusinessFilter = 'all' | 'pending' | 'approved' | 'rejected';
type UserFilter = 'all' | 'active' | 'inactive';

// Types
interface PlatformStats {
  total_users: number;
  total_businesses: number;
  total_orders: number;
  total_revenue: number;
  active_users: number;
  active_businesses: number;
  pending_approvals: number;
  flagged_reviews: number;
  user_growth: number;
  business_growth: number;
  order_growth: number;
  revenue_growth: number;
}

interface SystemHealth {
  database: { status: string };
  api: { status: string };
  cache: { status: string };
  storage: { status: string };
}

interface AuditLog {
  id: number;
  event_type: string;
  severity: string;
  action: string;
  user_id?: number;
  user_name?: string;
  target_type?: string;
  target_id?: number;
  ip_address?: string;
  created_at: string;
}

interface SupportTicket {
  id: number;
  subject: string;
  customer_name?: string;
  business_name?: string;
  status: 'open' | 'in_progress' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  unread_count: number;
  created_at: string;
  updated_at: string;
}

interface PaymentRecord {
  id: number;
  amount: number;
  payment_status: 'completed' | 'pending' | 'failed' | 'refunded';
  payment_method: string;
  customer_name?: string;
  business_name?: string;
  created_at: string;
}

interface SubscriptionPlan {
  id: number;
  name: string;
  price: number;
  billing_cycle: 'monthly' | 'yearly';
  features: string[];
  subscriber_count: number;
  is_active: boolean;
}

interface Subscriber {
  id: number;
  business_name: string;
  plan_name: string;
  status: 'active' | 'cancelled' | 'expired';
  start_date: string;
  next_billing_date?: string;
  amount: number;
}

interface Invoice {
  id: number;
  invoice_number: string;
  business_name: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
  due_date: string;
  paid_at?: string;
}

interface ReferralCode {
  id: number;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  usage_count: number;
  max_usage?: number;
  is_active: boolean;
  expires_at?: string;
}

interface PaymentMetrics {
  totalRevenue: number;
  monthRevenue: number;
  successRate: number;
  averageOrderValue: number;
}

interface GatewayConfig {
  gateway_name: string;
  key_id: string;
  is_test_mode: boolean;
  is_active: boolean;
}

interface StateTaxConfig {
  id: number;
  state_code: string;
  state_name: string;
  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;
  is_active: boolean;
}

type BillingTab = 'gateway' | 'tax';

interface AdminBusiness {
  id: number;
  name: string;
  owner_name?: string;
  email?: string;
  phone?: string;
  status: 'pending' | 'approved' | 'rejected';
  category_name?: string;
  city?: string;
  created_at: string;
  logo_url?: string;
}

interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone_number?: string;
  role: string;
  status: 'active' | 'inactive';
  created_at: string;
  last_login_at?: string;
}

interface AdminCategory {
  id: number;
  name: string;
  description?: string;
  icon?: string;
  businesses_count?: number;
  is_active: boolean;
  created_at: string;
}

// Native API service
const nativeAdminService = {
  async getPlatformStats(): Promise<PlatformStats> {
    return nativeApiClient.get<PlatformStats>('/admin/stats');
  },
  async getSystemHealth(): Promise<SystemHealth> {
    return nativeApiClient.get<SystemHealth>('/admin/health');
  },
  async getAuditLogs(page: number = 1, pageSize: number = 20): Promise<{ data: AuditLog[]; total: number }> {
    return nativeApiClient.get<{ data: AuditLog[]; total: number }>(`/admin/audit-logs?page=${page}&page_size=${pageSize}`);
  },
  async getSupportTickets(): Promise<{ conversations: SupportTicket[] }> {
    return nativeApiClient.get<{ conversations: SupportTicket[] }>('/admin/support/conversations');
  },
  async getPayments(dateRange: string = 'month'): Promise<{ payments: PaymentRecord[]; metrics: PaymentMetrics; total: number }> {
    return nativeApiClient.get<{ payments: PaymentRecord[]; metrics: PaymentMetrics; total: number }>(`/admin/payments?date_range=${dateRange}`);
  },
  async getSubscriptionPlans(): Promise<{ plans: SubscriptionPlan[] }> {
    return nativeApiClient.get<{ plans: SubscriptionPlan[] }>('/admin/subscriptions/plans');
  },
  async getSubscribers(): Promise<{ subscribers: Subscriber[] }> {
    return nativeApiClient.get<{ subscribers: Subscriber[] }>('/admin/subscriptions/subscribers');
  },
  async getInvoices(): Promise<{ invoices: Invoice[] }> {
    return nativeApiClient.get<{ invoices: Invoice[] }>('/admin/subscriptions/invoices');
  },
  async getReferralCodes(): Promise<{ codes: ReferralCode[] }> {
    return nativeApiClient.get<{ codes: ReferralCode[] }>('/admin/referrals/codes');
  },
  async updateProfile(data: { name?: string; phone?: string }): Promise<{ success: boolean }> {
    return nativeApiClient.put<{ success: boolean }>('/admin/profile', data);
  },
  async getGatewayConfig(): Promise<GatewayConfig> {
    return nativeApiClient.get<GatewayConfig>('/subscriptions/admin/payment-gateway/config');
  },
  async updateGatewayConfig(data: Partial<GatewayConfig> & { key_secret?: string; webhook_secret?: string }): Promise<{ success: boolean }> {
    return nativeApiClient.put<{ success: boolean }>('/subscriptions/admin/payment-gateway/config', data);
  },
  async getTaxConfigs(page: number = 1, pageSize: number = 20): Promise<{ data: StateTaxConfig[]; total: number; total_pages: number }> {
    return nativeApiClient.get<{ data: StateTaxConfig[]; total: number; total_pages: number }>(`/subscriptions/admin/tax-configs?page=${page}&page_size=${pageSize}`);
  },
  async updateTaxConfig(stateCode: string, data: { cgst_rate: number; sgst_rate: number; igst_rate: number; is_active: boolean }): Promise<{ success: boolean }> {
    return nativeApiClient.put<{ success: boolean }>(`/subscriptions/admin/tax-configs/${stateCode}`, data);
  },
  // Businesses
  async getAdminBusinesses(status?: BusinessFilter, search?: string, page: number = 1): Promise<{ data: AdminBusiness[]; total: number }> {
    const params = new URLSearchParams();
    if (status && status !== 'all') params.append('status', status);
    if (search) params.append('search', search);
    params.append('page', page.toString());
    return nativeApiClient.get<{ data: AdminBusiness[]; total: number }>(`/admin/businesses?${params.toString()}`);
  },
  async approveBusiness(businessId: number): Promise<{ success: boolean }> {
    return nativeApiClient.post<{ success: boolean }>(`/admin/businesses/${businessId}/approve`);
  },
  async rejectBusiness(businessId: number, reason: string): Promise<{ success: boolean }> {
    return nativeApiClient.post<{ success: boolean }>(`/admin/businesses/${businessId}/reject`, { reason });
  },
  // Users
  async getAdminUsers(status?: UserFilter, search?: string, page: number = 1): Promise<{ data: AdminUser[]; total: number }> {
    const params = new URLSearchParams();
    if (status && status !== 'all') params.append('status', status);
    if (search) params.append('search', search);
    params.append('page', page.toString());
    return nativeApiClient.get<{ data: AdminUser[]; total: number }>(`/admin/users?${params.toString()}`);
  },
  async activateUser(userId: number): Promise<{ success: boolean }> {
    return nativeApiClient.post<{ success: boolean }>(`/admin/users/${userId}/activate`);
  },
  async deactivateUser(userId: number): Promise<{ success: boolean }> {
    return nativeApiClient.post<{ success: boolean }>(`/admin/users/${userId}/deactivate`);
  },
  // Categories
  async getAdminCategories(search?: string): Promise<{ data: AdminCategory[] }> {
    const params = search ? `?search=${search}` : '';
    return nativeApiClient.get<{ data: AdminCategory[] }>(`/admin/categories${params}`);
  },
  async createCategory(data: { name: string; description?: string; icon?: string }): Promise<{ success: boolean; id: number }> {
    return nativeApiClient.post<{ success: boolean; id: number }>('/admin/categories', data);
  },
  async updateCategory(categoryId: number, data: { name: string; description?: string; icon?: string; is_active: boolean }): Promise<{ success: boolean }> {
    return nativeApiClient.put<{ success: boolean }>(`/admin/categories/${categoryId}`, data);
  },
  async deleteCategory(categoryId: number): Promise<{ success: boolean }> {
    return nativeApiClient.delete<{ success: boolean }>(`/admin/categories/${categoryId}`);
  },
};

export default function AdminDashboardScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { user, logout } = useNativeAuth();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [activeSection, setActiveSection] = useState<DashboardSection>('main');
  const [analyticsMode, setAnalyticsMode] = useState<AnalyticsMode>('overview');
  const [subscriptionTab, setSubscriptionTab] = useState<SubscriptionTab>('plans');
  const [billingTab, setBillingTab] = useState<BillingTab>('gateway');
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone_number || '');
  // New section states
  const [businessFilter, setBusinessFilter] = useState<BusinessFilter>('all');
  const [businessSearch, setBusinessSearch] = useState('');
  const [userFilter, setUserFilter] = useState<UserFilter>('all');
  const [userSearch, setUserSearch] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [selectedBusinessId, setSelectedBusinessId] = useState<number | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => nativeAdminService.getPlatformStats(),
    staleTime: 1000 * 60,
  });

  const { data: health, refetch: refetchHealth } = useQuery({
    queryKey: ['system-health'],
    queryFn: () => nativeAdminService.getSystemHealth(),
    staleTime: 1000 * 30,
  });

  const { data: auditData, isLoading: auditLoading, refetch: refetchAudit } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => nativeAdminService.getAuditLogs(),
    enabled: activeSection === 'audit',
  });

  const { data: supportData, isLoading: supportLoading, refetch: refetchSupport } = useQuery({
    queryKey: ['admin-support-tickets'],
    queryFn: () => nativeAdminService.getSupportTickets(),
    enabled: activeSection === 'support',
  });

  const { data: paymentsData, isLoading: paymentsLoading, refetch: refetchPayments } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => nativeAdminService.getPayments('month'),
    enabled: activeSection === 'payments',
  });

  const { data: plansData, refetch: refetchPlans } = useQuery({
    queryKey: ['admin-subscription-plans'],
    queryFn: () => nativeAdminService.getSubscriptionPlans(),
    enabled: activeSection === 'subscriptions',
  });

  const { data: subscribersData, refetch: refetchSubscribers } = useQuery({
    queryKey: ['admin-subscribers'],
    queryFn: () => nativeAdminService.getSubscribers(),
    enabled: activeSection === 'subscriptions' && subscriptionTab === 'subscribers',
  });

  const { data: invoicesData, refetch: refetchInvoices } = useQuery({
    queryKey: ['admin-invoices'],
    queryFn: () => nativeAdminService.getInvoices(),
    enabled: activeSection === 'subscriptions' && subscriptionTab === 'invoices',
  });

  const { data: referralsData, refetch: refetchReferrals } = useQuery({
    queryKey: ['admin-referral-codes'],
    queryFn: () => nativeAdminService.getReferralCodes(),
    enabled: activeSection === 'referrals',
  });

  const { data: gatewayConfig, refetch: refetchGateway } = useQuery({
    queryKey: ['admin-gateway-config'],
    queryFn: () => nativeAdminService.getGatewayConfig(),
    enabled: activeSection === 'billing' && billingTab === 'gateway',
  });

  const { data: taxConfigsData, refetch: refetchTaxConfigs } = useQuery({
    queryKey: ['admin-tax-configs'],
    queryFn: () => nativeAdminService.getTaxConfigs(),
    enabled: activeSection === 'billing' && billingTab === 'tax',
  });

  // New queries for businesses, users, and categories
  const { data: businessesData, isLoading: businessesLoading, refetch: refetchBusinesses } = useQuery({
    queryKey: ['admin-businesses', businessFilter, businessSearch],
    queryFn: () => nativeAdminService.getAdminBusinesses(businessFilter, businessSearch),
    enabled: activeSection === 'businesses',
  });

  const { data: usersData, isLoading: usersLoading, refetch: refetchUsers } = useQuery({
    queryKey: ['admin-users', userFilter, userSearch],
    queryFn: () => nativeAdminService.getAdminUsers(userFilter, userSearch),
    enabled: activeSection === 'users',
  });

  const { data: categoriesData, isLoading: categoriesLoading, refetch: refetchCategories } = useQuery({
    queryKey: ['admin-categories', categorySearch],
    queryFn: () => nativeAdminService.getAdminCategories(categorySearch),
    enabled: activeSection === 'categories',
  });

  // Mutations for businesses
  const approveBusinessMutation = useMutation({
    mutationFn: (businessId: number) => nativeAdminService.approveBusiness(businessId),
    onSuccess: () => {
      Alert.alert('Success', 'Business approved successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-businesses'] });
    },
    onError: () => Alert.alert('Error', 'Failed to approve business'),
  });

  const rejectBusinessMutation = useMutation({
    mutationFn: ({ businessId, reason }: { businessId: number; reason: string }) => nativeAdminService.rejectBusiness(businessId, reason),
    onSuccess: () => {
      Alert.alert('Success', 'Business rejected');
      queryClient.invalidateQueries({ queryKey: ['admin-businesses'] });
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedBusinessId(null);
    },
    onError: () => Alert.alert('Error', 'Failed to reject business'),
  });

  // Mutations for users
  const activateUserMutation = useMutation({
    mutationFn: (userId: number) => nativeAdminService.activateUser(userId),
    onSuccess: () => {
      Alert.alert('Success', 'User activated');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: () => Alert.alert('Error', 'Failed to activate user'),
  });

  const deactivateUserMutation = useMutation({
    mutationFn: (userId: number) => nativeAdminService.deactivateUser(userId),
    onSuccess: () => {
      Alert.alert('Success', 'User deactivated');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: () => Alert.alert('Error', 'Failed to deactivate user'),
  });

  // Mutations for categories
  const createCategoryMutation = useMutation({
    mutationFn: (data: { name: string; description?: string }) => nativeAdminService.createCategory(data),
    onSuccess: () => {
      Alert.alert('Success', 'Category created');
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      setShowAddCategoryModal(false);
      setNewCategoryName('');
      setNewCategoryDesc('');
    },
    onError: () => Alert.alert('Error', 'Failed to create category'),
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (categoryId: number) => nativeAdminService.deleteCategory(categoryId),
    onSuccess: () => {
      Alert.alert('Success', 'Category deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
    onError: () => Alert.alert('Error', 'Failed to delete category'),
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: { name: string; phone: string }) => nativeAdminService.updateProfile(data),
    onSuccess: () => {
      Alert.alert('Success', 'Profile updated successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-profile'] });
    },
    onError: () => {
      Alert.alert('Error', 'Failed to update profile');
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (activeSection === 'main') {
      await Promise.all([refetchStats(), refetchHealth()]);
    } else if (activeSection === 'audit') {
      await refetchAudit();
    } else if (activeSection === 'support') {
      await refetchSupport();
    } else if (activeSection === 'payments') {
      await refetchPayments();
    } else if (activeSection === 'subscriptions') {
      await Promise.all([refetchPlans(), refetchSubscribers(), refetchInvoices()]);
    } else if (activeSection === 'referrals') {
      await refetchReferrals();
    } else if (activeSection === 'billing') {
      await Promise.all([refetchGateway(), refetchTaxConfigs()]);
    } else if (activeSection === 'businesses') {
      await refetchBusinesses();
    } else if (activeSection === 'users') {
      await refetchUsers();
    } else if (activeSection === 'categories') {
      await refetchCategories();
    }
    setRefreshing(false);
  }, [activeSection, refetchStats, refetchHealth, refetchAudit, refetchSupport, refetchPayments, refetchPlans, refetchSubscribers, refetchInvoices, refetchReferrals, refetchGateway, refetchTaxConfigs, refetchBusinesses, refetchUsers, refetchCategories]);

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString()}`;
  const formatNumber = (num: number) => num.toLocaleString();

  const sections: { id: DashboardSection; icon: string; label: string }[] = [
    { id: 'main', icon: 'grid', label: 'Dashboard' },
    { id: 'businesses', icon: 'business', label: 'Businesses' },
    { id: 'users', icon: 'people', label: 'Users' },
    { id: 'categories', icon: 'pricetags', label: 'Categories' },
    { id: 'analytics', icon: 'analytics', label: 'Analytics' },
    { id: 'audit', icon: 'document-text', label: 'Audit' },
    { id: 'billing', icon: 'wallet', label: 'Billing' },
    { id: 'payments', icon: 'card', label: 'Payments' },
    { id: 'subscriptions', icon: 'ribbon', label: 'Subs' },
    { id: 'referrals', icon: 'gift', label: 'Referrals' },
    { id: 'support', icon: 'headset', label: 'Support' },
    { id: 'settings', icon: 'settings', label: 'Settings' },
    { id: 'profile', icon: 'person', label: 'Profile' },
  ];

  const getHealthColor = (status?: string) => {
    switch (status) {
      case 'healthy': return 'text-green-500';
      case 'degraded': return 'text-amber-500';
      case 'unhealthy': return 'text-red-500';
      default: return 'text-slate-400';
    }
  };

  const getHealthBg = (status?: string) => {
    switch (status) {
      case 'healthy': return 'bg-green-100';
      case 'degraded': return 'bg-amber-100';
      case 'unhealthy': return 'bg-red-100';
      default: return isDark ? 'bg-slate-700' : 'bg-slate-100';
    }
  };

  const metrics = [
    {
      title: 'Total Users',
      value: formatNumber(stats?.total_users || 0),
      change: stats?.user_growth || 0,
      icon: 'people' as const,
      color: 'bg-blue-500',
    },
    {
      title: 'Businesses',
      value: formatNumber(stats?.total_businesses || 0),
      change: stats?.business_growth || 0,
      icon: 'business' as const,
      color: 'bg-purple-500',
    },
    {
      title: 'Total Orders',
      value: formatNumber(stats?.total_orders || 0),
      change: stats?.order_growth || 0,
      icon: 'cart' as const,
      color: 'bg-green-500',
    },
    {
      title: 'Revenue',
      value: formatCurrency(stats?.total_revenue || 0),
      change: stats?.revenue_growth || 0,
      icon: 'cash' as const,
      color: 'bg-amber-500',
    },
  ];

  const statusCards = [
    { title: 'Active Users', value: stats?.active_users || 0, color: 'text-green-500' },
    { title: 'Active Businesses', value: stats?.active_businesses || 0, color: 'text-green-500' },
    { title: 'Pending Approvals', value: stats?.pending_approvals || 0, color: 'text-amber-500' },
    { title: 'Flagged Reviews', value: stats?.flagged_reviews || 0, color: 'text-red-500' },
  ];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500';
      case 'error': return 'bg-red-400';
      case 'warning': return 'bg-amber-500';
      case 'info': return 'bg-blue-500';
      default: return 'bg-slate-500';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': case 'paid': case 'active': case 'open': return 'text-green-500';
      case 'pending': case 'in_progress': return 'text-amber-500';
      case 'failed': case 'overdue': case 'cancelled': case 'expired': case 'closed': return 'text-red-500';
      case 'refunded': return 'text-purple-500';
      default: return 'text-slate-500';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-amber-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-slate-500';
    }
  };

  if (statsLoading && activeSection === 'main') {
    return (
      <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`} edges={['top']}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text className={`mt-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Render Audit Logs Section
  const renderAuditSection = () => (
    <View className="flex-1">
      <View className="px-4 py-4">
        <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Audit Logs</Text>
        <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>System activity trail</Text>
      </View>
      {auditLoading ? (
        <ActivityIndicator size="large" color="#3B82F6" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={auditData?.data || []}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
          renderItem={({ item }) => (
            <View className={`p-3 rounded-xl mb-2 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center">
                  <View className={`w-2 h-2 rounded-full mr-2 ${getSeverityColor(item.severity)}`} />
                  <Text className={`text-xs font-medium uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {item.event_type}
                  </Text>
                </View>
                <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  {new Date(item.created_at).toLocaleString()}
                </Text>
              </View>
              <Text className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.action}</Text>
              {item.user_name && (
                <Text className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  By: {item.user_name}
                </Text>
              )}
            </View>
          )}
          ListEmptyComponent={
            <View className="items-center py-12">
              <Ionicons name="document-text-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No audit logs found</Text>
            </View>
          }
        />
      )}
    </View>
  );

  // Render Support Section
  const renderSupportSection = () => (
    <View className="flex-1">
      <View className="px-4 py-4">
        <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Support Center</Text>
        <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage support tickets</Text>
      </View>
      {supportLoading ? (
        <ActivityIndicator size="large" color="#3B82F6" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={supportData?.conversations || []}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
          renderItem={({ item }) => (
            <TouchableOpacity className={`p-4 rounded-xl mb-2 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-3">
                  <View className="flex-row items-center mb-1">
                    <View className={`px-2 py-0.5 rounded-full mr-2 ${getPriorityColor(item.priority)}`}>
                      <Text className="text-xs text-white font-medium capitalize">{item.priority}</Text>
                    </View>
                    {item.unread_count > 0 && (
                      <View className="bg-red-500 w-5 h-5 rounded-full items-center justify-center">
                        <Text className="text-xs text-white font-bold">{item.unread_count}</Text>
                      </View>
                    )}
                  </View>
                  <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.subject}</Text>
                  <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {item.customer_name || item.business_name}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className={`text-xs capitalize ${getStatusColor(item.status)}`}>{item.status.replace('_', ' ')}</Text>
                  <Text className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    {new Date(item.updated_at).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View className="items-center py-12">
              <Ionicons name="chatbubbles-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No support tickets</Text>
            </View>
          }
        />
      )}
    </View>
  );

  // Render Payments Section
  const renderPaymentsSection = () => (
    <View className="flex-1">
      <View className="px-4 py-4">
        <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Payment Analytics</Text>
        <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Monitor transactions</Text>
      </View>
      {/* Payment Metrics */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 mb-4">
        {[
          { label: 'Total Revenue', value: formatCurrency(paymentsData?.metrics?.totalRevenue || 0), icon: 'cash', color: 'bg-green-500' },
          { label: 'This Month', value: formatCurrency(paymentsData?.metrics?.monthRevenue || 0), icon: 'trending-up', color: 'bg-blue-500' },
          { label: 'Success Rate', value: `${(paymentsData?.metrics?.successRate || 0).toFixed(1)}%`, icon: 'checkmark-circle', color: 'bg-purple-500' },
          { label: 'Avg Order', value: formatCurrency(paymentsData?.metrics?.averageOrderValue || 0), icon: 'receipt', color: 'bg-amber-500' },
        ].map((m, i) => (
          <View key={i} className={`p-4 rounded-xl mr-3 ${isDark ? 'bg-slate-800' : 'bg-white'}`} style={{ width: 140 }}>
            <View className={`w-8 h-8 rounded-lg ${m.color} items-center justify-center mb-2`}>
              <Ionicons name={m.icon as any} size={16} color="white" />
            </View>
            <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{m.label}</Text>
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{m.value}</Text>
          </View>
        ))}
      </ScrollView>
      {paymentsLoading ? (
        <ActivityIndicator size="large" color="#3B82F6" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={paymentsData?.payments || []}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
          ListHeaderComponent={
            <Text className={`text-sm font-semibold mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Recent Transactions</Text>
          }
          renderItem={({ item }) => (
            <View className={`p-3 rounded-xl mb-2 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(item.amount)}</Text>
                  <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.customer_name || item.business_name}</Text>
                </View>
                <View className="items-end">
                  <Text className={`text-xs capitalize font-medium ${getStatusColor(item.payment_status)}`}>{item.payment_status}</Text>
                  <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    {new Date(item.created_at).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View className="items-center py-12">
              <Ionicons name="card-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No transactions found</Text>
            </View>
          }
        />
      )}
    </View>
  );

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`} edges={['top']}>
      {/* Section Navigation */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="max-h-14 border-b border-slate-200 dark:border-slate-700">
        <View className="flex-row px-3 py-2">
          {sections.map((section) => (
            <TouchableOpacity
              key={section.id}
              onPress={() => setActiveSection(section.id)}
              className={`flex-row items-center px-3 py-2 mr-2 rounded-full ${
                activeSection === section.id
                  ? 'bg-blue-500'
                  : isDark ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            >
              <Ionicons
                name={(activeSection === section.id ? section.icon : `${section.icon}-outline`) as any}
                size={16}
                color={activeSection === section.id ? '#fff' : (isDark ? '#94A3B8' : '#64748B')}
              />
              <Text className={`ml-1.5 text-xs font-medium ${
                activeSection === section.id ? 'text-white' : (isDark ? 'text-slate-400' : 'text-slate-600')
              }`}>{section.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Conditional Section Rendering */}
      {activeSection === 'audit' && renderAuditSection()}
      {activeSection === 'support' && renderSupportSection()}
      {activeSection === 'payments' && renderPaymentsSection()}

      {activeSection === 'main' && (
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={isDark ? '#94A3B8' : '#64748B'} />
        }
      >
        {/* Header */}
        <View className="px-4 pt-4 pb-2">
          <View className="flex-row items-center mb-1">
            <Ionicons name="shield-checkmark" size={24} color="#3B82F6" />
            <Text className={`ml-2 text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Admin Dashboard
            </Text>
          </View>
          <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Welcome back, {user?.name || 'Admin'}
          </Text>
        </View>

        {/* Metrics Grid */}
        <View className="px-4 py-4">
          <View className="flex-row flex-wrap -mx-1.5">
            {metrics.map((metric, index) => (
              <View key={index} className="w-1/2 px-1.5 mb-3">
                <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                  <View className="flex-row items-center justify-between mb-2">
                    <View className={`w-10 h-10 rounded-xl items-center justify-center ${metric.color}`}>
                      <Ionicons name={metric.icon} size={20} color="white" />
                    </View>
                    {metric.change !== 0 && (
                      <View className="flex-row items-center">
                        <Ionicons
                          name={metric.change >= 0 ? 'trending-up' : 'trending-down'}
                          size={14}
                          color={metric.change >= 0 ? '#10B981' : '#EF4444'}
                        />
                        <Text className={`ml-1 text-xs font-medium ${metric.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                          {Math.abs(metric.change)}%
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{metric.title}</Text>
                  <Text className={`text-xl font-bold mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>{metric.value}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Status Cards */}
        <View className="px-4 pb-4">
          <Text className={`text-sm font-semibold mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Status Overview</Text>
          <View className={`rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            {statusCards.map((card, index) => (
              <View key={index} className={`flex-row items-center justify-between p-4 ${index < statusCards.length - 1 ? (isDark ? 'border-b border-slate-700' : 'border-b border-slate-100') : ''}`}>
                <Text className={`${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{card.title}</Text>
                <Text className={`text-lg font-bold ${card.color}`}>{card.value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* System Health */}
        <View className="px-4 pb-4">
          <Text className={`text-sm font-semibold mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>System Health</Text>
          <View className="flex-row flex-wrap -mx-1.5">
            {[
              { label: 'Database', status: health?.database?.status, icon: 'server' as const },
              { label: 'API', status: health?.api?.status, icon: 'cloud' as const },
              { label: 'Cache', status: health?.cache?.status, icon: 'layers' as const },
              { label: 'Storage', status: health?.storage?.status, icon: 'folder' as const },
            ].map((item, index) => (
              <View key={index} className="w-1/2 px-1.5 mb-3">
                <View className={`p-3 rounded-xl ${getHealthBg(item.status)}`}>
                  <View className="flex-row items-center">
                    <Ionicons name={item.icon} size={18} color={item.status === 'healthy' ? '#10B981' : item.status === 'degraded' ? '#F59E0B' : '#94A3B8'} />
                    <View className="ml-2">
                      <Text className="text-xs text-slate-500">{item.label}</Text>
                      <Text className={`text-sm font-medium capitalize ${getHealthColor(item.status)}`}>{item.status || 'Unknown'}</Text>
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Quick Actions */}
        <View className="px-4 pb-8">
          <Text className={`text-sm font-semibold mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Quick Actions</Text>
          <View className="flex-row flex-wrap -mx-1.5">
            {[
              { label: 'Businesses', icon: 'business' as const, route: '/businesses', color: 'bg-purple-500' },
              { label: 'Users', icon: 'people' as const, route: '/users', color: 'bg-blue-500' },
              { label: 'Approvals', icon: 'checkmark-circle' as const, route: '/businesses', color: 'bg-amber-500' },
              { label: 'Categories', icon: 'pricetags' as const, route: '/categories', color: 'bg-green-500' },
            ].map((action, index) => (
              <View key={index} className="w-1/2 px-1.5 mb-3">
                <TouchableOpacity
                  onPress={() => router.push(action.route as '/(tabs)/businesses')}
                  className={`p-4 rounded-xl items-center ${isDark ? 'bg-slate-800' : 'bg-white'}`}
                >
                  <View className={`w-12 h-12 rounded-xl items-center justify-center ${action.color}`}>
                    <Ionicons name={action.icon} size={24} color="white" />
                  </View>
                  <Text className={`mt-2 text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{action.label}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      )}

      {/* Analytics Section */}
      {activeSection === 'analytics' && (
        <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={isDark ? '#94A3B8' : '#64748B'} />}>
          <View className="px-4 py-4">
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Analytics</Text>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Platform performance metrics</Text>
          </View>
          {/* Analytics Mode Tabs */}
          <View className="flex-row px-4 mb-4">
            {(['overview', 'revenue', 'users'] as AnalyticsMode[]).map((mode) => (
              <TouchableOpacity
                key={mode}
                onPress={() => setAnalyticsMode(mode)}
                className={`px-4 py-2 rounded-full mr-2 ${analyticsMode === mode ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
              >
                <Text className={`text-sm font-medium capitalize ${analyticsMode === mode ? 'text-white' : isDark ? 'text-slate-400' : 'text-slate-600'}`}>{mode}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {/* Stats Grid */}
          <View className="px-4">
            <View className="flex-row flex-wrap -mx-1.5">
              {metrics.map((metric, index) => (
                <View key={index} className="w-1/2 px-1.5 mb-3">
                  <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                    <View className={`w-10 h-10 rounded-xl items-center justify-center ${metric.color} mb-2`}>
                      <Ionicons name={metric.icon} size={20} color="white" />
                    </View>
                    <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{metric.title}</Text>
                    <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{metric.value}</Text>
                    {metric.change !== 0 && (
                      <View className="flex-row items-center mt-1">
                        <Ionicons name={metric.change >= 0 ? 'trending-up' : 'trending-down'} size={12} color={metric.change >= 0 ? '#10B981' : '#EF4444'} />
                        <Text className={`ml-1 text-xs ${metric.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>{Math.abs(metric.change)}%</Text>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
          {/* Growth Trends */}
          <View className="px-4 pb-8">
            <Text className={`text-sm font-semibold mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Growth Trends (30 days)</Text>
            <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
              {[
                { label: 'User Growth', value: stats?.user_growth || 0 },
                { label: 'Business Growth', value: stats?.business_growth || 0 },
                { label: 'Revenue Growth', value: stats?.revenue_growth || 0 },
                { label: 'Order Growth', value: stats?.order_growth || 0 },
              ].map((item, index) => (
                <View key={index} className={`py-3 ${index < 3 ? (isDark ? 'border-b border-slate-700' : 'border-b border-slate-100') : ''}`}>
                  <View className="flex-row items-center justify-between mb-1">
                    <Text className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{item.label}</Text>
                    <Text className={`text-sm font-medium ${item.value >= 0 ? 'text-green-500' : 'text-red-500'}`}>{item.value >= 0 ? '+' : ''}{item.value}%</Text>
                  </View>
                  <View className={`h-2 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                    <View className={`h-2 rounded-full ${item.value >= 0 ? 'bg-green-500' : 'bg-red-500'}`} style={{ width: `${Math.min(Math.abs(item.value), 100)}%` }} />
                  </View>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      )}

      {/* Subscriptions Section */}
      {activeSection === 'subscriptions' && (
        <View className="flex-1">
          <View className="px-4 py-4">
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Subscriptions</Text>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage plans and subscribers</Text>
          </View>
          {/* Tabs */}
          <View className="flex-row px-4 mb-4">
            {(['plans', 'subscribers', 'invoices'] as SubscriptionTab[]).map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => setSubscriptionTab(tab)}
                className={`px-4 py-2 rounded-full mr-2 ${subscriptionTab === tab ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
              >
                <Text className={`text-sm font-medium capitalize ${subscriptionTab === tab ? 'text-white' : isDark ? 'text-slate-400' : 'text-slate-600'}`}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <FlatList
            data={subscriptionTab === 'plans' ? (plansData?.plans || []) : subscriptionTab === 'subscribers' ? (subscribersData?.subscribers || []) : (invoicesData?.invoices || [])}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
            renderItem={({ item }) => (
              <View className={`p-4 rounded-xl mb-2 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                {'name' in item && 'features' in item ? (
                  <>
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
                      <View className={`px-2 py-0.5 rounded-full ${item.is_active ? 'bg-green-100' : 'bg-slate-100'}`}>
                        <Text className={`text-xs ${item.is_active ? 'text-green-700' : 'text-slate-500'}`}>{item.is_active ? 'Active' : 'Inactive'}</Text>
                      </View>
                    </View>
                    <Text className={`text-xl font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{formatCurrency(item.price)}<Text className="text-sm font-normal">/{item.billing_cycle}</Text></Text>
                    <Text className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.subscriber_count} subscribers</Text>
                  </>
                ) : 'plan_name' in item ? (
                  <>
                    <View className="flex-row items-center justify-between mb-1">
                      <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.business_name}</Text>
                      <Text className={`text-xs capitalize ${getStatusColor(item.status)}`}>{item.status}</Text>
                    </View>
                    <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.plan_name} • {formatCurrency(item.amount)}</Text>
                    {item.next_billing_date && <Text className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Next billing: {new Date(item.next_billing_date).toLocaleDateString()}</Text>}
                  </>
                ) : (
                  <>
                    <View className="flex-row items-center justify-between mb-1">
                      <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.invoice_number}</Text>
                      <Text className={`text-xs capitalize ${getStatusColor(item.status)}`}>{item.status}</Text>
                    </View>
                    <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.business_name}</Text>
                    <View className="flex-row items-center justify-between mt-1">
                      <Text className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(item.amount)}</Text>
                      <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Due: {new Date(item.due_date).toLocaleDateString()}</Text>
                    </View>
                  </>
                )}
              </View>
            )}
            ListEmptyComponent={
              <View className="items-center py-12">
                <Ionicons name="ribbon-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
                <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No {subscriptionTab} found</Text>
              </View>
            }
          />
        </View>
      )}

      {/* Referrals Section */}
      {activeSection === 'referrals' && (
        <View className="flex-1">
          <View className="px-4 py-4">
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Referral Codes</Text>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage referral programs</Text>
          </View>
          <FlatList
            data={referralsData?.codes || []}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
            renderItem={({ item }) => (
              <View className={`p-4 rounded-xl mb-2 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                <View className="flex-row items-center justify-between mb-2">
                  <View className={`px-3 py-1 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                    <Text className={`font-mono font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.code}</Text>
                  </View>
                  <View className={`px-2 py-0.5 rounded-full ${item.is_active ? 'bg-green-100' : 'bg-slate-100'}`}>
                    <Text className={`text-xs ${item.is_active ? 'text-green-700' : 'text-slate-500'}`}>{item.is_active ? 'Active' : 'Inactive'}</Text>
                  </View>
                </View>
                <View className="flex-row items-center justify-between">
                  <Text className={`text-lg font-bold ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                    {item.discount_type === 'percentage' ? `${item.discount_value}% OFF` : `${formatCurrency(item.discount_value)} OFF`}
                  </Text>
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {item.usage_count}{item.max_usage ? `/${item.max_usage}` : ''} used
                  </Text>
                </View>
                {item.expires_at && (
                  <Text className={`text-xs mt-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    Expires: {new Date(item.expires_at).toLocaleDateString()}
                  </Text>
                )}
              </View>
            )}
            ListEmptyComponent={
              <View className="items-center py-12">
                <Ionicons name="gift-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
                <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No referral codes found</Text>
              </View>
            }
          />
        </View>
      )}

      {/* Billing Section */}
      {activeSection === 'billing' && (
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          <View className="px-4 py-4">
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Billing Settings</Text>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage payment gateway and tax configuration</Text>
          </View>

          {/* Billing Tabs */}
          <View className="flex-row px-4 mb-4">
            {(['gateway', 'tax'] as BillingTab[]).map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => setBillingTab(tab)}
                className={`flex-1 py-2 rounded-lg mx-1 ${billingTab === tab ? 'bg-blue-500' : (isDark ? 'bg-slate-700' : 'bg-slate-200')}`}
              >
                <Text className={`text-center font-medium ${billingTab === tab ? 'text-white' : (isDark ? 'text-slate-300' : 'text-slate-600')}`}>
                  {tab === 'gateway' ? 'Payment Gateway' : 'Tax Config'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Gateway Tab */}
          {billingTab === 'gateway' && (
            <View className="px-4">
              {/* Gateway Status */}
              <View className={`p-4 rounded-xl mb-4 ${gatewayConfig?.is_active ? 'bg-green-50 dark:bg-green-900/20' : 'bg-amber-50 dark:bg-amber-900/20'}`}>
                <View className="flex-row items-center">
                  <Ionicons name={gatewayConfig?.is_active ? 'checkmark-circle' : 'warning'} size={24} color={gatewayConfig?.is_active ? '#22C55E' : '#F59E0B'} />
                  <View className="ml-3 flex-1">
                    <Text className={`font-medium ${gatewayConfig?.is_active ? 'text-green-700' : 'text-amber-700'}`}>
                      {gatewayConfig?.is_active ? 'Gateway Active' : 'Gateway Inactive'}
                    </Text>
                    <Text className={`text-sm ${gatewayConfig?.is_active ? 'text-green-600' : 'text-amber-600'}`}>
                      {gatewayConfig?.gateway_name || 'Razorpay'} {gatewayConfig?.is_test_mode ? '(Test Mode)' : '(Live)'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Gateway Config Card */}
              <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                <Text className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Razorpay Configuration</Text>

                <View className="mb-4">
                  <Text className={`text-sm mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Key ID</Text>
                  <View className={`p-3 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                    <Text className={`font-mono ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{gatewayConfig?.key_id || 'Not configured'}</Text>
                  </View>
                </View>

                <View className="mb-4">
                  <Text className={`text-sm mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Key Secret</Text>
                  <View className={`p-3 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                    <Text className={`font-mono ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>••••••••••••</Text>
                  </View>
                </View>

                <View className="mb-4">
                  <Text className={`text-sm mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Webhook Secret</Text>
                  <View className={`p-3 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                    <Text className={`font-mono ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>••••••••••••</Text>
                  </View>
                </View>

                <View className="flex-row items-center justify-between py-3 border-t border-slate-200 dark:border-slate-700">
                  <Text className={isDark ? 'text-white' : 'text-slate-900'}>Test Mode</Text>
                  <View className={`px-3 py-1 rounded-full ${gatewayConfig?.is_test_mode ? 'bg-amber-100' : 'bg-green-100'}`}>
                    <Text className={gatewayConfig?.is_test_mode ? 'text-amber-700' : 'text-green-700'}>
                      {gatewayConfig?.is_test_mode ? 'Enabled' : 'Disabled'}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center justify-between py-3 border-t border-slate-200 dark:border-slate-700">
                  <Text className={isDark ? 'text-white' : 'text-slate-900'}>Gateway Status</Text>
                  <View className={`px-3 py-1 rounded-full ${gatewayConfig?.is_active ? 'bg-green-100' : 'bg-slate-100'}`}>
                    <Text className={gatewayConfig?.is_active ? 'text-green-700' : 'text-slate-500'}>
                      {gatewayConfig?.is_active ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Info Card */}
              <View className={`mt-4 p-4 rounded-xl ${isDark ? 'bg-blue-900/20' : 'bg-blue-50'}`}>
                <View className="flex-row items-start">
                  <Ionicons name="information-circle" size={20} color="#3B82F6" />
                  <Text className={`ml-2 flex-1 text-sm ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>
                    Payment gateway settings can be modified from the web admin panel. All transactions are securely processed through Razorpay.
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Tax Config Tab */}
          {billingTab === 'tax' && (
            <View className="px-4">
              {/* GST Info Card */}
              <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-blue-900/20' : 'bg-blue-50'}`}>
                <Text className={`font-medium mb-2 ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>GST Structure</Text>
                <Text className={`text-sm ${isDark ? 'text-blue-300/80' : 'text-blue-600'}`}>
                  • CGST + SGST: Applied for intra-state transactions{'\n'}
                  • IGST: Applied for inter-state transactions
                </Text>
              </View>

              {/* Tax Configs List */}
              {taxConfigsData?.data && taxConfigsData.data.length > 0 ? (
                <View className={`rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                  {taxConfigsData.data.map((config: StateTaxConfig, idx: number) => (
                    <View key={config.id} className={`p-4 ${idx < taxConfigsData.data.length - 1 ? 'border-b border-slate-200 dark:border-slate-700' : ''}`}>
                      <View className="flex-row items-center justify-between mb-2">
                        <View>
                          <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{config.state_name}</Text>
                          <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{config.state_code}</Text>
                        </View>
                        <View className={`px-2 py-0.5 rounded-full ${config.is_active ? 'bg-green-100' : 'bg-slate-100'}`}>
                          <Text className={`text-xs ${config.is_active ? 'text-green-700' : 'text-slate-500'}`}>
                            {config.is_active ? 'Active' : 'Inactive'}
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row mt-2">
                        <View className="flex-1 items-center">
                          <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>CGST</Text>
                          <Text className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{config.cgst_rate}%</Text>
                        </View>
                        <View className="flex-1 items-center">
                          <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>SGST</Text>
                          <Text className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{config.sgst_rate}%</Text>
                        </View>
                        <View className="flex-1 items-center">
                          <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>IGST</Text>
                          <Text className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{config.igst_rate}%</Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View className="items-center py-12">
                  <Ionicons name="calculator-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
                  <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No tax configurations found</Text>
                </View>
              )}

              {/* Tax Info */}
              <View className={`mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                <View className="flex-row items-start">
                  <Ionicons name="information-circle" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
                  <Text className={`ml-2 flex-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Tax rates are applied automatically based on the business location and customer location. Edit tax configurations from the web admin panel.
                  </Text>
                </View>
              </View>
            </View>
          )}
          <View className="h-8" />
        </ScrollView>
      )}

      {/* Profile Section */}
      {activeSection === 'profile' && (
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
          <View className="px-4 py-4">
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Profile Settings</Text>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Update your admin profile</Text>
          </View>
          {/* Profile Card */}
          <View className={`mx-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <View className="items-center mb-4">
              <View className="w-20 h-20 rounded-full bg-blue-500 items-center justify-center">
                <Ionicons name="shield-checkmark" size={40} color="white" />
              </View>
              <Text className={`mt-3 text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{user?.name || 'Admin'}</Text>
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{user?.email}</Text>
              <View className="mt-2 px-3 py-1 bg-blue-100 rounded-full">
                <Text className="text-blue-700 text-xs font-medium capitalize">{user?.role?.replace('_', ' ') || 'Admin'}</Text>
              </View>
            </View>
          </View>
          {/* Edit Form */}
          <View className={`mx-4 mt-4 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <Text className={`text-sm font-semibold mb-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Edit Profile</Text>
            <View className="mb-4">
              <Text className={`text-xs mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Display Name</Text>
              <TextInput
                value={profileName}
                onChangeText={setProfileName}
                placeholder="Enter your name"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                className={`p-3 rounded-lg ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-50 text-slate-900'}`}
              />
            </View>
            <View className="mb-4">
              <Text className={`text-xs mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Email (read-only)</Text>
              <View className={`p-3 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                <Text className={isDark ? 'text-slate-400' : 'text-slate-500'}>{user?.email}</Text>
              </View>
            </View>
            <View className="mb-4">
              <Text className={`text-xs mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Phone Number</Text>
              <TextInput
                value={profilePhone}
                onChangeText={setProfilePhone}
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                className={`p-3 rounded-lg ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-50 text-slate-900'}`}
              />
            </View>
            <TouchableOpacity
              onPress={() => updateProfileMutation.mutate({ name: profileName, phone: profilePhone })}
              disabled={updateProfileMutation.isPending}
              className={`p-4 rounded-lg items-center ${updateProfileMutation.isPending ? 'bg-blue-400' : 'bg-blue-500'}`}
            >
              <Text className="text-white font-medium">{updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}</Text>
            </TouchableOpacity>
          </View>
          {/* Logout */}
          <View className="px-4 py-8">
            <TouchableOpacity
              onPress={() => Alert.alert('Logout', 'Are you sure you want to logout?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Logout', style: 'destructive', onPress: () => { logout(); router.replace('/(auth)/login'); } },
              ])}
              className="p-4 rounded-lg items-center bg-red-500"
            >
              <View className="flex-row items-center">
                <Ionicons name="log-out-outline" size={20} color="white" />
                <Text className="text-white font-medium ml-2">Logout</Text>
              </View>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* Businesses Section */}
      {activeSection === 'businesses' && (
        <View className="flex-1">
          <View className="px-4 py-4">
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Businesses</Text>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage and approve businesses</Text>
          </View>
          {/* Search */}
          <View className="px-4 mb-3">
            <View className={`flex-row items-center px-3 py-2 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
              <Ionicons name="search" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
              <TextInput
                value={businessSearch}
                onChangeText={setBusinessSearch}
                placeholder="Search businesses..."
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                className={`flex-1 ml-2 ${isDark ? 'text-white' : 'text-slate-900'}`}
              />
            </View>
          </View>
          {/* Filter Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 mb-4" contentContainerStyle={{ gap: 8 }}>
            {(['all', 'pending', 'approved', 'rejected'] as BusinessFilter[]).map((filter) => (
              <TouchableOpacity
                key={filter}
                onPress={() => setBusinessFilter(filter)}
                className={`px-4 py-2 rounded-lg ${businessFilter === filter ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
              >
                <Text className={`text-sm font-medium capitalize ${businessFilter === filter ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {filter}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {businessesLoading ? (
            <ActivityIndicator size="large" color="#3B82F6" style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={businessesData?.data || []}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              renderItem={({ item }) => (
                <View className={`p-4 rounded-xl mb-3 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                  <View className="flex-row items-start justify-between mb-2">
                    <View className="flex-1">
                      <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
                      <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.owner_name}</Text>
                      {item.category_name && <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{item.category_name}</Text>}
                    </View>
                    <View className={`px-2 py-1 rounded-full ${
                      item.status === 'approved' ? 'bg-green-100' : item.status === 'pending' ? 'bg-amber-100' : 'bg-red-100'
                    }`}>
                      <Text className={`text-xs font-medium capitalize ${
                        item.status === 'approved' ? 'text-green-700' : item.status === 'pending' ? 'text-amber-700' : 'text-red-700'
                      }`}>{item.status}</Text>
                    </View>
                  </View>
                  {item.city && <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{item.city}</Text>}
                  <Text className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    Registered: {new Date(item.created_at).toLocaleDateString()}
                  </Text>
                  {item.status === 'pending' && (
                    <View className="flex-row gap-2 mt-3">
                      <TouchableOpacity
                        onPress={() => approveBusinessMutation.mutate(item.id)}
                        disabled={approveBusinessMutation.isPending}
                        className="flex-1 py-2 bg-green-500 rounded-lg items-center"
                      >
                        <Text className="text-white font-medium text-sm">Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => { setSelectedBusinessId(item.id); setShowRejectModal(true); }}
                        className="flex-1 py-2 bg-red-500 rounded-lg items-center"
                      >
                        <Text className="text-white font-medium text-sm">Reject</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
              ListEmptyComponent={
                <View className="items-center py-12">
                  <Ionicons name="business-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
                  <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No businesses found</Text>
                </View>
              }
            />
          )}
        </View>
      )}

      {/* Users Section */}
      {activeSection === 'users' && (
        <View className="flex-1">
          <View className="px-4 py-4">
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Users</Text>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage platform users</Text>
          </View>
          {/* Search */}
          <View className="px-4 mb-3">
            <View className={`flex-row items-center px-3 py-2 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
              <Ionicons name="search" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
              <TextInput
                value={userSearch}
                onChangeText={setUserSearch}
                placeholder="Search by name or email..."
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                className={`flex-1 ml-2 ${isDark ? 'text-white' : 'text-slate-900'}`}
              />
            </View>
          </View>
          {/* Filter Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 mb-4" contentContainerStyle={{ gap: 8 }}>
            {(['all', 'active', 'inactive'] as UserFilter[]).map((filter) => (
              <TouchableOpacity
                key={filter}
                onPress={() => setUserFilter(filter)}
                className={`px-4 py-2 rounded-lg ${userFilter === filter ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
              >
                <Text className={`text-sm font-medium capitalize ${userFilter === filter ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {filter}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {usersLoading ? (
            <ActivityIndicator size="large" color="#3B82F6" style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={usersData?.data || []}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              renderItem={({ item }) => (
                <View className={`p-4 rounded-xl mb-3 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1">
                      <View className="w-10 h-10 rounded-full bg-blue-500 items-center justify-center mr-3">
                        <Text className="text-white font-bold">{item.name?.charAt(0)?.toUpperCase() || 'U'}</Text>
                      </View>
                      <View className="flex-1">
                        <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
                        <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.email}</Text>
                        <View className="flex-row items-center mt-1">
                          <View className={`px-2 py-0.5 rounded-full ${item.status === 'active' ? 'bg-green-100' : 'bg-slate-100'}`}>
                            <Text className={`text-xs capitalize ${item.status === 'active' ? 'text-green-700' : 'text-slate-500'}`}>{item.status}</Text>
                          </View>
                          <View className="px-2 py-0.5 rounded-full bg-blue-100 ml-1">
                            <Text className="text-xs text-blue-700 capitalize">{item.role}</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                    <TouchableOpacity
                      onPress={() => item.status === 'active'
                        ? deactivateUserMutation.mutate(item.id)
                        : activateUserMutation.mutate(item.id)}
                      disabled={activateUserMutation.isPending || deactivateUserMutation.isPending}
                      className={`px-3 py-2 rounded-lg ${item.status === 'active' ? 'bg-red-100' : 'bg-green-100'}`}
                    >
                      <Text className={`text-sm font-medium ${item.status === 'active' ? 'text-red-700' : 'text-green-700'}`}>
                        {item.status === 'active' ? 'Deactivate' : 'Activate'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <View className="items-center py-12">
                  <Ionicons name="people-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
                  <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No users found</Text>
                </View>
              }
            />
          )}
        </View>
      )}

      {/* Categories Section */}
      {activeSection === 'categories' && (
        <View className="flex-1">
          <View className="px-4 py-4 flex-row items-center justify-between">
            <View>
              <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Categories</Text>
              <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage business categories</Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowAddCategoryModal(true)}
              className="px-3 py-2 bg-blue-500 rounded-lg flex-row items-center"
            >
              <Ionicons name="add" size={18} color="white" />
              <Text className="text-white font-medium ml-1">Add</Text>
            </TouchableOpacity>
          </View>
          {/* Search */}
          <View className="px-4 mb-3">
            <View className={`flex-row items-center px-3 py-2 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
              <Ionicons name="search" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
              <TextInput
                value={categorySearch}
                onChangeText={setCategorySearch}
                placeholder="Search categories..."
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                className={`flex-1 ml-2 ${isDark ? 'text-white' : 'text-slate-900'}`}
              />
            </View>
          </View>
          {categoriesLoading ? (
            <ActivityIndicator size="large" color="#3B82F6" style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={categoriesData?.data || []}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              renderItem={({ item }) => (
                <View className={`p-4 rounded-xl mb-3 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1">
                      <View className="flex-row items-center">
                        <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
                        <View className={`ml-2 px-2 py-0.5 rounded-full ${item.is_active ? 'bg-green-100' : 'bg-slate-100'}`}>
                          <Text className={`text-xs ${item.is_active ? 'text-green-700' : 'text-slate-500'}`}>
                            {item.is_active ? 'Active' : 'Inactive'}
                          </Text>
                        </View>
                      </View>
                      {item.description && <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.description}</Text>}
                      <Text className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{item.businesses_count || 0} businesses</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => Alert.alert('Delete Category', `Delete "${item.name}"?`, [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Delete', style: 'destructive', onPress: () => deleteCategoryMutation.mutate(item.id) },
                      ])}
                      className="p-2"
                    >
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <View className="items-center py-12">
                  <Ionicons name="pricetags-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
                  <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No categories found</Text>
                </View>
              }
            />
          )}
        </View>
      )}

      {/* Settings Section */}
      {activeSection === 'settings' && (
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          <View className="px-4 py-4">
            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Settings</Text>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Platform configuration</Text>
          </View>
          {/* Settings Cards */}
          <View className="px-4">
            {[
              { icon: 'notifications', label: 'Notifications', desc: 'Push notification settings' },
              { icon: 'shield-checkmark', label: 'Security', desc: 'Admin security policies' },
              { icon: 'globe', label: 'Localization', desc: 'Language and region' },
              { icon: 'color-palette', label: 'Appearance', desc: 'Theme and display' },
              { icon: 'server', label: 'System', desc: 'Server and performance' },
              { icon: 'document-text', label: 'Legal', desc: 'Terms and policies' },
            ].map((setting, index) => (
              <TouchableOpacity
                key={index}
                className={`flex-row items-center p-4 rounded-xl mb-3 ${isDark ? 'bg-slate-800' : 'bg-white'}`}
              >
                <View className={`w-10 h-10 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'} items-center justify-center`}>
                  <Ionicons name={setting.icon as any} size={20} color="#3B82F6" />
                </View>
                <View className="flex-1 ml-3">
                  <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{setting.label}</Text>
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{setting.desc}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
              </TouchableOpacity>
            ))}
          </View>
          <View className="h-8" />
        </ScrollView>
      )}

      {/* Reject Business Modal */}
      <Modal visible={showRejectModal} transparent animationType="fade">
        <View className="flex-1 bg-black/50 items-center justify-center px-4">
          <View className={`w-full max-w-md p-6 rounded-2xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <Text className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Reject Business</Text>
            <Text className={`text-sm mb-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Please provide a reason for rejection:</Text>
            <TextInput
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="Enter reason..."
              multiline
              numberOfLines={3}
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              className={`p-3 rounded-lg mb-4 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              style={{ textAlignVertical: 'top', minHeight: 80 }}
            />
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={() => { setShowRejectModal(false); setRejectReason(''); setSelectedBusinessId(null); }}
                className={`flex-1 py-3 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}
              >
                <Text className={`text-center font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => selectedBusinessId && rejectBusinessMutation.mutate({ businessId: selectedBusinessId, reason: rejectReason })}
                disabled={!rejectReason.trim() || rejectBusinessMutation.isPending}
                className="flex-1 py-3 bg-red-500 rounded-lg"
              >
                <Text className="text-center font-medium text-white">
                  {rejectBusinessMutation.isPending ? 'Rejecting...' : 'Reject'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Category Modal */}
      <Modal visible={showAddCategoryModal} transparent animationType="fade">
        <View className="flex-1 bg-black/50 items-center justify-center px-4">
          <View className={`w-full max-w-md p-6 rounded-2xl ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <Text className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Add Category</Text>
            <View className="mb-4">
              <Text className={`text-sm mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Name</Text>
              <TextInput
                value={newCategoryName}
                onChangeText={setNewCategoryName}
                placeholder="Category name"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                className={`p-3 rounded-lg ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              />
            </View>
            <View className="mb-4">
              <Text className={`text-sm mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Description (optional)</Text>
              <TextInput
                value={newCategoryDesc}
                onChangeText={setNewCategoryDesc}
                placeholder="Category description"
                multiline
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                className={`p-3 rounded-lg ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
              />
            </View>
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={() => { setShowAddCategoryModal(false); setNewCategoryName(''); setNewCategoryDesc(''); }}
                className={`flex-1 py-3 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}
              >
                <Text className={`text-center font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => createCategoryMutation.mutate({ name: newCategoryName, description: newCategoryDesc || undefined })}
                disabled={!newCategoryName.trim() || createCategoryMutation.isPending}
                className="flex-1 py-3 bg-blue-500 rounded-lg"
              >
                <Text className="text-center font-medium text-white">
                  {createCategoryMutation.isPending ? 'Creating...' : 'Create'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

