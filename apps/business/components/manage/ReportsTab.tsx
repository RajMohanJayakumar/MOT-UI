'use client';

import { useState, memo } from 'react';
import { useAuth } from '@mot/auth';
import { cn, Spinner } from '@mot/ui';
import {
  FileText,
  Download,
  Calendar,
  Clock,
  Plus,
  Trash2,
  Play,
  Pause,
  FileSpreadsheet,
  File,
  AlertCircle,
  CheckCircle,
  XCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  useReportTemplates,
  useReportHistory,
  useReportSchedules,
  useGenerateReport,
  useCreateReportSchedule,
  useUpdateReportSchedule,
  useDeleteReportSchedule,
  useDeleteReportHistory,
} from '../../hooks/useReports';
import {
  type ReportTemplate,
  type ReportSchedule,
  type ReportFormat,
} from '@mot/api-client';

type ReportsSubTab = 'generate' | 'history' | 'schedules';

/**
 * ReportsTab Component
 *
 * Manages report generation for the business:
 * - Generate reports from templates
 * - View report history
 * - Manage scheduled reports
 */
export function ReportsTab() {
  const { businessId } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<ReportsSubTab>('generate');

  if (!businessId) {
    return (
      <div className="text-center py-8 text-text-muted">
        No business selected
      </div>
    );
  }

  const subTabs = [
    { id: 'generate' as const, label: 'Generate Report', icon: FileText },
    { id: 'history' as const, label: 'History', icon: Clock },
    { id: 'schedules' as const, label: 'Scheduled', icon: Calendar },
  ];

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-2">
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              activeSubTab === tab.id
                ? 'bg-primary-100 text-primary-700'
                : 'text-gray-600 hover:bg-gray-100'
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {activeSubTab === 'generate' && <GenerateReportSection businessId={businessId} />}
      {activeSubTab === 'history' && <ReportHistorySection businessId={businessId} />}
      {activeSubTab === 'schedules' && <ReportSchedulesSection businessId={businessId} />}
    </div>
  );
}

// ============================================
// GENERATE REPORT SECTION
// ============================================

const GenerateReportSection = memo(function GenerateReportSection({ businessId }: { businessId: number }) {
  const { data: templates, isLoading } = useReportTemplates(businessId);
  const generateMutation = useGenerateReport();
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
  const [format, setFormat] = useState<ReportFormat>('pdf');
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!selectedTemplate) {
      setError('Please select a report template');
      return;
    }

    setError('');
    setIsGenerating(true);

    try {
      const result = await generateMutation.mutateAsync({
        businessId,
        data: {
          template_id: selectedTemplate.id,
          report_type: selectedTemplate.report_type,
          report_name: `${selectedTemplate.name} - ${dateRange.start} to ${dateRange.end}`,
          format,
          date_range_start: dateRange.start,
          date_range_end: dateRange.end,
        },
      });

      // Download the generated report
      if (result.file_url) {
        window.open(result.file_url, '_blank');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Template Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">Select Report Template</label>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates?.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              isSelected={selectedTemplate?.id === template.id}
              onSelect={() => setSelectedTemplate(template)}
            />
          ))}
        </div>
      </div>

      {/* Date Range */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Format Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Export Format</label>
        <div className="flex gap-3">
          {(['pdf', 'csv', 'xlsx'] as ReportFormat[]).map((fmt) => (
            <button
              key={fmt}
              onClick={() => setFormat(fmt)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors',
                format === fmt
                  ? 'bg-primary-50 border-primary-300 text-primary-700'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
              )}
            >
              {fmt === 'pdf' && <File className="w-4 h-4" />}
              {fmt === 'csv' && <FileText className="w-4 h-4" />}
              {fmt === 'xlsx' && <FileSpreadsheet className="w-4 h-4" />}
              {fmt.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Generate Button */}
      <div className="flex justify-end">
        <button
          onClick={handleGenerate}
          disabled={!selectedTemplate || isGenerating}
          className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Download className="w-5 h-5" />
              Generate Report
            </>
          )}
        </button>
      </div>
    </div>
  );
});

// ============================================
// TEMPLATE CARD
// ============================================

