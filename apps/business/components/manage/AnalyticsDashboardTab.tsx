'use client';

import { useState, useMemo, memo } from 'react';
import { useAuth } from '@mot/auth';
import { useStationAnalytics } from '../../hooks/useStations';
import { useTaskAnalytics } from '../../hooks/useTasks';
import type { StationAnalyticsResponse, TaskAnalyticsResponse } from '@mot/types';
import {
  BarChart3,
  Clock,
  Users,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Calendar,
  TrendingUp,
  Activity,
  Timer,
  Target,
  ListTodo,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@mot/ui';

interface AnalyticsDashboardTabProps {
  branchId?: number;
}

function getDateRange(range: 'today' | 'week' | 'month' | 'quarter') {
  const endDate = new Date();
  const startDate = new Date();
  switch (range) {
    case 'today': startDate.setHours(0, 0, 0, 0); break;
    case 'week': startDate.setDate(startDate.getDate() - 7); break;
    case 'month': startDate.setMonth(startDate.getMonth() - 1); break;
    case 'quarter': startDate.setMonth(startDate.getMonth() - 3); break;
  }
  return { startDate: startDate.toISOString().split('T')[0], endDate: endDate.toISOString().split('T')[0] };
}

const COLOR_CONFIG = {
  blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  green: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
  purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
  amber: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
  pink: 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400',
  teal: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400',
  red: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
};

const StatCard = memo(function StatCard({ icon: Icon, label, value, color }: { icon: LucideIcon; label: string; value: string; color: keyof typeof COLOR_CONFIG }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center mb-3', COLOR_CONFIG[color])}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </div>
  );
});

export function AnalyticsDashboardTab({ branchId }: AnalyticsDashboardTabProps) {
  const { businessId, activeBranchId } = useAuth();
  const effectiveBranchId = branchId || activeBranchId || 0;
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'quarter'>('week');
  const { startDate, endDate } = useMemo(() => getDateRange(dateRange), [dateRange]);

  const { data: stationAnalytics, isLoading: stationLoading } = useStationAnalytics(
    { business_id: businessId || 0, branch_id: effectiveBranchId, start_date: startDate, end_date: endDate },
    { enabled: !!businessId }
  );
  const { data: taskAnalytics, isLoading: taskLoading } = useTaskAnalytics(
    { businessId: businessId || 0, branchId: effectiveBranchId, startDate, endDate },
    { enabled: !!businessId }
  );
  const isLoading = stationLoading || taskLoading;

  if (!businessId) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="w-12 h-12 text-amber-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Business Required</h3>
        <p className="text-sm text-gray-500">Please select a business to view analytics.</p>
      </div>
    );
  }
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Analytics Dashboard</h2>
          <p className="text-sm text-gray-500">Station utilization and task performance</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400" />
          <select value={dateRange} onChange={(e) => setDateRange(e.target.value as typeof dateRange)} className="px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
            <option value="today">Today</option>
            <option value="week">Last 7 days</option>
            <option value="month">Last 30 days</option>
            <option value="quarter">Last 90 days</option>
          </select>
        </div>
      </div>
      <StationAnalyticsSection analytics={stationAnalytics} />
      <TaskAnalyticsSection analytics={taskAnalytics} />
    </div>
  );
}

// ============================================
// Station Analytics Section
// ============================================

