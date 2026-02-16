/**
 * Audit Log Demo Page
 * 
 * Interactive demo showcasing all audit log features
 */

'use client';

import React, { useState } from 'react';
import { FileText, Bell, Table, Layout } from 'lucide-react';
import {
  AdvancedAuditLogTable,
  AuditLogModal,
  AuditLogPopover,
  AuditLogPage,
} from '../components';
import type { AuditLogEntry, AuditLogFilters } from '../types';

// Mock data for demo
const mockLogs: AuditLogEntry[] = [
  {
    id: 1,
    action: 'user.login_success',
    event_type: 'auth.login',
    severity: 'info',
    status: 'success',
    source: 'frontend',
    app: 'customer',
    actor_id: 1,
    actor_type: 'user',
    actor_name: 'John Doe',
    actor_email: 'john@example.com',
    actor_role: 'customer',
    description: 'User logged in successfully',
    ip_address: '192.168.1.1',
    occurred_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    action: 'order.created',
    event_type: 'order.create',
    severity: 'info',
    status: 'success',
    source: 'frontend',
    app: 'customer',
    actor_id: 1,
    actor_type: 'user',
    actor_name: 'John Doe',
    actor_email: 'john@example.com',
    actor_role: 'customer',
    target_type: 'order',
    target_id: 123,
    target_name: 'Order #123',
    description: 'Created new order',
    metadata: { total: 99.99, items: 3 },
    occurred_at: new Date(Date.now() - 3600000).toISOString(),
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 3,
    action: 'business.settings_updated',
    event_type: 'business.settings_update',
    severity: 'warning',
    status: 'success',
    source: 'frontend',
    app: 'business',
    actor_id: 2,
    actor_type: 'user',
    actor_name: 'Jane Smith',
    actor_email: 'jane@business.com',
    actor_role: 'business_owner',
    target_type: 'business',
    target_id: 1,
    target_name: 'My Business',
    description: 'Updated business hours',
    changes: [
      { field: 'opening_time', old_value: '09:00', new_value: '08:00' },
      { field: 'closing_time', old_value: '17:00', new_value: '18:00' },
    ],
    business_id: 1,
    occurred_at: new Date(Date.now() - 7200000).toISOString(),
    created_at: new Date(Date.now() - 7200000).toISOString(),
  },
];

export function AuditLogDemo() {
  const [activeView, setActiveView] = useState<'table' | 'modal' | 'popover' | 'page'>('table');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null);
  const [, setFilters] = useState<AuditLogFilters>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const handleExport = (format: 'csv' | 'json' | 'xlsx') => {
    alert(`Exporting audit logs as ${format.toUpperCase()}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Audit Log System Demo</h1>
          <p className="text-gray-600">
            Interactive demonstration of all audit log features and display modes
          </p>
        </div>

        {/* View Selector */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Select Display Mode</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => setActiveView('table')}
              className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                activeView === 'table'
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Table className="w-6 h-6" />
              <div className="text-left">
                <div className="font-medium">Table View</div>
                <div className="text-xs text-gray-500">Advanced table</div>
              </div>
            </button>

            <button
              onClick={() => {
                setActiveView('modal');
                setIsModalOpen(true);
              }}
              className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                activeView === 'modal'
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Layout className="w-6 h-6" />
              <div className="text-left">
                <div className="font-medium">Modal View</div>
                <div className="text-xs text-gray-500">Full-screen dialog</div>
              </div>
            </button>

            <button
              onClick={(e) => {
                setActiveView('popover');
                setPopoverAnchor(e.currentTarget);
                setIsPopoverOpen(true);
              }}
              className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all relative ${
                activeView === 'popover'
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Bell className="w-6 h-6" />
              <div className="text-left">
                <div className="font-medium">Popover View</div>
                <div className="text-xs text-gray-500">Compact notification</div>
              </div>
            </button>

            <button
              onClick={() => setActiveView('page')}
              className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                activeView === 'page'
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <FileText className="w-6 h-6" />
              <div className="text-left">
                <div className="font-medium">Full Page</div>
                <div className="text-xs text-gray-500">With stats</div>
              </div>
            </button>
          </div>
        </div>

        {/* Content */}
        {activeView === 'table' && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Advanced Table View</h2>
            <AdvancedAuditLogTable
              logs={mockLogs}
              isLoading={false}
              totalCount={mockLogs.length}
              currentPage={currentPage}
              pageSize={pageSize}
              onFilterChange={setFilters}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              onExport={handleExport}
              showFilters={true}
              showColumnToggle={true}
              showExport={true}
              showPagination={true}
            />
          </div>
        )}

        {activeView === 'page' && (
          <AuditLogPage
            logs={mockLogs}
            stats={{
              total_events: mockLogs.length,
              by_severity: {
                info: 2,
                warning: 1,
                error: 0,
                critical: 0,
                security: 0,
              },
              by_status: {
                success: 3,
                failure: 0,
                pending: 0,
              },
              by_event_type: {
                'auth.login': 1,
                'order.create': 1,
                'business.settings_update': 1,
              },
              by_actor: [
                { actor_id: 1, actor_name: 'John Doe', count: 2 },
                { actor_id: 2, actor_name: 'Jane Smith', count: 1 },
              ],
              recent_events: mockLogs,
            }}
            isLoading={false}
            totalCount={mockLogs.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onFilterChange={setFilters}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            onExport={handleExport}
            title="Audit Logs Demo"
            description="Full-page view with statistics and analytics"
            showStats={true}
          />
        )}

        {/* Modal */}
        <AuditLogModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          logs={mockLogs}
          isLoading={false}
          totalCount={mockLogs.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onFilterChange={setFilters}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          onExport={handleExport}
          title="Audit Logs Modal"
          description="Full-screen modal dialog view"
        />

        {/* Popover */}
        <AuditLogPopover
          isOpen={isPopoverOpen}
          onClose={() => setIsPopoverOpen(false)}
          logs={mockLogs}
          isLoading={false}
          anchorEl={popoverAnchor}
          position="bottom-right"
          maxItems={5}
          onViewAll={() => {
            setIsPopoverOpen(false);
            setActiveView('page');
          }}
        />

        {/* Info */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">Demo Features</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>✅ Advanced filtering with multi-level AND/OR logic</li>
            <li>✅ Multi-column sorting</li>
            <li>✅ Full-text search</li>
            <li>✅ Column visibility toggle</li>
            <li>✅ Export to CSV, JSON, Excel</li>
            <li>✅ Pagination with configurable page sizes</li>
            <li>✅ Role-based scoping (customer, business owner, admin)</li>
            <li>✅ Multiple display modes (table, modal, popover, full-page)</li>
            <li>✅ Responsive design</li>
            <li>✅ TanStack Table v8 integration</li>
          </ul>
        </div>
      </div>
    </div>
  );
}


