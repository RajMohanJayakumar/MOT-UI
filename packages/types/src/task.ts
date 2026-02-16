/**
 * Task Types
 * Type definitions for tasks and task comments
 */

// ============================================
// Enums
// ============================================

export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export enum TaskContextType {
  STATION = 'station',
  STATION_SESSION = 'station_session',
  ORDER = 'order',
  QUEUE_ENTRY = 'queue_entry',
  CUSTOMER = 'customer',
  GENERIC = 'generic',
}

// ============================================
// Task
// ============================================

export interface Task {
  id: number;
  businessId: number;
  branchId?: number;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  contextType: TaskContextType;
  contextId?: number;
  assignedTo?: number;
  assignedBy?: number;
  dueAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  // Joined fields
  assignedToName?: string;
  assignedByName?: string;
  contextLabel?: string;
  comments?: TaskComment[];
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  priority?: TaskPriority;
  contextType?: TaskContextType;
  contextId?: number;
  assignedTo?: number;
  dueAt?: string;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assignedTo?: number;
  dueAt?: string;
}

// ============================================
// Task Comment
// ============================================

export interface TaskComment {
  id: number;
  taskId: number;
  userId: number;
  content: string;
  createdAt: string;
  // Joined fields
  userName?: string;
}

export interface CreateTaskCommentRequest {
  content: string;
}

// ============================================
// Task Filters
// ============================================

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  contextType?: TaskContextType;
  assignedTo?: number;
  assignedBy?: number;
  dueBefore?: string;
  dueAfter?: string;
}

// ============================================
// Task Analytics
// ============================================

export interface GetTaskAnalyticsRequest {
  businessId: number;
  branchId?: number;
  staffId?: number;
  startDate: string;
  endDate: string;
}

export interface TaskAnalyticsResponse {
  summary: TaskAnalyticsSummary;
  byStaff: TaskAnalyticsByStaff[];
  byContext: TaskAnalyticsByContext[];
}

export interface TaskAnalyticsSummary {
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  avgCompletionTimeMin: number;
  overdueTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
}

export interface TaskAnalyticsByStaff {
  staffId: number;
  staffName: string;
  tasksAssigned: number;
  tasksCompleted: number;
  avgCompletionTimeMin: number;
  completionRate: number;
}

export interface TaskAnalyticsByContext {
  contextType: TaskContextType;
  taskCount: number;
}

