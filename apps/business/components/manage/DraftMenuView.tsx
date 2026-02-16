'use client';

import { useState } from 'react';
import { useAuth } from '@mot/auth';
import { useServices, useServiceCategories, useDeleteService, useUpdateService } from '../../hooks/useServices';
import { useOrderItems, useOrderCategories, useDeleteOrderItem, useUpdateOrderItem } from '../../hooks/useOrderItems';
import { Eye, EyeOff, Archive, Edit, Trash2, Package, Briefcase } from 'lucide-react';
import { cn, useToast } from '@mot/ui';
import { EditServiceModal } from './EditServiceModal';
import { EditOrderItemModal } from './EditOrderItemModal';
import { usePermissions, PERMISSIONS } from '../../hooks/usePermissions';

type VisibilityFilter = 'all' | 'draft' | 'published' | 'archived';
type ItemType = 'all' | 'services' | 'orders';

/**
 * DraftMenuView Component
 * 
 * Shows draft/unpublished services and order items
 * Allows filtering by visibility status and item type
 */
export function DraftMenuView() {
  const { businessId } = useAuth();
  const toast = useToast();
  const { can } = usePermissions();
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('draft');
  const [itemTypeFilter, setItemTypeFilter] = useState<ItemType>('all');
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'service' | 'order'; id: number; name: string } | null>(null);
  const [editService, setEditService] = useState<any | null>(null);
  const [editOrderItem, setEditOrderItem] = useState<any | null>(null);

  // Fetch data with error handling
  const { data: services, error: servicesError } = useServices(businessId!, { enabled: !!businessId });
  const { data: orderItems, error: orderItemsError } = useOrderItems(businessId!, { enabled: !!businessId });
  const { data: serviceCategories } = useServiceCategories(businessId!, { enabled: !!businessId });
  const { data: orderCategories } = useOrderCategories(businessId!, { enabled: !!businessId });

  // Mutations
  const deleteService = useDeleteService();
  const deleteOrderItem = useDeleteOrderItem();
  const updateService = useUpdateService();
  const updateOrderItem = useUpdateOrderItem();

  // Log errors for debugging
  if (servicesError) {
    console.error('Error fetching services:', servicesError);
  }
  if (orderItemsError) {
    console.error('Error fetching order items:', orderItemsError);
  }

  // Filter services by visibility
  const filteredServices = services?.filter((service) => {
    if (visibilityFilter === 'all') return true;
    // For now, filter by is_active since visibility_status might not be in the current model
    if (visibilityFilter === 'draft') return !service.is_active;
    if (visibilityFilter === 'published') return service.is_active;
    return false; // archived
  }) || [];

  // Filter order items by visibility
  const filteredOrderItems = orderItems?.filter((item) => {
    if (visibilityFilter === 'all') return true;
    // Use is_active field (visibility_status might be sql.NullString object)
    if (visibilityFilter === 'draft') return !(item as any).is_active;
    if (visibilityFilter === 'published') return (item as any).is_active;
    return false; // archived
  }) || [];

  // Get category name helper
  const getServiceCategoryName = (categoryId?: number) => {
    if (!categoryId) return 'Uncategorized';
    return serviceCategories?.find(c => c.id === categoryId)?.name || 'Unknown';
  };

  const getOrderCategoryName = (categoryId?: number) => {
    if (!categoryId) return 'Uncategorized';
    return orderCategories?.find(c => c.id === categoryId)?.name || 'Unknown';
  };

  // Handlers
  const handleEditService = (serviceId: number) => {
    const service = services?.find(s => s.id === serviceId);
    if (service) {
      setEditService(service);
    }
  };

  const handleEditOrderItem = (itemId: number) => {
    const item = orderItems?.find(i => i.id === itemId);
    if (item) {
      setEditOrderItem(item);
    }
  };

  const handleUpdateService = async (serviceId: number, data: any) => {
    try {
      await updateService.mutateAsync({ serviceId, data });
      toast.showSuccess('Service updated successfully');
      setEditService(null);
    } catch (error) {
      toast.showError('Failed to update service');
      throw error;
    }
  };

  const handleUpdateOrderItem = async (itemId: number, data: any) => {
    try {
      await updateOrderItem.mutateAsync({ itemId, data });
      toast.showSuccess('Order item updated successfully');
      setEditOrderItem(null);
    } catch (error) {
      toast.showError('Failed to update order item');
      throw error;
    }
  };

  const handleDeleteService = (serviceId: number, serviceName: string) => {
    setDeleteConfirm({ type: 'service', id: serviceId, name: serviceName });
  };

  const handleDeleteOrderItem = (itemId: number, itemName: string) => {
    setDeleteConfirm({ type: 'order', id: itemId, name: itemName });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm || !businessId) return;

    try {
      if (deleteConfirm.type === 'service') {
        await deleteService.mutateAsync({ serviceId: deleteConfirm.id, businessId });
        toast.showSuccess(`Service "${deleteConfirm.name}" deleted successfully`);
      } else {
        await deleteOrderItem.mutateAsync({ itemId: deleteConfirm.id, businessId });
        toast.showSuccess(`Order item "${deleteConfirm.name}" deleted successfully`);
      }
      setDeleteConfirm(null);
    } catch (error) {
      toast.showError(`Failed to delete ${deleteConfirm.type === 'service' ? 'service' : 'order item'}`);
      console.error('Delete error:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Draft Menu</h2>
          <p className="text-sm text-gray-600 mt-1">
            View and manage draft, published, and archived items
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-4">
        {/* Visibility Filter */}
        <div>
          <p className="text-xs font-medium text-gray-600 mb-2">Visibility Status</p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setVisibilityFilter('all')}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                visibilityFilter === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              All
            </button>
            <button
              onClick={() => setVisibilityFilter('draft')}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2',
                visibilityFilter === 'draft'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              <EyeOff className="w-4 h-4" />
              Draft
            </button>
            <button
              onClick={() => setVisibilityFilter('published')}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2',
                visibilityFilter === 'published'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              <Eye className="w-4 h-4" />
              Published
            </button>
            <button
              onClick={() => setVisibilityFilter('archived')}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2',
                visibilityFilter === 'archived'
                  ? 'bg-gray-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              <Archive className="w-4 h-4" />
              Archived
            </button>
          </div>
        </div>

        {/* Item Type Filter */}
        <div>
          <p className="text-xs font-medium text-gray-600 mb-2">Item Type</p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setItemTypeFilter('all')}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                itemTypeFilter === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              All Items
            </button>
            <button
              onClick={() => setItemTypeFilter('services')}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2',
                itemTypeFilter === 'services'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              <Briefcase className="w-4 h-4" />
              Services
            </button>
            <button
              onClick={() => setItemTypeFilter('orders')}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2',
                itemTypeFilter === 'orders'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              <Package className="w-4 h-4" />
              Order Items
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-600">Services</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">{filteredServices.length}</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-600">Order Items</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">{filteredOrderItems.length}</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-600">Total</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {filteredServices.length + filteredOrderItems.length}
          </div>
        </div>
      </div>

      {/* Services Section */}
      {(itemTypeFilter === 'all' || itemTypeFilter === 'services') && filteredServices && filteredServices.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Briefcase className="w-5 h-5" />
            Services ({filteredServices.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredServices.map((service) => {
              if (!service || !service.id) return null;
              return (
                <div
                  key={`service-${service.id}`}
                  className="bg-white p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{service.name || 'Unnamed Service'}</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        {getServiceCategoryName((service as any).category_id)}
                      </p>
                    </div>
                    <div className={cn(
                      'px-2 py-1 rounded text-xs font-medium',
                      service.is_active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    )}>
                      {service.is_active ? 'Published' : 'Draft'}
                    </div>
                  </div>
                  {service.description && (
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{service.description}</p>
                  )}
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-primary-600">
                      ${service.base_price?.toFixed(2) || '0.00'}
                    </span>
                    <span className="text-gray-500">{service.duration_mins || 30} mins</span>
                  </div>
                  {(can(PERMISSIONS.SERVICE_UPDATE) || can(PERMISSIONS.SERVICE_DELETE)) && (
                    <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                      {can(PERMISSIONS.SERVICE_UPDATE) && (
                        <button
                          onClick={() => handleEditService(service.id!)}
                          className="flex-1 px-3 py-1.5 text-sm font-medium text-primary-600 hover:bg-primary-50 rounded-lg transition-colors flex items-center justify-center gap-1"
                        >
                          <Edit className="w-4 h-4" />
                          Edit
                        </button>
                      )}
                      {can(PERMISSIONS.SERVICE_DELETE) && (
                        <button
                          onClick={() => handleDeleteService(service.id!, service.name)}
                          className="px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Order Items Section */}
      {(itemTypeFilter === 'all' || itemTypeFilter === 'orders') && filteredOrderItems && filteredOrderItems.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Package className="w-5 h-5" />
            Order Items ({filteredOrderItems.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredOrderItems.map((item) => {
              if (!item || !item.id) return null;
              return (
                <div
                  key={`order-${item.id}`}
                  className="bg-white p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{item.name || 'Unnamed Item'}</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        {getOrderCategoryName((item as any).category_id)}
                      </p>
                    </div>
                    <div className={cn(
                      'px-2 py-1 rounded text-xs font-medium',
                      (item as any).is_active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    )}>
                      {(item as any).is_active ? 'Published' : 'Draft'}
                    </div>
                  </div>
                  {(item as any).description && (
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{(item as any).description}</p>
                  )}
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="font-semibold text-primary-600">
                      ${(item as any).base_price?.toFixed(2) || '0.00'}
                    </span>
                    <span className="text-gray-500">
                      Stock: {(item as any).current_stock || 0}
                    </span>
                  </div>
                  {(can(PERMISSIONS.MENU_UPDATE) || can(PERMISSIONS.MENU_DELETE)) && (
                    <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                      {can(PERMISSIONS.MENU_UPDATE) && (
                        <button
                          onClick={() => handleEditOrderItem(item.id!)}
                          className="flex-1 px-3 py-1.5 text-sm font-medium text-primary-600 hover:bg-primary-50 rounded-lg transition-colors flex items-center justify-center gap-1"
                        >
                          <Edit className="w-4 h-4" />
                          Edit
                        </button>
                      )}
                      {can(PERMISSIONS.MENU_DELETE) && (
                        <button
                          onClick={() => handleDeleteOrderItem(item.id!, item.name)}
                          className="px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredServices.length === 0 && filteredOrderItems.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            {visibilityFilter === 'draft' ? <EyeOff className="w-16 h-16 mx-auto" /> : <Eye className="w-16 h-16 mx-auto" />}
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No items found</h3>
          <p className="text-gray-600">
            {visibilityFilter === 'draft'
              ? 'No draft items. Create a new service or order item to get started.'
              : `No ${visibilityFilter} items found.`}
          </p>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Confirm Delete</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete <span className="font-semibold">{deleteConfirm.name}</span>?
              This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleteService.isPending || deleteOrderItem.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleteService.isPending || deleteOrderItem.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Service Modal */}
      {editService && (
        <EditServiceModal
          isOpen={!!editService}
          onClose={() => setEditService(null)}
          onSubmit={handleUpdateService}
          service={editService}
          categories={serviceCategories}
          tags={[]}
        />
      )}

      {/* Edit Order Item Modal */}
      {editOrderItem && (
        <EditOrderItemModal
          isOpen={!!editOrderItem}
          onClose={() => setEditOrderItem(null)}
          onSubmit={handleUpdateOrderItem}
          item={editOrderItem}
          categories={orderCategories}
          tags={[]}
        />
      )}
    </div>
  );
}