const TemplateCard = memo(function TemplateCard({
  template,
  isSelected,
  onSelect,
}: {
  template: ReportTemplate;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={cn(
        'p-4 rounded-lg border-2 cursor-pointer transition-all',
        isSelected
          ? 'border-primary-500 bg-primary-50'
          : 'border-gray-200 bg-white hover:border-gray-300'
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn(
          'w-10 h-10 rounded-lg flex items-center justify-center',
          isSelected ? 'bg-primary-100' : 'bg-gray-100'
        )}>
          <FileText className={cn('w-5 h-5', isSelected ? 'text-primary-600' : 'text-gray-500')} />
        </div>
        <div className="flex-1">
          <h4 className="font-medium text-gray-900">{template.name}</h4>
          <p className="text-sm text-gray-500 mt-1">{template.description}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
              {template.category}
            </span>
          </div>
        </div>
        {isSelected && (
          <CheckCircle className="w-5 h-5 text-primary-600" />
        )}
      </div>
    </div>
  );
});

// ============================================
// REPORT HISTORY SECTION
// ============================================

const ReportHistorySection = memo(function ReportHistorySection({ businessId }: { businessId: number }) {
  const { data: history, isLoading } = useReportHistory(businessId);
  const deleteMutation = useDeleteReportHistory();

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!history || history.length === 0) {
    return (
      <div className="text-center py-12">
        <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Report History</h3>
        <p className="text-sm text-gray-500">Generated reports will appear here</p>
      </div>
    );
  }

  const handleDownload = (fileUrl: string) => {
    window.open(fileUrl, '_blank');
  };

  const handleDelete = (historyId: number) => {
    if (confirm('Are you sure you want to delete this report?')) {
      deleteMutation.mutate({ businessId, historyId });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'processing':
        return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="space-y-4">
      {history.map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg"
        >
          <div className="flex items-center gap-4">
            {getStatusIcon(item.status)}
            <div>
              <h4 className="font-medium text-gray-900">{item.report_name || item.template?.name || 'Report'}</h4>
              <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                <span>{item.generated_at ? new Date(item.generated_at).toLocaleDateString() : 'Pending'}</span>
                <span>•</span>
                <span>{item.format?.toUpperCase()}</span>
                {item.file_size && (
                  <>
                    <span>•</span>
                    <span>{formatFileSize(item.file_size)}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {item.file_url && item.status === 'completed' && (
              <button
                onClick={() => handleDownload(item.file_url!)}
                className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                title="Download"
              >
                <Download className="w-5 h-5" />
              </button>
            )}
            <button
              onClick={() => handleDelete(item.id)}
              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Delete"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
});

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// ============================================
// REPORT SCHEDULES SECTION
// ============================================

const ReportSchedulesSection = memo(function ReportSchedulesSection({ businessId }: { businessId: number }) {
  const { data: schedules, isLoading } = useReportSchedules(businessId);
  const { data: templates } = useReportTemplates(businessId);
  const updateMutation = useUpdateReportSchedule();
  const deleteMutation = useDeleteReportSchedule();
  const [showCreateModal, setShowCreateModal] = useState(false);

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner size="lg" />
      </div>
    );
  }

  const handleToggle = (schedule: ReportSchedule) => {
    updateMutation.mutate({
      businessId,
      scheduleId: schedule.id,
      data: { is_active: !schedule.is_active },
    });
  };

  const handleDelete = (scheduleId: number) => {
    if (confirm('Are you sure you want to delete this schedule?')) {
      deleteMutation.mutate({ businessId, scheduleId });
    }
  };

  const getFrequencyLabel = (frequency: string) => {
    switch (frequency) {
      case 'daily': return 'Daily';
      case 'weekly': return 'Weekly';
      case 'monthly': return 'Monthly';
      case 'quarterly': return 'Quarterly';
      default: return frequency;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Create Schedule
        </button>
      </div>

      {!schedules || schedules.length === 0 ? (
        <div className="text-center py-12">
          <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Scheduled Reports</h3>
          <p className="text-sm text-gray-500">Create a schedule to automatically generate reports</p>
        </div>
      ) : (
        <div className="space-y-3">
          {schedules.map((schedule) => (
            <div
              key={schedule.id}
              className={cn(
                'flex items-center justify-between p-4 border rounded-lg transition-colors',
                schedule.is_active ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-100'
              )}
            >
              <div className="flex items-center gap-4">
                <button
                  onClick={() => handleToggle(schedule)}
                  className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center transition-colors',
                    schedule.is_active ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-400'
                  )}
                >
                  {schedule.is_active ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                </button>
                <div>
                  <h4 className="font-medium text-gray-900">{schedule.schedule_name}</h4>
                  <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                    <span>{getFrequencyLabel(schedule.frequency)}</span>
                    <span>•</span>
                    <span>{schedule.format?.toUpperCase()}</span>
                    {schedule.next_run_at && (
                      <>
                        <span>•</span>
                        <span>Next: {new Date(schedule.next_run_at).toLocaleDateString()}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => handleDelete(schedule.id)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && templates && (
        <CreateScheduleModal
          businessId={businessId}
          templates={templates}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
});

// ============================================
// CREATE SCHEDULE MODAL
// ============================================

const CreateScheduleModal = memo(function CreateScheduleModal({
  businessId,
  templates,
  onClose,
}: {
  businessId: number;
  templates: ReportTemplate[];
  onClose: () => void;
}) {
  const createMutation = useCreateReportSchedule();
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [format, setFormat] = useState<'pdf' | 'csv' | 'xlsx'>('pdf');
  const [timeOfDay, setTimeOfDay] = useState('09:00');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    if (!templateId) {
      setError('Please select a template');
      return;
    }

    setIsSubmitting(true);
    try {
      await createMutation.mutateAsync({
        businessId,
        data: {
          schedule_name: name.trim(),
          template_id: Number(templateId),
          frequency,
          format,
          time_of_day: timeOfDay,
        },
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create schedule');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Create Report Schedule</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Schedule Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="e.g., Weekly Sales Report"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Report Template *</label>
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">Select a template</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as any)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'pdf' | 'csv' | 'xlsx')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="pdf">PDF</option>
              <option value="csv">CSV</option>
              <option value="xlsx">Excel</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Time of Day</label>
            <input
              type="time"
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Creating...' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});
