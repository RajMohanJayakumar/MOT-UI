'use client';

import { useState, useEffect, useRef, memo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@mot/auth';
import {
  useServices,
  useServiceCategories,
  useDeleteService,
  useUpdateService,
  useCreateService,
  useCreateServiceCategory,
  useUpdateServiceCategory,
  useDeleteServiceCategory,
  useServiceTags,
} from '../../hooks/useServices';
import { useBusinessBranches } from '../../hooks/useBusiness';
import { useTaxGroups } from '../../hooks/useTax';
import {
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Power,
  PowerOff,
  FolderOpen,
  Grid3x3,
  List,
  Download,
  AlertCircle,
  Copy,
} from 'lucide-react';
import { cn, ImageCarousel, ImageLightbox } from '@mot/ui';
import { CreateCategoryModal } from './CreateCategoryModal';
import { CreateServiceModal } from './CreateServiceModal';
import { EditServiceModal } from './EditServiceModal';
import { EditCategoryModal } from './EditCategoryModal';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';

/**
 * ServicesTab Component (Business Templates)
 *
 * Manages business-level service and item templates that branches can inherit.
 * This is the master catalog - branches activate items from here with optional overrides.
 *
 * Sub-tabs:
 * - All: List of all services/items (templates)
 * - Categories: Manage service categories
 *
 * Features:
 * - Search and filter
 * - Grid/List view toggle
 * - Create, edit, delete services
 * - Toggle service status
 * - Responsive design
 */
interface ServicesTabProps {
  branchId?: number;
}

export function ServicesTab({ branchId }: ServicesTabProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { businessId } = useAuth();

  const isBranchContext = !!branchId;
  const currentSubTab = searchParams?.get('subtab') || 'all';
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedService, setSelectedService] = useState<any>(null);
  const [showEditCategoryModal, setShowEditCategoryModal] = useState(false);
  const [showDeleteCategoryModal, setShowDeleteCategoryModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);

  // Import from business state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importType, setImportType] = useState<'service' | 'category'>('service');

  // Import/Duplicate service state - shows create modal with pre-filled data
  const [importDuplicateData, setImportDuplicateData] = useState<{
    name: string;
    description?: string;
    base_price: number;
    duration_minutes: number;
    category_id: number;
    parent_service_id?: number;
    is_active: boolean;
  } | null>(null);
  const [importDuplicateTitle, setImportDuplicateTitle] = useState<string>('');

  // Category warning state
  const [showNoCategoryWarning, setShowNoCategoryWarning] = useState(false);

  // Lightbox state
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Fetch data - use branchId for filtering if in branch context
  // In branch context, fetch only branch-specific services
  const { data: services, isLoading: servicesLoading } = useServices(businessId!, {
    enabled: !!businessId && currentSubTab === 'all',
    branchId: isBranchContext ? branchId : undefined,
  });

  const { data: categories, isLoading: categoriesLoading } = useServiceCategories(businessId!, {
    enabled: !!businessId,
    branchId: isBranchContext ? branchId : undefined,
  });

  // Fetch business-level categories for import (when in branch context)
  const { data: businessCategories } = useServiceCategories(businessId!, {
    enabled: !!businessId && isBranchContext,
    branchId: undefined, // Fetch business-level only
  });

  // Fetch business-level services for import (when in branch context)
  const { data: businessServices } = useServices(businessId!, {
    enabled: !!businessId && isBranchContext,
    branchId: undefined, // Fetch business-level only
  });

  const { data: branchesData } = useBusinessBranches(businessId!, {
    enabled: !!businessId,
  });

  // Fetch tags for services
  const { data: tagsData } = useServiceTags(businessId!, {
    enabled: !!businessId,
    branchId: isBranchContext ? branchId : undefined,
    appliesTo: 'service',
  });

  // Fetch tax groups for services
  const { data: taxGroupsData } = useTaxGroups(businessId!, {
    enabled: !!businessId,
  });

  // Extract branches array from API response (handles { data: Branch[] } structure)
  void (Array.isArray(branchesData) ? branchesData : (branchesData as any)?.data || []); // branches fetched for future use
  // Extract tags array from API response
  const serviceTags = Array.isArray(tagsData) ? tagsData : (tagsData as any)?.tags || [];
  // Extract tax groups array from API response
  const taxGroups = Array.isArray(taxGroupsData) ? taxGroupsData : (taxGroupsData as any)?.tax_groups || [];

  // Mutations
  const deleteServiceMutation = useDeleteService();
  const updateServiceMutation = useUpdateService();
  const createCategoryMutation = useCreateServiceCategory();
  const updateCategoryMutation = useUpdateServiceCategory();
  const deleteCategoryMutation = useDeleteServiceCategory();
  const createServiceMutation = useCreateService();

  // Check if categories exist (for validation)
  const hasCategories = categories && categories.length > 0;

  // Handle attempt to create service
  const handleTryCreateService = () => {
    if (!hasCategories) {
      setShowNoCategoryWarning(true);
    } else {
      setShowCreateModal(true);
    }
  };

  // Sub-tab configuration - same for both contexts now
  // Branches have their own services (created or imported), no activation toggle
  const subTabs = [
    { id: 'all', label: isBranchContext ? 'All Services' : 'All Templates', icon: Grid3x3 },
    { id: 'categories', label: 'Categories', icon: FolderOpen },
  ];

  // Handle sub-tab change
  const handleSubTabChange = (subTabId: string) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    params.set('tab', 'services');
    params.set('subtab', subTabId);
    router.push(`/manage?${params.toString()}`);
  };

  // Filter services based on search
  const servicesArray = Array.isArray(services) ? services : [];
  const filteredServices = servicesArray.filter((service) =>
    service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle delete service
  const handleDeleteService = async (serviceId: number) => {
    if (!confirm('Are you sure you want to delete this service?')) return;
    if (!businessId) return;

    try {
      await deleteServiceMutation.mutateAsync({ serviceId, businessId });
    } catch (error) {
      console.error('Failed to delete service:', error);
    }
  };

  // Handle toggle service status
  const handleToggleStatus = async (serviceId: number, currentStatus: boolean) => {
    try {
      await updateServiceMutation.mutateAsync({
        serviceId,
        data: { is_active: !currentStatus },
      });
    } catch (error) {
      console.error('Failed to toggle service status:', error);
    }
  };

  // Handle update service
  const handleUpdateService = async (serviceId: number, data: any) => {
    try {
      await updateServiceMutation.mutateAsync({
        serviceId,
        data,
      });
    } catch (error) {
      console.error('Failed to update service:', error);
      throw error;
    }
  };

  // Handle image click for lightbox
  const handleImageClick = (images: string[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setIsLightboxOpen(true);
  };

  // Handle create category
  const handleCreateCategory = async (data: { name: string; description?: string }) => {
    if (!businessId) {
      throw new Error('Business ID is required');
    }

    const payload = {
      business_id: businessId,
      branch_id: isBranchContext ? branchId : undefined, // Include branch_id if in branch context
      name: data.name,
      description: data.description,
      sort_order: 0,
      is_active: true,
    };

    await createCategoryMutation.mutateAsync(payload);
  };

  // Handle create service - returns the created service for image linking
  const handleCreateService = async (data: any): Promise<{ id: number; name?: string } | undefined> => {
    if (!businessId) throw new Error('Business ID is required');

    const createdService = await createServiceMutation.mutateAsync({
      business_id: businessId,
      branch_id: branchId || undefined,
      ...data,
    });
    // Return with guaranteed id for image linking
    return createdService?.id ? { id: createdService.id, name: createdService.name } : undefined;
  };

  // Handle update category
  const handleUpdateCategory = async (data: { name: string; description?: string }) => {
    if (!selectedCategory || !businessId) return;

    await updateCategoryMutation.mutateAsync({
      categoryId: selectedCategory.id,
      data: {
        ...data,
        business_id: businessId,
      },
    });
  };

  // Handle delete category
  const handleDeleteCategory = async () => {
    if (!selectedCategory || !businessId) return;

    await deleteCategoryMutation.mutateAsync({
      categoryId: selectedCategory.id,
      businessId,
    });
  };

  // Handle duplicate service - show modal with pre-filled data
  const handleDuplicateService = (service: any) => {
    if (!businessId) return;

    setImportDuplicateData({
      name: `${service.name} (Copy)`,
      description: service.description,
      base_price: service.base_price,
      duration_minutes: service.duration_minutes || 30,
      category_id: service.category_id,
      is_active: false,
    });
    setImportDuplicateTitle('Duplicate Service');
    setShowCreateModal(true);
  };

  // Handle import from business - show modal with pre-filled data
  const handleImportFromBusiness = (item: any, type: 'service' | 'category') => {
    if (!businessId || !branchId) return;

    if (type === 'category') {
      // Categories don't need edit modal, create directly
      createCategoryMutation.mutateAsync({
        business_id: businessId,
        branch_id: branchId,
        parent_category_id: item.id,
        name: item.name,
        description: item.description,
        sort_order: item.sort_order || 0,
        is_active: true,
      });
      setShowImportModal(false);
    } else if (type === 'service') {
      // Show create modal pre-filled with service data
      setImportDuplicateData({
        name: item.name,
        description: item.description,
        base_price: item.base_price,
        duration_minutes: item.duration_minutes || 30,
        category_id: item.category_id,
        parent_service_id: item.id,
        is_active: true,
      });
      setImportDuplicateTitle('Import Service from Business');
      setShowImportModal(false);
      setShowCreateModal(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleSubTabChange(tab.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap',
              'min-h-touch',
              currentSubTab === tab.id
                ? 'bg-primary-100 text-primary-700 font-medium'
                : 'text-gray-600 hover:bg-gray-100'
            )}
          >
            <tab.icon className="w-4 h-4" />
            <span className="text-sm">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* All Services Sub-tab */}
      {currentSubTab === 'all' && (
        <div className="space-y-4">
          {/* Header with Search and Actions */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            {/* Search */}
            <div className="relative flex-1 w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* View Toggle */}
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    'p-2 rounded transition-colors',
                    viewMode === 'grid' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
                  )}
                >
                  <Grid3x3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={cn(
                    'p-2 rounded transition-colors',
                    viewMode === 'list' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
                  )}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              {/* Import from Business Button (branch context only) */}
              {isBranchContext && businessServices && businessServices.length > 0 && (
                <button
                  onClick={() => { setImportType('service'); setShowImportModal(true); }}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors min-h-touch"
                >
                  <Download className="w-5 h-5" />
                  <span className="hidden sm:inline">Import</span>
                </button>
              )}

              {/* Create Button */}
              <button
                onClick={handleTryCreateService}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors min-h-touch"
              >
                <Plus className="w-5 h-5" />
                <span className="hidden sm:inline">Add Service</span>
              </button>
            </div>
          </div>

          {/* Loading State */}
          {servicesLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          )}

          {/* Empty State */}
          {!servicesLoading && filteredServices.length === 0 && (
            <div className="text-center py-12">
              <Grid3x3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No services found</h3>
              <p className="text-gray-600 mb-6">
                {searchQuery ? 'Try adjusting your search' : (isBranchContext ? 'Create services or import from business' : 'Get started by creating your first service')}
              </p>
              {!searchQuery && (
                <button
                  onClick={handleTryCreateService}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Add Service
                </button>
              )}
            </div>
          )}

          {/* Services Grid/List */}
          {!servicesLoading && filteredServices.length > 0 && (
            <>
              {/* List Header - only show in list view */}
              {viewMode === 'list' && (
                <div className="flex items-center gap-3 px-3 py-2 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500 uppercase tracking-wider rounded-t-lg">
                  <div className="w-10 shrink-0"></div>
                  <div className="flex-1 min-w-0">Name</div>
                  <div className="hidden sm:block w-16 text-right shrink-0">Duration</div>
                  <div className="hidden md:block w-24 text-center shrink-0">Category</div>
                  <div className="hidden lg:block w-32 shrink-0">Tags</div>
                  <div className="w-20 text-right shrink-0">Price</div>
                  <div className="w-16 shrink-0">Status</div>
                  <div className="w-8 shrink-0"></div>
                </div>
              )}
              <div
                className={cn(
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
                    : 'bg-white border border-gray-200 rounded-lg divide-y divide-gray-100'
                )}
              >
                {filteredServices.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    viewMode={viewMode}
                    onEdit={() => {
                      setSelectedService(service);
                      setShowEditModal(true);
                    }}
                    onDelete={() => service.id && handleDeleteService(service.id)}
                    onToggleStatus={() => service.id && handleToggleStatus(service.id, service.is_active ?? false)}
                    onDuplicate={() => handleDuplicateService(service)}
                    onImageClick={handleImageClick}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Categories Sub-tab */}
      {currentSubTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Service Categories</h3>
            <button
              onClick={() => setShowCategoryModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors min-h-touch"
            >
              <Plus className="w-5 h-5" />
              Add Category
            </button>
          </div>

          {categoriesLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          )}

          {!categoriesLoading && categories && categories.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((category: any) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  onEdit={() => {
                    setSelectedCategory(category);
                    setShowEditCategoryModal(true);
                  }}
                  onDelete={() => {
                    setSelectedCategory(category);
                    setShowDeleteCategoryModal(true);
                  }}
                />
              ))}
            </div>
          )}

          {!categoriesLoading && (!categories || categories.length === 0) && (
            <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <FolderOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No categories yet</h3>
              <p className="text-gray-600 mb-6">
                Create your first service category to organize your services
              </p>
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <button
                  onClick={() => setShowCategoryModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Add Category
                </button>
                {isBranchContext && businessCategories && businessCategories.length > 0 && (
                  <button
                    onClick={() => { setImportType('category'); setShowImportModal(true); }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    <Download className="w-5 h-5" />
                    Import from Business
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* No Category Warning Modal */}
      {showNoCategoryWarning && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Category Required</h3>
            </div>
            <p className="text-gray-600 mb-6">
              You need to create at least one category before adding services. Categories help organize your services and make them easier for customers to find.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowNoCategoryWarning(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowNoCategoryWarning(false);
                  handleSubTabChange('categories');
                }}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                Create Category
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateServiceModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setImportDuplicateData(null);
          setImportDuplicateTitle('');
        }}
        onSubmit={handleCreateService}
        categories={categories || []}
        tags={serviceTags}
        taxGroups={taxGroups}
        branchId={branchId}
        initialData={importDuplicateData || undefined}
        title={importDuplicateTitle || undefined}
      />

      {/* Edit Service Modal */}
      {selectedService && (
        <EditServiceModal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setSelectedService(null);
          }}
          onSubmit={handleUpdateService}
          service={selectedService}
          categories={categories}
          tags={serviceTags}
          taxGroups={taxGroups}
          branchId={branchId}
        />
      )}

      <CreateCategoryModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        onSubmit={handleCreateCategory}
        title="Create Service Category"
        type="service"
      />

      {/* Edit Category Modal */}
      {selectedCategory && (
        <EditCategoryModal
          isOpen={showEditCategoryModal}
          onClose={() => {
            setShowEditCategoryModal(false);
            setSelectedCategory(null);
          }}
          onSubmit={handleUpdateCategory}
          category={selectedCategory}
          type="service"
        />
      )}

      {/* Delete Category Modal */}
      {selectedCategory && (
        <DeleteConfirmationModal
          isOpen={showDeleteCategoryModal}
          onClose={() => {
            setShowDeleteCategoryModal(false);
            setSelectedCategory(null);
          }}
          onConfirm={handleDeleteCategory}
          title="Delete Category"
          message="Are you sure you want to delete this category? This action cannot be undone."
          itemName={selectedCategory.name}
        />
      )}

      {/* Import from Business Modal */}
      {showImportModal && isBranchContext && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Import {importType === 'category' ? 'Category' : 'Service'} from Business
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Select an item to import. A copy will be created for this branch that you can customize.
            </p>
            <div className="space-y-2">
              {importType === 'category' && businessCategories?.filter((cat: any) =>
                !categories?.some((c: any) => c.parent_category_id === cat.id)
              ).map((cat: any) => (
                <button
                  key={cat.id}
                  onClick={() => handleImportFromBusiness(cat, 'category')}
                  className="w-full text-left p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <div className="font-medium text-gray-900">{cat.name}</div>
                  {cat.description && <div className="text-sm text-gray-500">{cat.description}</div>}
                </button>
              ))}
              {importType === 'category' && (!businessCategories || businessCategories.filter((cat: any) =>
                !categories?.some((c: any) => c.parent_category_id === cat.id)
              ).length === 0) && (
                <p className="text-center text-gray-500 py-8">No categories available to import</p>
              )}
              {importType === 'service' && businessServices?.filter((svc: any) =>
                !services?.some((s: any) => s.parent_service_id === svc.id)
              ).map((svc: any) => (
                <button
                  key={svc.id}
                  onClick={() => handleImportFromBusiness(svc, 'service')}
                  className="w-full text-left p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <div className="font-medium text-gray-900">{svc.name}</div>
                  {svc.description && <div className="text-sm text-gray-500 line-clamp-1">{svc.description}</div>}
                  <div className="text-sm text-primary-600 mt-1">${svc.base_price}</div>
                </button>
              ))}
              {importType === 'service' && (!businessServices || businessServices.filter((svc: any) =>
                !services?.some((s: any) => s.parent_service_id === svc.id)
              ).length === 0) && (
                <p className="text-center text-gray-500 py-8">No services available to import</p>
              )}
            </div>
            <div className="flex justify-end mt-6">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      <ImageLightbox
        images={lightboxImages}
        initialIndex={lightboxIndex}
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
      />
    </div>
  );
}

// ============================================
// Service Card Component
// ============================================

interface ServiceCardProps {
  service: any;
  viewMode: 'grid' | 'list';
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  onDuplicate: () => void;
  onImageClick?: (_images: string[], _index: number) => void;
}

const ServiceCard = memo(function ServiceCard({ service, viewMode, onEdit, onDelete, onToggleStatus, onDuplicate, onImageClick }: ServiceCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [serviceImages, setServiceImages] = useState<string[]>([]);

  // Load all service images from entity_media
  useEffect(() => {
    const loadImages = async () => {
      try {
        const { entityMediaService } = await import('@mot/api-client');
        const response = await entityMediaService.getEntityMedia('service', service.id);
        if (response && response.length > 0) {
          const images = response
            .sort((a: any, b: any) => a.sort_order - b.sort_order)
            .map((em: any) => {
              const fileUrl = em.media?.file_url;
              if (!fileUrl) return null;
              return fileUrl.startsWith('http')
                ? fileUrl
                : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;
            })
            .filter(Boolean) as string[];
          setServiceImages(images);
        }
      } catch (error) {
        // Silently fail - no images available
      }
    };
    loadImages();
  }, [service.id]);

  if (viewMode === 'list') {
    return (
      <div className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 transition-colors group">
        {/* Avatar/Image - Compact */}
        <div className="shrink-0" suppressHydrationWarning>
          {serviceImages.length > 0 ? (
            <img
              src={serviceImages[0]}
              alt={service.name}
              className="w-10 h-10 rounded-lg object-cover cursor-pointer"
              onClick={() => onImageClick?.(serviceImages, 0)}
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
              <span className="text-white font-semibold text-sm">{service.name.charAt(0)}</span>
            </div>
          )}
        </div>

        {/* Name & Description */}
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-gray-900 truncate text-sm">{service.name}</h3>
          {service.description && (
            <p className="text-xs text-gray-500 truncate">{service.description}</p>
          )}
        </div>

        {/* Duration */}
        <div className="hidden sm:block text-xs text-gray-500 w-16 text-right shrink-0">
          {service.duration_mins || 0} min
        </div>

        {/* Category */}
        <div className="hidden md:block w-24 shrink-0">
          {service.category && (
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 truncate block text-center">
              {service.category.name}
            </span>
          )}
        </div>

        {/* Tags - show first 2 on larger screens */}
        <div className="hidden lg:flex items-center gap-1 w-32 shrink-0">
          {service.tags?.slice(0, 2).map((tag: { id: number; name: string; color?: string }) => (
            <span
              key={tag.id}
              className="px-1.5 py-0.5 rounded text-xs font-medium text-white truncate max-w-[60px]"
              style={{ backgroundColor: tag.color || '#6B7280' }}
            >
              {tag.name}
            </span>
          ))}
          {service.tags?.length > 2 && (
            <span className="text-xs text-gray-400">+{service.tags.length - 2}</span>
          )}
        </div>

        {/* Price */}
        <div className="font-semibold text-gray-900 text-sm w-20 text-right shrink-0">
          ${service.base_price?.toFixed(2) || '0.00'}
        </div>

        {/* Status */}
        <div className="w-16 shrink-0">
          <span
            className={cn(
              'px-2 py-0.5 rounded-full text-xs font-medium',
              service.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
            )}
          >
            {service.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>

        {/* Actions */}
        <div className="relative shrink-0">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {showMenu && (
            <ServiceMenu
              service={service}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggleStatus={onToggleStatus}
              onDuplicate={onDuplicate}
              onClose={() => setShowMenu(false)}
            />
          )}
        </div>
      </div>
    );
  }

  // Grid view
  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
      {/* Image Carousel */}
      <div className="relative" suppressHydrationWarning>
        {serviceImages.length > 0 ? (
          <ImageCarousel
            images={serviceImages}
            alt={service.name}
            aspectRatio="4/3"
            onImageClick={(index) => onImageClick?.(serviceImages, index)}
          />
        ) : (
          <div className="relative h-40 bg-gradient-to-br from-primary-500 to-primary-600">
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-white font-bold text-4xl">{service.name.charAt(0)}</span>
            </div>
          </div>
        )}
        <div className="absolute top-2 right-2 z-10">
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 bg-white/90 backdrop-blur-sm text-gray-700 rounded-lg hover:bg-white shadow-sm"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
            {showMenu && (
              <ServiceMenu
                service={service}
                onEdit={onEdit}
                onDelete={onDelete}
                onToggleStatus={onToggleStatus}
                onDuplicate={onDuplicate}
                onClose={() => setShowMenu(false)}
              />
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 truncate">{service.name}</h3>
        {service.description && (
          <p className="text-sm text-gray-600 line-clamp-2 mt-1">{service.description}</p>
        )}
        <div className="flex items-center justify-between mt-4">
          <span className="text-lg font-bold text-gray-900">
            ${service.base_price?.toFixed(2) || '0.00'}
          </span>
          <span className="text-sm text-gray-600">{service.duration_mins || 0} min</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {service.category && (
            <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
              {service.category.name}
            </span>
          )}
          <span
            className={cn(
              'inline-block px-3 py-1 rounded-full text-xs font-medium',
              service.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
            )}
          >
            {service.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
        {service.tags && service.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {service.tags.map((tag: { id: number; name: string; color?: string }) => (
              <span
                key={tag.id}
                className="px-2 py-0.5 rounded-full text-xs font-medium text-white"
                style={{ backgroundColor: tag.color || '#6B7280' }}
              >
                {tag.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

// ============================================
// Service Menu Component
// ============================================

interface ServiceMenuProps {
  service: any;
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  onDuplicate: () => void;
  onClose: () => void;
}

const ServiceMenu = memo(function ServiceMenu({ service, onEdit, onDelete, onToggleStatus, onDuplicate, onClose }: ServiceMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    // Delay adding listener to prevent immediate close from the same click
    const timer = setTimeout(() => {
      document.addEventListener('click', handleClickOutside);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('click', handleClickOutside);
    };
  }, [onClose]);

  return (
    <div ref={menuRef} className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
      <button
        onClick={(e) => {
          e.stopPropagation();
          onEdit();
          onClose();
        }}
        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
      >
        <Edit className="w-4 h-4" />
        Edit
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDuplicate();
          onClose();
        }}
        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
      >
        <Copy className="w-4 h-4" />
        Duplicate
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleStatus();
          onClose();
        }}
        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
      >
        {service.is_active ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
        {service.is_active ? 'Deactivate' : 'Activate'}
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
          onClose();
        }}
        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
      >
        <Trash2 className="w-4 h-4" />
        Delete
      </button>
    </div>
  );
});

// CategoryCard Component
const CategoryCard = memo(function CategoryCard({ category, onEdit, onDelete }: { category: any; onEdit: () => void; onDelete: () => void }) {
  const [categoryImage, setCategoryImage] = useState<string>('');

  // Load category image from entity_media
  useEffect(() => {
    const loadImage = async () => {
      try {
        const { entityMediaService } = await import('@mot/api-client');
        const response = await entityMediaService.getEntityMedia('service_category', category.id);

        if (response && response.length > 0) {
          const primaryImage = response.find((m: { is_primary?: boolean }) => m.is_primary) || response[0];

          if (primaryImage?.media?.file_url) {
            // Convert relative URL to absolute URL
            const fileUrl = primaryImage.media.file_url;
            const absoluteUrl = fileUrl.startsWith('http')
              ? fileUrl
              : `${process.env.NEXT_PUBLIC_API_URL?.replace('/motapp/v1', '') || 'http://localhost:8080'}${fileUrl}`;
            setCategoryImage(absoluteUrl);
          }
        }
      } catch {
        // Failed to load category image
      }
    };
    loadImage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category.id]);

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow group">
      {/* Category Image */}
      {categoryImage && (
        <div className="relative h-32 bg-gray-100">
          <img src={categoryImage} alt={category.name} className="w-full h-full object-cover" />
        </div>
      )}

      {/* Category Content */}
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h4 className="font-medium text-gray-900">{category.name}</h4>
            {category.description && (
              <p className="text-sm text-gray-600 mt-1">{category.description}</p>
            )}
          </div>
          <div className="flex gap-1">
            <button
              onClick={onEdit}
              className="p-2 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-gray-100 transition-colors"
              title="Edit category"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={onDelete}
              className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-100 transition-colors"
              title="Delete category"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
