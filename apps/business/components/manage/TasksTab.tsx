'use client';

import { useState, useMemo, memo } from 'react';
import { useAuth } from '@mot/auth';
import {
  useTasks,
  useCreateTask,
  useStartTask,
  useCompleteTask,
  useCancelTask,
  useTaskComments,
  useAddTaskComment,
} from '../../hooks/useTasks';
import { TaskPriority, type Task, type TaskStatus, type CreateTaskRequest } from '@mot/types';
import {
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  XCircle,
  Loader2,
  Filter,
  MessageSquare,
  User,
  Calendar,
  Play,
  Check,
  X,
  Send,
} from 'lucide-react';
import { cn } from '@mot/ui';

interface TasksTabProps {
  branchId?: number;
}

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bgColor: string }> = {
  low: { label: 'Low', color: 'text-gray-500', bgColor: 'bg-gray-100 dark:bg-gray-800' },
  medium: { label: 'Medium', color: 'text-blue-500', bgColor: 'bg-blue-100 dark:bg-blue-900/30' },
  high: { label: 'High', color: 'text-orange-500', bgColor: 'bg-orange-100 dark:bg-orange-900/30' },
  urgent: { label: 'Urgent', color: 'text-red-500', bgColor: 'bg-red-100 dark:bg-red-900/30' },
};

const STATUS_CONFIG: Record<TaskStatus, { label: string; icon: typeof Circle; color: string }> = {
  pending: { label: 'Pending', icon: Circle, color: 'text-gray-400' },
  in_progress: { label: 'In Progress', icon: Clock, color: 'text-blue-500' },
  completed: { label: 'Completed', icon: CheckCircle2, color: 'text-green-500' },
  cancelled: { label: 'Cancelled', icon: XCircle, color: 'text-red-400' },
};

