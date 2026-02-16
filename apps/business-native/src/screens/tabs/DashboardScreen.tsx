import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { nativeApiClient } from '@mot/api-client/native';
import { useNativeAuth } from '@mot/auth/native';

type ViewMode = 'table' | 'board' | 'floor';
type DashboardSection = 'live' | 'analytics' | 'manage' | 'messages' | 'community' | 'subscription';
type AnalyticsMode = 'overview' | 'revenue' | 'customers' | 'operations';
type SubscriptionMode = 'plans' | 'invoices' | 'rewards';
type ManageMode = 'menu' | 'staff' | 'branches' | 'services' | 'process' | 'tax' | 'stations' | 'tags';

interface OrderStats {
  total_orders: number;
  pending_orders: number;
  preparing_orders: number;
  ready_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  today_revenue: number;
  today_orders: number;
}

interface QueueStats {
  total_waiting: number;
  avg_wait_time: number;
  currently_serving: number;
}

interface WorkItem {
  id: number;
  type: 'order' | 'queue';
  status: string;
  customer_name?: string;
  customer_phone?: string;
  total?: number;
  created_at: string;
  items?: { name: string; quantity: number }[];
  stage?: string;
  position?: number;
}

interface AnalyticsData {
  revenue: {
    today: number;
    week: number;
    month: number;
    trend: number;
  };
  orders: {
    today: number;
    week: number;
    month: number;
    avg_value: number;
  };
  customers: {
    total: number;
    new_today: number;
    returning: number;
    retention_rate: number;
  };
  operations: {
    avg_prep_time: number;
    avg_wait_time: number;
    completion_rate: number;
    peak_hours: string[];
  };
}

interface Conversation {
  id: number;
  customer_name: string;
  last_message?: string;
  last_message_at?: string;
  unread_count: number;
}

interface Community {
  id: number;
  name: string;
  member_count: number;
  pending_requests: number;
}

interface SubscriptionPlan {
  id: number;
  code: string;
  name: string;
  description: string;
  price_monthly: number;
  price_yearly: number;
  is_featured: boolean;
  features?: string[];
}

interface BusinessSubscription {
  id: number;
  plan_code: string;
  plan_name: string;
  status: 'active' | 'trial' | 'past_due' | 'cancelled';
  billing_cycle: 'monthly' | 'yearly';
  current_period_end: string;
  auto_renew: boolean;
}

interface SubscriptionInvoice {
  id: number;
  invoice_number: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
  issued_at: string;
}

interface RewardPointsBalance {
  available_points: number;
  lifetime_earned: number;
  lifetime_redeemed: number;
}

// Manage Section interfaces
interface StaffMember {
  id: number;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  phone?: string;
  avatar_url?: string;
}

interface Branch {
  id: number;
  branch_name: string;
  address?: string;
  is_main_branch: boolean;
  is_active: boolean;
  phone?: string;
}

interface ServiceItem {
  id: number;
  name: string;
  description?: string;
  price: number;
  duration_minutes: number;
  is_active: boolean;
  category?: string;
}

interface ProcessStage {
  id: number;
  name: string;
  display_order: number;
  color?: string;
  is_terminal: boolean;
}

interface TaxRate {
  id: number;
  name: string;
  rate: number;
  is_default: boolean;
  applies_to: 'all' | 'items' | 'services';
}

interface Station {
  id: number;
  name: string;
  station_type: string;
  is_active: boolean;
  assigned_staff?: string;
}

interface Tag {
  id: number;
  name: string;
  color: string;
  usage_count: number;
}

