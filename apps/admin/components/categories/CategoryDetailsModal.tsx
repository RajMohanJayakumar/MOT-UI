/**
 * Category Details Modal Component
 * 
 * Displays detailed category information with management actions
 */

'use client';

	import { useState } from 'react';
	import { X, Edit, Trash2, CheckCircle, XCircle } from 'lucide-react';
import { useAdminCategory, useDeleteCategory, useActivateCategory, useDeactivateCategory } from '@mot/api-client/hooks';
import { useLogAction } from '@mot/audit-log';
import { CategoryFormModal } from './CategoryFormModal';
import { DeleteCategoryModal } from './DeleteCategoryModal';

interface CategoryDetailsModalProps {
  categoryId: number;
  onClose: () => void;
}

export function CategoryDetailsModal({ categoryId, onClose }: CategoryDetailsModalProps) {
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  const { data: category, isLoading } = useAdminCategory(categoryId);
  const deleteMutation = useDeleteCategory();
  const activateMutation = useActivateCategory();
  const deactivateMutation = useDeactivateCategory();
  const logAction = useLogAction();

  const handleActivate = async () => {
    try {
      await activateMutation.mutateAsync(categoryId);
      
      // Log the action
      logAction({
        event_type: 'category.update',
        severity: 'info',
        action: `Activated category: ${category?.name}`,
        target_type: 'category',
        target_id: categoryId,
        target_name: category?.name,
      });

      onClose();
    } catch (error) {
      console.error('Failed to activate category:', error);
    }
  };

  const handleDeactivate = async () => {
    try {
      await deactivateMutation.mutateAsync(categoryId);
      
      // Log the action
      logAction({
        event_type: 'category.update',
        severity: 'warning',
        action: `Deactivated category: ${category?.name}`,
        target_type: 'category',
        target_id: categoryId,
        target_name: category?.name,
      });

      onClose();
    } catch (error) {
      console.error('Failed to deactivate category:', error);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(categoryId);
      
      // Log the action
      logAction({
        event_type: 'category.delete',
        severity: 'warning',
        action: `Deleted category: ${category?.name}`,
        target_type: 'category',
        target_id: categoryId,
        target_name: category?.name,
      });

      setShowDeleteModal(false);
      onClose();
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg p-8 max-w-2xl w-full">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!category) {
    return null;
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div
          className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
          data-testid="category-details-modal"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Category Details</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Status Badge */}
            <div className="flex items-center justify-center">
              <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                category.is_active
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}>
                {category.is_active ? (
                  <span className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Active Category
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <XCircle className="w-4 h-4" />
                    Inactive Category
                  </span>
                )}
              </span>
            </div>

            {/* Category Information */}
            <div className="space-y-4">
              {category.icon && (
                <div className="flex justify-center">
                  <span className="text-6xl">{category.icon}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-500">Name</label>
                <p className="text-gray-900 text-lg font-semibold">{category.name}</p>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-500">Description</label>
                <p className="text-gray-900">{category.description}</p>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-500">Sort Order</label>
                <p className="text-gray-900">{category.sort_order}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 p-6 border-t border-gray-200 bg-gray-50">
            <button
              onClick={() => setShowEditModal(true)}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-medium"
            >
              <Edit className="w-4 h-4" />
              Edit
            </button>
            
            {category.is_active ? (
              <button
                onClick={handleDeactivate}
                disabled={deactivateMutation.isPending}
                className="flex-1 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deactivateMutation.isPending ? 'Deactivating...' : 'Deactivate'}
              </button>
            ) : (
              <button
                onClick={handleActivate}
                disabled={activateMutation.isPending}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {activateMutation.isPending ? 'Activating...' : 'Activate'}
              </button>
            )}

            <button
              onClick={() => setShowDeleteModal(true)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <CategoryFormModal
          categoryId={categoryId}
          onClose={() => {
            setShowEditModal(false);
            onClose();
          }}
        />
      )}

      {/* Delete Modal */}
      {showDeleteModal && (
        <DeleteCategoryModal
          categoryName={category.name}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteModal(false)}
          isLoading={deleteMutation.isPending}
        />
      )}
    </>
  );
}