export function TasksTab({ branchId }: TasksTabProps) {
  const { businessId, activeBranchId } = useAuth();
  const effectiveBranchId = branchId || activeBranchId || 0;

  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'all'>('all');
  const [filterPriority, setFilterPriority] = useState<TaskPriority | 'all'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Queries
  const { data: tasksData, isLoading } = useTasks(
    businessId || 0,
    effectiveBranchId,
    undefined,
    { enabled: !!businessId }
  );

  // Handle both array and paginated response formats
  const tasks: Task[] = Array.isArray(tasksData)
    ? tasksData
    : (tasksData as { data?: Task[] } | undefined)?.data || [];

  const createTaskMutation = useCreateTask();
  const startTaskMutation = useStartTask();
  const completeTaskMutation = useCompleteTask();

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (filterStatus !== 'all' && task.status !== filterStatus) return false;
      if (filterPriority !== 'all' && task.priority !== filterPriority) return false;
      return true;
    });
  }, [tasks, filterStatus, filterPriority]);

  // Group by status
  const tasksByStatus = useMemo(() => {
    const groups: Record<TaskStatus, Task[]> = {
      pending: [],
      in_progress: [],
      completed: [],
      cancelled: [],
    };
    filteredTasks.forEach((task) => {
      groups[task.status].push(task);
    });
    return groups;
  }, [filteredTasks]);

  const handleCreateTask = async (data: CreateTaskRequest) => {
    if (!businessId) return;
    await createTaskMutation.mutateAsync({ businessId, branchId: effectiveBranchId, data });
    setShowCreateModal(false);
  };

  const handleStartTask = async (task: Task) => {
    if (!businessId) return;
    await startTaskMutation.mutateAsync({ businessId, taskId: task.id });
  };

  const handleCompleteTask = async (task: Task) => {
    if (!businessId) return;
    await completeTaskMutation.mutateAsync({ businessId, taskId: task.id });
  };

  if (!businessId) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="w-12 h-12 text-amber-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Business Required</h3>
        <p className="text-sm text-gray-500">Please select a business to manage tasks.</p>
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
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Tasks</h2>
          <p className="text-sm text-gray-500">Manage and track tasks</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          New Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as TaskStatus | 'all')}
            className="px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
          >
            <option value="all">All Status</option>
            {Object.entries(STATUS_CONFIG).map(([key, config]) => (
              <option key={key} value={key}>{config.label}</option>
            ))}
          </select>
        </div>
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value as TaskPriority | 'all')}
          className="px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
        >
          <option value="all">All Priority</option>
          {Object.entries(PRIORITY_CONFIG).map(([key, config]) => (
            <option key={key} value={key}>{config.label}</option>
          ))}
        </select>
      </div>

      {/* Task Columns */}
      {filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
          <CheckCircle2 className="w-12 h-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Tasks</h3>
          <p className="text-sm text-gray-500">
            {tasks.length === 0 ? 'Create your first task to get started.' : 'No tasks match your filters.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(['pending', 'in_progress', 'completed', 'cancelled'] as TaskStatus[]).map((status) => {
            const config = STATUS_CONFIG[status];
            const StatusIcon = config.icon;
            const statusTasks = tasksByStatus[status];
            if (filterStatus !== 'all' && filterStatus !== status) return null;
            return (
              <div key={status} className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-4">
                  <StatusIcon className={cn('w-5 h-5', config.color)} />
                  <h3 className="font-medium text-gray-900 dark:text-white">{config.label}</h3>
                  <span className="ml-auto text-sm text-gray-500">{statusTasks.length}</span>
                </div>
                <div className="space-y-3">
                  {statusTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onStart={() => handleStartTask(task)}
                      onComplete={() => handleCompleteTask(task)}
                      onClick={() => setSelectedTask(task)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Task Modal */}
      {showCreateModal && (
        <CreateTaskModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateTask}
          isLoading={createTaskMutation.isPending}
        />
      )}

      {/* Task Detail Modal */}
      {selectedTask && businessId && (
        <TaskDetailModal
          task={selectedTask}
          businessId={businessId}
          onClose={() => setSelectedTask(null)}
        />
      )}
    </div>
  );
}


// ============================================
// Task Card
// ============================================

interface TaskCardProps {
  task: Task;
  onStart: () => void;
  onComplete: () => void;
  onClick: () => void;
}

const TaskCard = memo(function TaskCard({ task, onStart, onComplete, onClick }: TaskCardProps) {
  const priorityConfig = PRIORITY_CONFIG[task.priority];

  return (
    <div
      onClick={onClick}
      className="bg-white dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-700 cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h4 className="font-medium text-gray-900 dark:text-white text-sm line-clamp-2">{task.title}</h4>
        <span className={cn('px-2 py-0.5 rounded text-xs font-medium shrink-0', priorityConfig.bgColor, priorityConfig.color)}>
          {priorityConfig.label}
        </span>
      </div>

      {task.description && (
        <p className="text-xs text-gray-500 line-clamp-2 mb-2">{task.description}</p>
      )}

      <div className="flex items-center justify-between text-xs text-gray-400">
        <div className="flex items-center gap-2">
          {task.assignedToName && (
            <div className="flex items-center gap-1">
              <User className="w-3 h-3" />
              <span className="truncate max-w-[80px]">{task.assignedToName}</span>
            </div>
          )}
          {task.dueAt && (
            <div className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              <span>{new Date(task.dueAt).toLocaleDateString()}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {task.status === 'pending' && (
            <button
              onClick={onStart}
              className="p-1 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
              title="Start"
            >
              <Play className="w-4 h-4" />
            </button>
          )}
          {(task.status === 'pending' || task.status === 'in_progress') && (
            <button
              onClick={onComplete}
              className="p-1 text-green-500 hover:bg-green-50 dark:hover:bg-green-900/30 rounded"
              title="Complete"
            >
              <Check className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

// ============================================
// Create Task Modal
// ============================================

interface CreateTaskModalProps {
  onClose: () => void;
  onSubmit: (_data: CreateTaskRequest) => void;
  isLoading: boolean;
}

const CreateTaskModal = memo(function CreateTaskModal({ onClose, onSubmit, isLoading }: CreateTaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [dueAt, setDueAt] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title,
      description: description || undefined,
      priority,
      dueAt: dueAt || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-md mx-4">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Create Task</h3>
            <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Task title"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Task description..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                >
                  {Object.entries(PRIORITY_CONFIG).map(([key, config]) => (
                    <option key={key} value={key}>{config.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Due Date</label>
                <input
                  type="date"
                  value={dueAt}
                  onChange={(e) => setDueAt(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} disabled={isLoading} className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
                Cancel
              </button>
              <button type="submit" disabled={isLoading || !title.trim()} className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
                {isLoading ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
});


// ============================================
// Task Detail Modal
// ============================================

interface TaskDetailModalProps {
  task: Task;
  businessId: number;
  onClose: () => void;
}

const TaskDetailModal = memo(function TaskDetailModal({ task, businessId, onClose }: TaskDetailModalProps) {
  const [newComment, setNewComment] = useState('');

  const { data: comments = [], isLoading: commentsLoading } = useTaskComments(businessId, task.id, { enabled: true });
  const addCommentMutation = useAddTaskComment();
  const startTaskMutation = useStartTask();
  const completeTaskMutation = useCompleteTask();
  const cancelTaskMutation = useCancelTask();

  const priorityConfig = PRIORITY_CONFIG[task.priority];
  const statusConfig = STATUS_CONFIG[task.status];
  const StatusIcon = statusConfig.icon;

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    await addCommentMutation.mutateAsync({ businessId, taskId: task.id, data: { content: newComment } });
    setNewComment('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <StatusIcon className={cn('w-5 h-5', statusConfig.color)} />
                <span className={cn('px-2 py-0.5 rounded text-xs font-medium', priorityConfig.bgColor, priorityConfig.color)}>
                  {priorityConfig.label}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{task.title}</h3>
            </div>
            <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {task.description && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">{task.description}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 text-sm">
            {task.assignedToName && (
              <div>
                <span className="text-gray-500">Assigned to:</span>
                <p className="font-medium text-gray-900 dark:text-white">{task.assignedToName}</p>
              </div>
            )}
            {task.dueAt && (
              <div>
                <span className="text-gray-500">Due:</span>
                <p className="font-medium text-gray-900 dark:text-white">{new Date(task.dueAt).toLocaleDateString()}</p>
              </div>
            )}
            <div>
              <span className="text-gray-500">Created:</span>
              <p className="font-medium text-gray-900 dark:text-white">{new Date(task.createdAt).toLocaleDateString()}</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2">
            {task.status === 'pending' && (
              <button
                onClick={() => startTaskMutation.mutate({ businessId, taskId: task.id })}
                disabled={startTaskMutation.isPending}
                className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                <Play className="w-4 h-4" /> Start
              </button>
            )}
            {(task.status === 'pending' || task.status === 'in_progress') && (
              <>
                <button
                  onClick={() => completeTaskMutation.mutate({ businessId, taskId: task.id })}
                  disabled={completeTaskMutation.isPending}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" /> Complete
                </button>
                <button
                  onClick={() => cancelTaskMutation.mutate({ businessId, taskId: task.id })}
                  disabled={cancelTaskMutation.isPending}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" /> Cancel
                </button>
              </>
            )}
          </div>

          {/* Comments */}
          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4" /> Comments
            </h4>
            {commentsLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
              </div>
            ) : comments.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">No comments yet</p>
            ) : (
              <div className="space-y-3 mb-4">
                {comments.map((comment) => (
                  <div key={comment.id} className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">{comment.userName || 'User'}</span>
                      <span className="text-xs text-gray-400">{new Date(comment.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{comment.content}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
              />
              <button
                onClick={handleAddComment}
                disabled={!newComment.trim() || addCommentMutation.isPending}
                className="p-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});