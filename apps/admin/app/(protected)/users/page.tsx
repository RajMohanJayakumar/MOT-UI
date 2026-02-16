/**
 * Admin Users Management Page
 * 
 * Displays all users with filtering, search, and management capabilities
 */

'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Users, UserCheck, UserX, Search } from 'lucide-react';
import { useAdminUsers, useActiveUsers, useInactiveUsers } from '@mot/api-client/hooks';
import { UserTable, UserDetailsModal } from '@/components/users';

type FilterType = 'all' | 'active' | 'inactive';

export default function UsersPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const filterParam = searchParams.get('filter') as FilterType | null;
  const [filter, setFilter] = useState<FilterType>(filterParam || 'all');
  const [searchQuery, setSearchQuery] = useState('');

  // Sync filter with URL params
  useEffect(() => {
    const urlFilter = searchParams.get('filter') as FilterType | null;
    if (urlFilter && ['all', 'active', 'inactive'].includes(urlFilter)) {
      setFilter(urlFilter);
    }
  }, [searchParams]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Fetch users based on filter
  const allUsersQuery = useAdminUsers({
    search: searchQuery || undefined,
    page,
    page_size: pageSize,
  });

  const activeUsersQuery = useActiveUsers({
    search: searchQuery || undefined,
    page,
    page_size: pageSize,
  });

  const inactiveUsersQuery = useInactiveUsers({
    search: searchQuery || undefined,
    page,
    page_size: pageSize,
  });

  // Select the appropriate query based on filter
  const currentQuery = filter === 'active' 
    ? activeUsersQuery 
    : filter === 'inactive' 
    ? inactiveUsersQuery 
    : allUsersQuery;

  const users = currentQuery.data?.data || [];
  const totalPages = currentQuery.data?.total_pages || 1;
  const isLoading = currentQuery.isLoading;

  // Get counts for badges
  const allCount = allUsersQuery.data?.total || 0;
  const activeCount = activeUsersQuery.data?.total || 0;
  const inactiveCount = inactiveUsersQuery.data?.total || 0;

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setPage(1); // Reset to first page on search
  };

  const handleFilterChange = (newFilter: FilterType) => {
    setFilter(newFilter);
    setPage(1); // Reset to first page on filter change
    // Update URL with filter param
    const params = new URLSearchParams(searchParams.toString());
    if (newFilter === 'all') {
      params.delete('filter');
    } else {
      params.set('filter', newFilter);
    }
    router.replace(`/users${params.toString() ? '?' + params.toString() : ''}`);
  };

  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:px-6 sm:py-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text">Users Management</h1>
            <p className="text-text-muted mt-1">Manage all platform users</p>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-border bg-surface/80 p-4 shadow-sm shadow-black/5">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Filter Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
              <button
                onClick={() => handleFilterChange('all')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  filter === 'all'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-muted text-text-muted hover:bg-muted/80 border border-border/60'
                }`}
              >
                <Users className="w-4 h-4" />
                All Users
                {allCount > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-xs ${
                    filter === 'all' ? 'bg-primary/20 text-primary-foreground' : 'bg-muted'
                  }`}>
                    {allCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleFilterChange('active')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  filter === 'active'
                    ? 'bg-emerald-500 text-emerald-50 shadow-sm'
                    : 'bg-muted text-text-muted hover:bg-muted/80 border border-border/60'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                Active
                {activeCount > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-xs ${
                    filter === 'active' ? 'bg-emerald-500/20 text-emerald-50' : 'bg-muted'
                  }`}>
                    {activeCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleFilterChange('inactive')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  filter === 'inactive'
                    ? 'bg-red-500 text-red-50 shadow-sm'
                    : 'bg-muted text-text-muted hover:bg-muted/80 border border-border/60'
                }`}
              >
                <UserX className="w-4 h-4" />
                Inactive
                {inactiveCount > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-xs ${
                    filter === 'inactive' ? 'bg-red-500/20 text-red-50' : 'bg-muted'
                  }`}>
                    {inactiveCount}
                  </span>
                )}
              </button>
            </div>

            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <input
                type="text"
                placeholder="Search users by name or email..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
            </div>
          </div>
        </div>

        {/* User Table */}
        <UserTable
          users={users}
          isLoading={isLoading}
          onUserClick={(userId) => setSelectedUserId(userId)}
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />

        {/* User Details Modal */}
        {selectedUserId && (
          <UserDetailsModal
            userId={selectedUserId}
            onClose={() => setSelectedUserId(null)}
          />
        )}
      </div>
    </div>
  );
}