const StationAnalyticsSection = memo(function StationAnalyticsSection({ analytics }: { analytics?: StationAnalyticsResponse }) {
  if (!analytics) {
    return (
      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 text-center">
        <Activity className="w-8 h-8 text-gray-400 mx-auto mb-2" />
        <p className="text-sm text-gray-500">No station analytics available</p>
      </div>
    );
  }

  const { summary, by_station } = analytics;

  return (
    <div className="space-y-4">
      <h3 className="text-md font-semibold text-gray-900 dark:text-white flex items-center gap-2">
        <BarChart3 className="w-5 h-5 text-primary-500" />
        Station Analytics
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard icon={Users} label="Total Sessions" value={summary.total_sessions.toString()} color="blue" />
        <StatCard icon={Clock} label="Avg Duration" value={`${Math.round(summary.avg_session_duration_min)} min`} color="purple" />
        <StatCard icon={TrendingUp} label="Occupancy Rate" value={`${Math.round(summary.avg_occupancy_rate * 100)}%`} color="green" />
        <StatCard icon={DollarSign} label="Total Revenue" value={`₹${summary.total_dine_in_revenue.toLocaleString()}`} color="amber" />
        <StatCard icon={Users} label="Avg Group Size" value={summary.avg_group_size.toFixed(1)} color="pink" />
        <StatCard icon={DollarSign} label="Avg Bill" value={`₹${Math.round(summary.avg_bill_per_session)}`} color="teal" />
      </div>
      {by_station && by_station.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">Performance by Station</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-gray-600 dark:text-gray-400">Station</th>
                  <th className="px-4 py-2 text-left font-medium text-gray-600 dark:text-gray-400">Area</th>
                  <th className="px-4 py-2 text-right font-medium text-gray-600 dark:text-gray-400">Sessions</th>
                  <th className="px-4 py-2 text-right font-medium text-gray-600 dark:text-gray-400">Avg Duration</th>
                  <th className="px-4 py-2 text-right font-medium text-gray-600 dark:text-gray-400">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {by_station.slice(0, 10).map((station) => (
                  <tr key={station.station_id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{station.label}</td>
                    <td className="px-4 py-2 text-gray-600 dark:text-gray-400">{station.area_name || '-'}</td>
                    <td className="px-4 py-2 text-right text-gray-900 dark:text-white">{station.session_count}</td>
                    <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-400">{Math.round(station.avg_session_duration_min)} min</td>
                    <td className="px-4 py-2 text-right text-gray-900 dark:text-white">₹{station.total_revenue?.toLocaleString() || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
});

// ============================================
// Task Analytics Section
// ============================================

const TaskAnalyticsSection = memo(function TaskAnalyticsSection({ analytics }: { analytics?: TaskAnalyticsResponse }) {
  if (!analytics) {
    return (
      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 text-center">
        <ListTodo className="w-8 h-8 text-gray-400 mx-auto mb-2" />
        <p className="text-sm text-gray-500">No task analytics available</p>
      </div>
    );
  }

  const { summary, byStaff } = analytics;

  return (
    <div className="space-y-4">
      <h3 className="text-md font-semibold text-gray-900 dark:text-white flex items-center gap-2">
        <ListTodo className="w-5 h-5 text-primary-500" />
        Task Analytics
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard icon={Target} label="Total Tasks" value={summary.totalTasks.toString()} color="blue" />
        <StatCard icon={CheckCircle2} label="Completed" value={summary.completedTasks.toString()} color="green" />
        <StatCard icon={TrendingUp} label="Completion Rate" value={`${Math.round(summary.completionRate * 100)}%`} color="purple" />
        <StatCard icon={Timer} label="Avg Time" value={`${Math.round(summary.avgCompletionTimeMin)} min`} color="amber" />
        <StatCard icon={Clock} label="In Progress" value={summary.inProgressTasks.toString()} color="teal" />
        <StatCard icon={AlertCircle} label="Overdue" value={summary.overdueTasks.toString()} color="red" />
      </div>
      {byStaff && byStaff.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">Performance by Staff</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-gray-600 dark:text-gray-400">Staff</th>
                  <th className="px-4 py-2 text-right font-medium text-gray-600 dark:text-gray-400">Assigned</th>
                  <th className="px-4 py-2 text-right font-medium text-gray-600 dark:text-gray-400">Completed</th>
                  <th className="px-4 py-2 text-right font-medium text-gray-600 dark:text-gray-400">Completion Rate</th>
                  <th className="px-4 py-2 text-right font-medium text-gray-600 dark:text-gray-400">Avg Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {byStaff.slice(0, 10).map((staff) => (
                  <tr key={staff.staffId} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{staff.staffName}</td>
                    <td className="px-4 py-2 text-right text-gray-900 dark:text-white">{staff.tasksAssigned}</td>
                    <td className="px-4 py-2 text-right text-gray-900 dark:text-white">{staff.tasksCompleted}</td>
                    <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-400">{Math.round(staff.completionRate * 100)}%</td>
                    <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-400">{Math.round(staff.avgCompletionTimeMin)} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
});