// Native API services for business
const nativeBusinessService = {
  async getOrderStats(): Promise<OrderStats> {
    return nativeApiClient.get<OrderStats>('/business/orders/stats');
  },
  async getQueueStats(): Promise<QueueStats> {
    return nativeApiClient.get<QueueStats>('/business/queue/stats');
  },
  async getActiveOrders(): Promise<WorkItem[]> {
    return nativeApiClient.get<WorkItem[]>('/business/orders/active');
  },
  async getAnalytics(): Promise<AnalyticsData> {
    return nativeApiClient.get<AnalyticsData>('/business/analytics/summary');
  },
  async getConversations(): Promise<Conversation[]> {
    return nativeApiClient.get<Conversation[]>('/business/messages');
  },
  async getCommunities(): Promise<Community[]> {
    return nativeApiClient.get<Community[]>('/business/communities');
  },
  async updateOrderStatus(orderId: number, status: string): Promise<void> {
    await nativeApiClient.put(`/business/orders/${orderId}/status`, { status });
  },
  // Subscription APIs
  async getSubscriptionStatus(): Promise<BusinessSubscription | null> {
    return nativeApiClient.get<BusinessSubscription | null>('/subscription/status');
  },
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return nativeApiClient.get<SubscriptionPlan[]>('/subscription/plans');
  },
  async getInvoices(): Promise<{ data: SubscriptionInvoice[] }> {
    return nativeApiClient.get<{ data: SubscriptionInvoice[] }>('/invoices');
  },
  async getRewardPoints(): Promise<RewardPointsBalance> {
    return nativeApiClient.get<RewardPointsBalance>('/rewards/balance');
  },
  async quickActivate(planCode: string, billingCycle: 'monthly' | 'yearly'): Promise<{ success: boolean; message: string }> {
    return nativeApiClient.post<{ success: boolean; message: string }>('/subscription/quick-activate', { plan_code: planCode, billing_cycle: billingCycle });
  },
  // Manage section APIs
  async getStaff(businessId: number): Promise<StaffMember[]> {
    return nativeApiClient.get<StaffMember[]>(`/business/${businessId}/staff`);
  },
  async getBranches(businessId: number): Promise<Branch[]> {
    return nativeApiClient.get<Branch[]>(`/business/${businessId}/branches`);
  },
  async getServices(businessId: number): Promise<ServiceItem[]> {
    return nativeApiClient.get<ServiceItem[]>(`/business/${businessId}/services`);
  },
  async getProcessStages(businessId: number): Promise<ProcessStage[]> {
    return nativeApiClient.get<ProcessStage[]>(`/business/${businessId}/process-stages`);
  },
  async getTaxRates(businessId: number): Promise<TaxRate[]> {
    return nativeApiClient.get<TaxRate[]>(`/business/${businessId}/tax-rates`);
  },
  async getStations(businessId: number): Promise<Station[]> {
    return nativeApiClient.get<Station[]>(`/business/${businessId}/stations`);
  },
  async getTags(businessId: number): Promise<Tag[]> {
    return nativeApiClient.get<Tag[]>(`/business/${businessId}/tags`);
  },
  async toggleStaffStatus(staffId: number, isActive: boolean): Promise<void> {
    await nativeApiClient.put(`/staff/${staffId}/status`, { is_active: isActive });
  },
  async toggleBranchStatus(branchId: number, isActive: boolean): Promise<void> {
    await nativeApiClient.put(`/branches/${branchId}/status`, { is_active: isActive });
  },
  async toggleServiceStatus(serviceId: number, isActive: boolean): Promise<void> {
    await nativeApiClient.put(`/services/${serviceId}/status`, { is_active: isActive });
  },
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function DashboardScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const queryClient = useQueryClient();
  const { businessId } = useNativeAuth();

  const [activeSection, setActiveSection] = useState<DashboardSection>('live');
  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [analyticsMode, setAnalyticsMode] = useState<AnalyticsMode>('overview');
  const [subscriptionMode, setSubscriptionMode] = useState<SubscriptionMode>('plans');
  const [manageMode, setManageMode] = useState<ManageMode | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStage, setSelectedStage] = useState<string>('all');

  // Fetch order stats
  const { data: orderStats, isLoading: isLoadingStats, refetch: refetchStats } = useQuery({
    queryKey: ['business', 'orders', 'stats'],
    queryFn: nativeBusinessService.getOrderStats,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch queue stats
  const { data: queueStats } = useQuery({
    queryKey: ['business', 'queue', 'stats'],
    queryFn: nativeBusinessService.getQueueStats,
    refetchInterval: 30000,
  });

  // Fetch active orders
  const { data: activeOrders = [], isLoading: isLoadingOrders, refetch: refetchOrders } = useQuery({
    queryKey: ['business', 'orders', 'active'],
    queryFn: nativeBusinessService.getActiveOrders,
    refetchInterval: 15000,
    enabled: activeSection === 'live',
  });

  // Fetch analytics
  const { data: analytics, isLoading: isLoadingAnalytics, refetch: refetchAnalytics } = useQuery({
    queryKey: ['business', 'analytics'],
    queryFn: nativeBusinessService.getAnalytics,
    enabled: activeSection === 'analytics',
  });

  // Fetch messages
  const { data: conversations = [], isLoading: isLoadingMessages, refetch: refetchMessages } = useQuery({
    queryKey: ['business', 'messages'],
    queryFn: nativeBusinessService.getConversations,
    enabled: activeSection === 'messages',
  });

  // Fetch communities
  const { data: communities = [], isLoading: isLoadingCommunities, refetch: refetchCommunities } = useQuery({
    queryKey: ['business', 'communities'],
    queryFn: nativeBusinessService.getCommunities,
    enabled: activeSection === 'community',
  });

  // Subscription queries
  const { data: subscriptionStatus, refetch: refetchSubscription } = useQuery({
    queryKey: ['business', 'subscription', 'status'],
    queryFn: nativeBusinessService.getSubscriptionStatus,
    enabled: activeSection === 'subscription',
  });

  const { data: plans = [], isLoading: isLoadingPlans, refetch: refetchPlans } = useQuery({
    queryKey: ['business', 'subscription', 'plans'],
    queryFn: nativeBusinessService.getSubscriptionPlans,
    enabled: activeSection === 'subscription',
  });

  const { data: invoicesData, refetch: refetchInvoices } = useQuery({
    queryKey: ['business', 'subscription', 'invoices'],
    queryFn: nativeBusinessService.getInvoices,
    enabled: activeSection === 'subscription' && subscriptionMode === 'invoices',
  });

  const { data: rewardPoints, refetch: refetchRewards } = useQuery({
    queryKey: ['business', 'subscription', 'rewards'],
    queryFn: nativeBusinessService.getRewardPoints,
    enabled: activeSection === 'subscription' && subscriptionMode === 'rewards',
  });

  // Manage section queries
  const { data: staff = [], isLoading: isLoadingStaff, refetch: refetchStaff } = useQuery({
    queryKey: ['business', 'manage', 'staff', businessId],
    queryFn: () => nativeBusinessService.getStaff(businessId || 0),
    enabled: activeSection === 'manage' && manageMode === 'staff' && !!businessId,
  });

  const { data: branches = [], isLoading: isLoadingBranches, refetch: refetchBranches } = useQuery({
    queryKey: ['business', 'manage', 'branches', businessId],
    queryFn: () => nativeBusinessService.getBranches(businessId || 0),
    enabled: activeSection === 'manage' && manageMode === 'branches' && !!businessId,
  });

  const { data: services = [], isLoading: isLoadingServices, refetch: refetchServices } = useQuery({
    queryKey: ['business', 'manage', 'services', businessId],
    queryFn: () => nativeBusinessService.getServices(businessId || 0),
    enabled: activeSection === 'manage' && manageMode === 'services' && !!businessId,
  });

  const { data: processStages = [], isLoading: isLoadingProcessStages, refetch: refetchProcessStages } = useQuery({
    queryKey: ['business', 'manage', 'process-stages', businessId],
    queryFn: () => nativeBusinessService.getProcessStages(businessId || 0),
    enabled: activeSection === 'manage' && manageMode === 'process' && !!businessId,
  });

  const { data: taxRates = [], isLoading: isLoadingTaxRates, refetch: refetchTaxRates } = useQuery({
    queryKey: ['business', 'manage', 'tax-rates', businessId],
    queryFn: () => nativeBusinessService.getTaxRates(businessId || 0),
    enabled: activeSection === 'manage' && manageMode === 'tax' && !!businessId,
  });

  const { data: stations = [], isLoading: isLoadingStations, refetch: refetchStations } = useQuery({
    queryKey: ['business', 'manage', 'stations', businessId],
    queryFn: () => nativeBusinessService.getStations(businessId || 0),
    enabled: activeSection === 'manage' && manageMode === 'stations' && !!businessId,
  });

  const { data: tags = [], isLoading: isLoadingTags, refetch: refetchTags } = useQuery({
    queryKey: ['business', 'manage', 'tags', businessId],
    queryFn: () => nativeBusinessService.getTags(businessId || 0),
    enabled: activeSection === 'manage' && manageMode === 'tags' && !!businessId,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    switch (activeSection) {
      case 'live':
        await Promise.all([refetchStats(), refetchOrders()]);
        break;
      case 'analytics':
        await refetchAnalytics();
        break;
      case 'messages':
        await refetchMessages();
        break;
      case 'community':
        await refetchCommunities();
        break;
      case 'subscription':
        await Promise.all([refetchSubscription(), refetchPlans(), refetchInvoices(), refetchRewards()]);
        break;
      case 'manage':
        if (manageMode === 'staff') await refetchStaff();
        else if (manageMode === 'branches') await refetchBranches();
        else if (manageMode === 'services') await refetchServices();
        else if (manageMode === 'process') await refetchProcessStages();
        else if (manageMode === 'tax') await refetchTaxRates();
        else if (manageMode === 'stations') await refetchStations();
        else if (manageMode === 'tags') await refetchTags();
        break;
    }
    setRefreshing(false);
  }, [activeSection, manageMode, refetchStats, refetchOrders, refetchAnalytics, refetchMessages, refetchCommunities, refetchSubscription, refetchPlans, refetchInvoices, refetchRewards, refetchStaff, refetchBranches, refetchServices, refetchProcessStages, refetchTaxRates, refetchStations, refetchTags]);

  const stages = [
    { id: 'all', label: 'All', count: activeOrders.length },
    { id: 'pending', label: 'Pending', count: orderStats?.pending_orders || 0, color: '#F59E0B' },
    { id: 'preparing', label: 'Preparing', count: orderStats?.preparing_orders || 0, color: '#8B5CF6' },
    { id: 'ready', label: 'Ready', count: orderStats?.ready_orders || 0, color: '#10B981' },
  ];

  const filteredOrders = selectedStage === 'all'
    ? activeOrders
    : activeOrders.filter(o => o.status === selectedStage);

  const formatCurrency = (amount: number) => `₹${amount.toFixed(2)}`;
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  // Section header with navigation
  const renderSectionNav = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="px-4 py-3"
      contentContainerStyle={{ gap: 8 }}
    >
      {[
        { id: 'live' as DashboardSection, label: 'Live', icon: 'radio' },
        { id: 'analytics' as DashboardSection, label: 'Analytics', icon: 'analytics' },
        { id: 'manage' as DashboardSection, label: 'Manage', icon: 'settings' },
        { id: 'messages' as DashboardSection, label: 'Messages', icon: 'chatbubbles' },
        { id: 'community' as DashboardSection, label: 'Community', icon: 'people' },
        { id: 'subscription' as DashboardSection, label: 'Subscription', icon: 'ribbon' },
      ].map(section => (
        <TouchableOpacity
          key={section.id}
          onPress={() => setActiveSection(section.id)}
          className={`flex-row items-center px-4 py-2.5 rounded-lg ${
            activeSection === section.id
              ? 'bg-blue-500'
              : isDark ? 'bg-slate-800' : 'bg-slate-100'
          }`}
        >
          <Icon
            name={activeSection === section.id ? section.icon : `${section.icon}-outline`}
            size={18}
            color={activeSection === section.id ? '#fff' : (isDark ? '#94A3B8' : '#64748B')}
          />
          <Text className={`ml-2 font-medium ${
            activeSection === section.id
              ? 'text-white'
              : isDark ? 'text-slate-300' : 'text-slate-600'
          }`}>
            {section.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  // Live Dashboard Section
  const renderLiveSection = () => (
    <View className="flex-1">
      {/* Stats Overview */}
      <View className="px-4 mb-4">
        <View className="flex-row flex-wrap -mx-1.5">
          {[
            { title: "Today's Orders", value: orderStats?.today_orders || 0, icon: 'receipt', color: 'bg-blue-500' },
            { title: 'Revenue', value: formatCurrency(orderStats?.today_revenue || 0), icon: 'cash', color: 'bg-green-500' },
            { title: 'Queue', value: queueStats?.total_waiting || 0, icon: 'people', color: 'bg-orange-500' },
            { title: 'Avg Wait', value: `${queueStats?.avg_wait_time || 0}m`, icon: 'time', color: 'bg-purple-500' },
          ].map((stat, index) => (
            <View key={index} className="w-1/2 px-1.5 mb-3">
              <View className={`p-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                <View className="flex-row items-center justify-between">
                  <View className={`w-8 h-8 rounded-lg ${stat.color} items-center justify-center`}>
                    <Icon name={stat.icon} size={16} color="white" />
                  </View>
                  <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{stat.value}</Text>
                </View>
                <Text className={`text-xs mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{stat.title}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* View Mode Selector */}
      <View className="flex-row px-4 mb-4 justify-between items-center">
        <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Active Orders</Text>
        <View className="flex-row">
          {[
            { id: 'table' as ViewMode, icon: 'list' },
            { id: 'board' as ViewMode, icon: 'grid' },
            { id: 'floor' as ViewMode, icon: 'map' },
          ].map(mode => (
            <TouchableOpacity
              key={mode.id}
              onPress={() => setViewMode(mode.id)}
              className={`p-2 rounded-lg ml-2 ${
                viewMode === mode.id
                  ? 'bg-blue-500'
                  : isDark ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            >
              <Icon
                name={mode.icon}
                size={18}
                color={viewMode === mode.id ? '#fff' : (isDark ? '#94A3B8' : '#64748B')}
              />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Stage Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="px-4 mb-4"
        contentContainerStyle={{ gap: 8 }}
      >
        {stages.map(stage => (
          <TouchableOpacity
            key={stage.id}
            onPress={() => setSelectedStage(stage.id)}
            className={`px-4 py-2 rounded-full flex-row items-center ${
              selectedStage === stage.id
                ? 'bg-blue-500'
                : isDark ? 'bg-slate-800' : 'bg-slate-100'
            }`}
          >
            {stage.color && (
              <View className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: stage.color }} />
            )}
            <Text className={`font-medium ${
              selectedStage === stage.id
                ? 'text-white'
                : isDark ? 'text-slate-300' : 'text-slate-600'
            }`}>
              {stage.label}
            </Text>
            <View className={`ml-2 px-1.5 py-0.5 rounded-full ${
              selectedStage === stage.id
                ? 'bg-white/20'
                : isDark ? 'bg-slate-700' : 'bg-slate-200'
            }`}>
              <Text className={`text-xs font-semibold ${
                selectedStage === stage.id
                  ? 'text-white'
                  : isDark ? 'text-slate-300' : 'text-slate-600'
              }`}>
                {stage.count}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Orders List/Board/Floor View */}
      {isLoadingOrders ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : filteredOrders.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="receipt-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No active orders
          </Text>
        </View>
      ) : viewMode === 'board' ? (
        // Board View - Cards
        <ScrollView className="flex-1 px-4">
          {filteredOrders.map(order => (
            <TouchableOpacity
              key={order.id}
              className={`mb-3 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
            >
              <View className="flex-row items-start justify-between mb-2">
                <View>
                  <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Order #{order.id}
                  </Text>
                  {order.customer_name && (
                    <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {order.customer_name}
                    </Text>
                  )}
                </View>
                <View className={`px-2 py-1 rounded-full ${
                  order.status === 'pending' ? 'bg-amber-100' :
                  order.status === 'preparing' ? 'bg-purple-100' :
                  order.status === 'ready' ? 'bg-emerald-100' : 'bg-slate-100'
                }`}>
                  <Text className={`text-xs font-medium capitalize ${
                    order.status === 'pending' ? 'text-amber-700' :
                    order.status === 'preparing' ? 'text-purple-700' :
                    order.status === 'ready' ? 'text-emerald-700' : 'text-slate-700'
                  }`}>
                    {order.status}
                  </Text>
                </View>
              </View>
              {order.items && order.items.length > 0 && (
                <View className="mb-2">
                  {order.items.slice(0, 3).map((item, idx) => (
                    <Text key={idx} className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {item.quantity}x {item.name}
                    </Text>
                  ))}
                  {order.items.length > 3 && (
                    <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      +{order.items.length - 3} more items
                    </Text>
                  )}
                </View>
              )}
              <View className="flex-row items-center justify-between mt-2">
                <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  {formatTime(order.created_at)}
                </Text>
                {order.total && (
                  <Text className="text-blue-500 font-semibold">
                    {formatCurrency(order.total)}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
          <View className="h-8" />
        </ScrollView>
      ) : viewMode === 'table' ? (
        // Table View - Compact List
        <ScrollView className="flex-1 px-4">
          <View className={`rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            {filteredOrders.map((order, idx) => (
              <TouchableOpacity
                key={order.id}
                className={`flex-row items-center px-4 py-3 ${
                  idx < filteredOrders.length - 1 ? (isDark ? 'border-b border-slate-700' : 'border-b border-slate-200') : ''
                }`}
              >
                <Text className={`w-16 font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  #{order.id}
                </Text>
                <Text className={`flex-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`} numberOfLines={1}>
                  {order.customer_name || 'Guest'}
                </Text>
                <View className={`px-2 py-0.5 rounded mr-3 ${
                  order.status === 'pending' ? 'bg-amber-100' :
                  order.status === 'preparing' ? 'bg-purple-100' :
                  order.status === 'ready' ? 'bg-emerald-100' : 'bg-slate-100'
                }`}>
                  <Text className={`text-xs capitalize ${
                    order.status === 'pending' ? 'text-amber-700' :
                    order.status === 'preparing' ? 'text-purple-700' :
                    order.status === 'ready' ? 'text-emerald-700' : 'text-slate-700'
                  }`}>
                    {order.status}
                  </Text>
                </View>
                <Text className={`w-16 text-right ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {formatTime(order.created_at)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View className="h-8" />
        </ScrollView>
      ) : (
        // Floor View - Visual Layout
        <View className="flex-1 px-4">
          <View className={`flex-1 rounded-xl p-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <Text className={`text-center mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Floor Layout View
            </Text>
            <View className="flex-row flex-wrap justify-center">
              {filteredOrders.slice(0, 12).map(order => (
                <TouchableOpacity
                  key={order.id}
                  className={`w-16 h-16 m-2 rounded-lg items-center justify-center ${
                    order.status === 'pending' ? 'bg-amber-500' :
                    order.status === 'preparing' ? 'bg-purple-500' :
                    order.status === 'ready' ? 'bg-emerald-500' : 'bg-slate-500'
                  }`}
                >
                  <Text className="text-white font-bold">#{order.id}</Text>
                  <Text className="text-white text-xs opacity-80">{order.status}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View className="h-8" />
        </View>
      )}
    </View>
  );

  // Analytics Section
  const renderAnalyticsSection = () => (
    <View className="flex-1">
      {/* Analytics Mode Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="px-4 mb-4"
        contentContainerStyle={{ gap: 8 }}
      >
        {[
          { id: 'overview' as AnalyticsMode, label: 'Overview', icon: 'grid' },
          { id: 'revenue' as AnalyticsMode, label: 'Revenue', icon: 'wallet' },
          { id: 'customers' as AnalyticsMode, label: 'Customers', icon: 'people' },
          { id: 'operations' as AnalyticsMode, label: 'Operations', icon: 'settings' },
        ].map(mode => (
          <TouchableOpacity
            key={mode.id}
            onPress={() => setAnalyticsMode(mode.id)}
            className={`px-4 py-2 rounded-full ${
              analyticsMode === mode.id
                ? 'bg-blue-500'
                : isDark ? 'bg-slate-800' : 'bg-slate-100'
            }`}
          >
            <Text className={`font-medium ${
              analyticsMode === mode.id
                ? 'text-white'
                : isDark ? 'text-slate-300' : 'text-slate-600'
            }`}>
              {mode.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {isLoadingAnalytics ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : (
        <ScrollView className="flex-1 px-4">
          {analyticsMode === 'overview' && (
            <>
              <Text className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Quick Overview
              </Text>
              <View className="flex-row flex-wrap -mx-1.5">
                {[
                  { title: 'Today', value: formatCurrency(analytics?.revenue.today || 0), subtitle: 'Revenue', trend: analytics?.revenue.trend || 0 },
                  { title: 'This Week', value: formatCurrency(analytics?.revenue.week || 0), subtitle: 'Revenue' },
                  { title: 'Orders', value: analytics?.orders.today || 0, subtitle: 'Today' },
                  { title: 'Avg Order', value: formatCurrency(analytics?.orders.avg_value || 0), subtitle: 'Value' },
                ].map((stat, idx) => (
                  <View key={idx} className="w-1/2 px-1.5 mb-3">
                    <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                      <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{stat.title}</Text>
                      <Text className={`text-xl font-bold mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>{stat.value}</Text>
                      <View className="flex-row items-center mt-1">
                        <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{stat.subtitle}</Text>
                        {stat.trend !== undefined && (
                          <View className="flex-row items-center ml-2">
                            <Icon
                              name={stat.trend >= 0 ? 'trending-up' : 'trending-down'}
                              size={12}
                              color={stat.trend >= 0 ? '#10B981' : '#EF4444'}
                            />
                            <Text className={`text-xs ml-0.5 ${stat.trend >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                              {Math.abs(stat.trend)}%
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}

          {analyticsMode === 'revenue' && (
            <>
              <Text className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Revenue Analytics
              </Text>
              <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                <View className="flex-row justify-between mb-4">
                  {[
                    { label: 'Today', value: analytics?.revenue.today || 0 },
                    { label: 'Week', value: analytics?.revenue.week || 0 },
                    { label: 'Month', value: analytics?.revenue.month || 0 },
                  ].map((item, idx) => (
                    <View key={idx} className="items-center">
                      <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.label}</Text>
                      <Text className={`text-lg font-bold mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {formatCurrency(item.value)}
                      </Text>
                    </View>
                  ))}
                </View>
                <View className="h-32 items-center justify-center">
                  <Icon name="bar-chart" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
                  <Text className={`text-sm mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Revenue Chart
                  </Text>
                </View>
              </View>
            </>
          )}

          {analyticsMode === 'customers' && (
            <>
              <Text className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Customer Analytics
              </Text>
              <View className="flex-row flex-wrap -mx-1.5">
                {[
                  { label: 'Total Customers', value: analytics?.customers.total || 0, icon: 'people' },
                  { label: 'New Today', value: analytics?.customers.new_today || 0, icon: 'person-add' },
                  { label: 'Returning', value: analytics?.customers.returning || 0, icon: 'refresh' },
                  { label: 'Retention', value: `${analytics?.customers.retention_rate || 0}%`, icon: 'heart' },
                ].map((stat, idx) => (
                  <View key={idx} className="w-1/2 px-1.5 mb-3">
                    <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                      <Icon name={stat.icon} size={24} color={isDark ? '#64748B' : '#94A3B8'} />
                      <Text className={`text-xl font-bold mt-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>{stat.value}</Text>
                      <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{stat.label}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}

          {analyticsMode === 'operations' && (
            <>
              <Text className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Operational Metrics
              </Text>
              <View className={`p-4 rounded-xl mb-4 ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                {[
                  { label: 'Avg Prep Time', value: `${analytics?.operations.avg_prep_time || 0} min`, icon: 'time' },
                  { label: 'Avg Wait Time', value: `${analytics?.operations.avg_wait_time || 0} min`, icon: 'hourglass' },
                  { label: 'Completion Rate', value: `${analytics?.operations.completion_rate || 0}%`, icon: 'checkmark-circle' },
                ].map((stat, idx) => (
                  <View key={idx} className={`flex-row items-center py-3 ${
                    idx > 0 ? (isDark ? 'border-t border-slate-700' : 'border-t border-slate-200') : ''
                  }`}>
                    <Icon name={stat.icon} size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                    <Text className={`flex-1 ml-3 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{stat.label}</Text>
                    <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{stat.value}</Text>
                  </View>
                ))}
              </View>
              {analytics?.operations.peak_hours && analytics.operations.peak_hours.length > 0 && (
                <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                  <Text className={`font-medium mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Peak Hours</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {analytics.operations.peak_hours.map((hour, idx) => (
                      <View key={idx} className="bg-blue-500 px-3 py-1 rounded-full">
                        <Text className="text-white text-sm">{hour}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </>
          )}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  // Manage Section with sub-views
  const manageMenuItems = [
    { id: 'staff' as ManageMode, icon: 'people', label: 'Staff', description: 'Manage staff & roles' },
    { id: 'branches' as ManageMode, icon: 'storefront', label: 'Branches', description: 'Manage branches' },
    { id: 'services' as ManageMode, icon: 'briefcase', label: 'Services', description: 'Service management' },
    { id: 'process' as ManageMode, icon: 'layers', label: 'Process Stages', description: 'Workflow stages' },
    { id: 'tax' as ManageMode, icon: 'calculator', label: 'Tax Settings', description: 'Configure taxes' },
    { id: 'stations' as ManageMode, icon: 'desktop', label: 'Stations', description: 'Manage stations' },
    { id: 'tags' as ManageMode, icon: 'pricetag', label: 'Tags', description: 'Manage tags' },
  ];

  const renderManageMenu = () => (
    <ScrollView className="flex-1 px-4">
      <Text className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
        Business Management
      </Text>
      <View className={`rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
        {manageMenuItems.map((item, idx, arr) => (
          <TouchableOpacity
            key={item.id}
            onPress={() => setManageMode(item.id)}
            className={`flex-row items-center px-4 py-4 ${
              idx < arr.length - 1 ? (isDark ? 'border-b border-slate-700' : 'border-b border-slate-200') : ''
            }`}
          >
            <View className={`w-10 h-10 rounded-lg items-center justify-center ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
              <Icon name={item.icon} size={20} color={isDark ? '#94A3B8' : '#64748B'} />
            </View>
            <View className="flex-1 ml-3">
              <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.label}</Text>
              <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.description}</Text>
            </View>
            <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
          </TouchableOpacity>
        ))}
      </View>
      <View className="h-8" />
    </ScrollView>
  );

  const renderManageHeader = (title: string) => (
    <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
      <TouchableOpacity onPress={() => setManageMode(null)} className="p-2 -ml-2 mr-2">
        <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#1E293B'} />
      </TouchableOpacity>
      <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</Text>
    </View>
  );

  const renderStaffSection = () => (
    <View className="flex-1">
      {renderManageHeader('Staff Management')}
      {isLoadingStaff ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : staff.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="people-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No staff members yet
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          {staff.map((member) => (
            <View key={member.id} className={`flex-row items-center p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className={`w-12 h-12 rounded-full items-center justify-center ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                <Icon name="person" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </View>
              <View className="flex-1 ml-3">
                <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{member.name}</Text>
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{member.email}</Text>
                <View className="flex-row items-center mt-1">
                  <View className={`px-2 py-0.5 rounded ${isDark ? 'bg-blue-900' : 'bg-blue-100'}`}>
                    <Text className={`text-xs ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>{member.role}</Text>
                  </View>
                  {!member.is_active && (
                    <View className="ml-2 px-2 py-0.5 rounded bg-red-100">
                      <Text className="text-xs text-red-700">Inactive</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  const renderBranchesSection = () => (
    <View className="flex-1">
      {renderManageHeader('Branches')}
      {isLoadingBranches ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : branches.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="storefront-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No branches yet
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          {branches.map((branch) => (
            <View key={branch.id} className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <View className="flex-row items-center">
                    <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{branch.branch_name}</Text>
                    {branch.is_main_branch && (
                      <View className="ml-2 px-2 py-0.5 rounded bg-green-100">
                        <Text className="text-xs text-green-700">Main</Text>
                      </View>
                    )}
                  </View>
                  {branch.address && (
                    <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{branch.address}</Text>
                  )}
                </View>
                <View className={`w-3 h-3 rounded-full ${branch.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
              </View>
            </View>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  const renderServicesSection = () => (
    <View className="flex-1">
      {renderManageHeader('Services')}
      {isLoadingServices ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : services.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="briefcase-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No services yet
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          {services.map((service) => (
            <View key={service.id} className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{service.name}</Text>
                  {service.description && (
                    <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} numberOfLines={2}>{service.description}</Text>
                  )}
                  <View className="flex-row items-center mt-2">
                    <Text className="text-blue-500 font-semibold">₹{service.price}</Text>
                    <Text className={`ml-3 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{service.duration_minutes} min</Text>
                  </View>
                </View>
                <View className={`w-3 h-3 rounded-full ${service.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
              </View>
            </View>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  const renderProcessStagesSection = () => (
    <View className="flex-1">
      {renderManageHeader('Process Stages')}
      {isLoadingProcessStages ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : processStages.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="layers-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No process stages configured
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          {processStages.sort((a, b) => a.display_order - b.display_order).map((stage, idx) => (
            <View key={stage.id} className={`flex-row items-center p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className="w-8 h-8 rounded-full items-center justify-center" style={{ backgroundColor: stage.color || '#3B82F6' }}>
                <Text className="text-white font-semibold">{idx + 1}</Text>
              </View>
              <View className="flex-1 ml-3">
                <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{stage.name}</Text>
                {stage.is_terminal && (
                  <Text className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Terminal stage</Text>
                )}
              </View>
              <Icon name="reorder-three" size={24} color={isDark ? '#64748B' : '#94A3B8'} />
            </View>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  const renderTaxSection = () => (
    <View className="flex-1">
      {renderManageHeader('Tax Settings')}
      {isLoadingTaxRates ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : taxRates.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="calculator-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No tax rates configured
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          {taxRates.map((tax) => (
            <View key={tax.id} className={`flex-row items-center justify-between p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className="flex-1">
                <View className="flex-row items-center">
                  <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{tax.name}</Text>
                  {tax.is_default && (
                    <View className="ml-2 px-2 py-0.5 rounded bg-blue-100">
                      <Text className="text-xs text-blue-700">Default</Text>
                    </View>
                  )}
                </View>
                <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Applies to: {tax.applies_to}
                </Text>
              </View>
              <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{tax.rate}%</Text>
            </View>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  const renderStationsSection = () => (
    <View className="flex-1">
      {renderManageHeader('Stations')}
      {isLoadingStations ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : stations.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="desktop-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No stations configured
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          {stations.map((station) => (
            <View key={station.id} className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{station.name}</Text>
                  <View className="flex-row items-center mt-1">
                    <View className={`px-2 py-0.5 rounded ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                      <Text className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{station.station_type}</Text>
                    </View>
                    {station.assigned_staff && (
                      <Text className={`ml-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Assigned: {station.assigned_staff}
                      </Text>
                    )}
                  </View>
                </View>
                <View className={`w-3 h-3 rounded-full ${station.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
              </View>
            </View>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  const renderTagsSection = () => (
    <View className="flex-1">
      {renderManageHeader('Tags')}
      {isLoadingTags ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : tags.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="pricetag-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No tags created yet
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4">
          <View className="flex-row flex-wrap gap-3">
            {tags.map((tag) => (
              <View key={tag.id} className="flex-row items-center px-4 py-2 rounded-full" style={{ backgroundColor: tag.color + '20' }}>
                <View className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: tag.color }} />
                <Text style={{ color: tag.color }} className="font-medium">{tag.name}</Text>
                <Text className={`ml-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>({tag.usage_count})</Text>
              </View>
            ))}
          </View>
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  const renderManageSection = () => {
    if (!manageMode) return renderManageMenu();
    switch (manageMode) {
      case 'staff': return renderStaffSection();
      case 'branches': return renderBranchesSection();
      case 'services': return renderServicesSection();
      case 'process': return renderProcessStagesSection();
      case 'tax': return renderTaxSection();
      case 'stations': return renderStationsSection();
      case 'tags': return renderTagsSection();
      default: return renderManageMenu();
    }
  };

  // Messages Section
  const renderMessagesSection = () => (
    <View className="flex-1">
      {isLoadingMessages ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : conversations.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="chatbubbles-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No messages yet
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4">
          {conversations.map(conv => (
            <TouchableOpacity
              key={conv.id}
              className={`flex-row items-center p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
            >
              <View className={`w-12 h-12 rounded-full items-center justify-center ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                <Icon name="person" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </View>
              <View className="flex-1 ml-3">
                <View className="flex-row items-center justify-between">
                  <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {conv.customer_name}
                  </Text>
                  {conv.last_message_at && (
                    <Text className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                      {formatTime(conv.last_message_at)}
                    </Text>
                  )}
                </View>
                <View className="flex-row items-center justify-between mt-1">
                  <Text
                    className={`text-sm flex-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
                    numberOfLines={1}
                  >
                    {conv.last_message || 'No messages yet'}
                  </Text>
                  {conv.unread_count > 0 && (
                    <View className="bg-blue-500 w-5 h-5 rounded-full items-center justify-center ml-2">
                      <Text className="text-white text-xs font-semibold">{conv.unread_count}</Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  // Community Section
  const renderCommunitySection = () => (
    <View className="flex-1">
      {isLoadingCommunities ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : communities.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="people-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
          <Text className={`text-lg mt-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No communities yet
          </Text>
          <Text className={`text-sm mt-2 text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Create a community to connect with customers
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4">
          {communities.map(community => (
            <TouchableOpacity
              key={community.id}
              className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
            >
              <View className="flex-row items-center justify-between mb-2">
                <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {community.name}
                </Text>
                {community.pending_requests > 0 && (
                  <View className="bg-orange-500 px-2 py-0.5 rounded-full">
                    <Text className="text-white text-xs font-semibold">
                      {community.pending_requests} pending
                    </Text>
                  </View>
                )}
              </View>
              <View className="flex-row items-center">
                <Icon name="people" size={16} color={isDark ? '#64748B' : '#94A3B8'} />
                <Text className={`ml-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {community.member_count} members
                </Text>
              </View>
            </TouchableOpacity>
          ))}
          <View className="h-8" />
        </ScrollView>
      )}
    </View>
  );

  // Subscription Section
  const renderSubscriptionSection = () => (
    <View className="flex-1">
      {/* Subscription Mode Tabs */}
      <View className="px-4 mb-4">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[
            { id: 'plans' as SubscriptionMode, label: 'Plans', icon: 'layers' },
            { id: 'invoices' as SubscriptionMode, label: 'Invoices', icon: 'document-text' },
            { id: 'rewards' as SubscriptionMode, label: 'Rewards', icon: 'gift' },
          ].map(tab => (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setSubscriptionMode(tab.id)}
              className={`flex-row items-center px-4 py-2 rounded-lg ${
                subscriptionMode === tab.id
                  ? 'bg-violet-500'
                  : isDark ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            >
              <Icon
                name={subscriptionMode === tab.id ? tab.icon : `${tab.icon}-outline`}
                size={16}
                color={subscriptionMode === tab.id ? '#fff' : (isDark ? '#94A3B8' : '#64748B')}
              />
              <Text className={`ml-2 font-medium ${
                subscriptionMode === tab.id ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-600'
              }`}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Plans Mode */}
      {subscriptionMode === 'plans' && (
        <ScrollView className="flex-1 px-4">
          {/* Current Plan Card */}
          {subscriptionStatus && (
            <View className={`p-4 mb-4 rounded-xl border-2 ${
              subscriptionStatus.status === 'active' ? 'border-green-500' : 'border-orange-500'
            } ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
              <View className="flex-row items-center justify-between mb-3">
                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Current Plan
                </Text>
                <View className={`px-2 py-1 rounded-full ${
                  subscriptionStatus.status === 'active' ? 'bg-green-100' : 'bg-orange-100'
                }`}>
                  <Text className={`text-xs font-semibold ${
                    subscriptionStatus.status === 'active' ? 'text-green-700' : 'text-orange-700'
                  }`}>
                    {subscriptionStatus.status.toUpperCase()}
                  </Text>
                </View>
              </View>
              <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {subscriptionStatus.plan_name}
              </Text>
              <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {subscriptionStatus.billing_cycle === 'yearly' ? 'Yearly' : 'Monthly'} billing
              </Text>
              <Text className={`text-xs mt-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                Renews on {new Date(subscriptionStatus.current_period_end).toLocaleDateString()}
              </Text>
            </View>
          )}

          {/* Billing Cycle Toggle */}
          <View className={`flex-row mb-4 p-1 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
            <TouchableOpacity
              onPress={() => setBillingCycle('monthly')}
              className={`flex-1 py-3 rounded-lg ${billingCycle === 'monthly' ? 'bg-violet-500' : ''}`}
            >
              <Text className={`text-center font-semibold ${
                billingCycle === 'monthly' ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-600'
              }`}>
                Monthly
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setBillingCycle('yearly')}
              className={`flex-1 py-3 rounded-lg ${billingCycle === 'yearly' ? 'bg-violet-500' : ''}`}
            >
              <Text className={`text-center font-semibold ${
                billingCycle === 'yearly' ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-600'
              }`}>
                Yearly (Save 20%)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Available Plans */}
          {isLoadingPlans ? (
            <View className="py-8 items-center">
              <ActivityIndicator size="large" color="#8B5CF6" />
            </View>
          ) : plans.length === 0 ? (
            <View className="py-8 items-center">
              <Icon name="layers-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No plans available
              </Text>
            </View>
          ) : (
            plans.map(plan => (
              <View
                key={plan.id}
                className={`p-4 mb-3 rounded-xl ${
                  plan.is_featured ? 'border-2 border-violet-500' : ''
                } ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
              >
                {plan.is_featured && (
                  <View className="absolute -top-2 right-4 bg-violet-500 px-3 py-1 rounded-full">
                    <Text className="text-white text-xs font-bold">POPULAR</Text>
                  </View>
                )}
                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {plan.name}
                </Text>
                <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {plan.description}
                </Text>
                <View className="flex-row items-end mt-3">
                  <Text className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    ₹{billingCycle === 'yearly' ? plan.price_yearly : plan.price_monthly}
                  </Text>
                  <Text className={`ml-1 mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    /{billingCycle === 'yearly' ? 'year' : 'month'}
                  </Text>
                </View>
                {plan.features && plan.features.length > 0 && (
                  <View className="mt-3">
                    {plan.features.slice(0, 4).map((feature, idx) => (
                      <View key={idx} className="flex-row items-center mt-2">
                        <Icon name="checkmark-circle" size={16} color="#10B981" />
                        <Text className={`ml-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                          {feature}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
                <TouchableOpacity
                  className={`mt-4 py-3 rounded-lg ${
                    subscriptionStatus?.plan_code === plan.code
                      ? isDark ? 'bg-slate-700' : 'bg-slate-200'
                      : 'bg-violet-500'
                  }`}
                  disabled={subscriptionStatus?.plan_code === plan.code}
                >
                  <Text className={`text-center font-semibold ${
                    subscriptionStatus?.plan_code === plan.code
                      ? isDark ? 'text-slate-400' : 'text-slate-500'
                      : 'text-white'
                  }`}>
                    {subscriptionStatus?.plan_code === plan.code ? 'Current Plan' : 'Select Plan'}
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          )}
          <View className="h-8" />
        </ScrollView>
      )}

      {/* Invoices Mode */}
      {subscriptionMode === 'invoices' && (
        <View className="flex-1 px-4">
          {!invoicesData?.data || invoicesData.data.length === 0 ? (
            <View className="flex-1 items-center justify-center">
              <Icon name="document-text-outline" size={64} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text className={`text-lg mt-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No invoices yet
              </Text>
            </View>
          ) : (
            <ScrollView className="flex-1">
              {invoicesData.data.map(invoice => (
                <TouchableOpacity
                  key={invoice.id}
                  className={`p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
                >
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {invoice.invoice_number}
                    </Text>
                    <View className={`px-2 py-1 rounded-full ${
                      invoice.status === 'paid' ? 'bg-green-100' :
                      invoice.status === 'pending' ? 'bg-orange-100' : 'bg-red-100'
                    }`}>
                      <Text className={`text-xs font-semibold ${
                        invoice.status === 'paid' ? 'text-green-700' :
                        invoice.status === 'pending' ? 'text-orange-700' : 'text-red-700'
                      }`}>
                        {invoice.status.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    ₹{invoice.amount.toFixed(2)}
                  </Text>
                  <Text className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Issued on {new Date(invoice.issued_at).toLocaleDateString()}
                  </Text>
                </TouchableOpacity>
              ))}
              <View className="h-8" />
            </ScrollView>
          )}
        </View>
      )}

      {/* Rewards Mode */}
      {subscriptionMode === 'rewards' && (
        <View className="flex-1 px-4">
          {/* Reward Points Card */}
          <View className={`p-5 mb-4 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 ${isDark ? 'bg-violet-600' : 'bg-violet-500'}`}>
            <View className="flex-row items-center mb-2">
              <Icon name="gift" size={24} color="#fff" />
              <Text className="text-white text-lg font-semibold ml-2">Reward Points</Text>
            </View>
            <Text className="text-white text-4xl font-bold">
              {rewardPoints?.available_points ?? 0}
            </Text>
            <Text className="text-white/80 text-sm mt-1">Available Points</Text>
            <View className="flex-row mt-4 pt-4 border-t border-white/20">
              <View className="flex-1">
                <Text className="text-white/70 text-xs">Lifetime Earned</Text>
                <Text className="text-white font-semibold">{rewardPoints?.lifetime_earned ?? 0}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-white/70 text-xs">Lifetime Redeemed</Text>
                <Text className="text-white font-semibold">{rewardPoints?.lifetime_redeemed ?? 0}</Text>
              </View>
            </View>
          </View>

          {/* Referral Program */}
          <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <View className="flex-row items-center mb-3">
              <Icon name="share-social" size={20} color="#8B5CF6" />
              <Text className={`ml-2 font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Referral Program
              </Text>
            </View>
            <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Refer other businesses and earn reward points when they subscribe!
            </Text>
            <View className={`mt-4 p-3 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
              <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Your Referral Code</Text>
              <View className="flex-row items-center justify-between mt-1">
                <Text className={`text-lg font-mono font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  REF-XXXXX
                </Text>
                <TouchableOpacity className="bg-violet-500 px-3 py-1.5 rounded-lg">
                  <Text className="text-white text-sm font-medium">Copy</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View className="flex-row mt-4">
              <View className={`flex-1 p-3 mr-2 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>500</Text>
                <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Points per referral</Text>
              </View>
              <View className={`flex-1 p-3 ml-2 rounded-lg ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>0</Text>
                <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total referrals</Text>
              </View>
            </View>
          </View>
          <View className="h-8" />
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView testID="dashboard-screen" className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      <View className="px-4 pt-4 pb-2">
        <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Dashboard</Text>
      </View>

      {renderSectionNav()}

      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {activeSection === 'live' && renderLiveSection()}
        {activeSection === 'analytics' && renderAnalyticsSection()}
        {activeSection === 'manage' && renderManageSection()}
        {activeSection === 'messages' && renderMessagesSection()}
        {activeSection === 'community' && renderCommunitySection()}
        {activeSection === 'subscription' && renderSubscriptionSection()}
      </ScrollView>
    </SafeAreaView>
  );
}

