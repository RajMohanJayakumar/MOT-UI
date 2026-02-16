/**
 * Admin Categories Management Page
 * 
 * Displays all categories with CRUD operations
 */

'use client';

import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useAdminCategories } from '@mot/api-client/hooks';
import { CategoryTable } from '@/components/categories/CategoryTable';
import { CategoryFormModal } from '@/components/categories/CategoryFormModal';
import { CategoryDetailsModal } from '@/components/categories/CategoryDetailsModal';

export default function CategoriesPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Fetch categories
  const { data, isLoading } = useAdminCategories({
    search: searchQuery || undefined,
    page,
    page_size: pageSize,
  });

  const categories = data?.data || [];
  const totalPages = data?.total_pages || 1;

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setPage(1); // Reset to first page on search
  };

  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:px-6 sm:py-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text">Categories Management</h1>
            <p className="text-text-muted mt-1">Manage business categories</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors font-medium"
          >
            <Plus className="w-5 h-5" />
            Add Category
          </button>
        </div>

        {/* Search */}
        <div className="rounded-2xl border border-border bg-surface/80 p-4 shadow-sm shadow-black/5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              placeholder="Search categories..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </div>
        </div>

        {/* Category Table */}
        <CategoryTable
          categories={categories}
          isLoading={isLoading}
          onCategoryClick={(categoryId) => setSelectedCategoryId(categoryId)}
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />

        {/* Create Category Modal */}
        {showCreateModal && (
          <CategoryFormModal
            onClose={() => setShowCreateModal(false)}
          />
        )}

        {/* Category Details Modal */}
        {selectedCategoryId && (
          <CategoryDetailsModal
            categoryId={selectedCategoryId}
            onClose={() => setSelectedCategoryId(null)}
          />
        )}
      </div>
    </div>
  );
}

