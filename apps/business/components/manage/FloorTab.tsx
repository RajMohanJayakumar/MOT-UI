'use client';

import { useState, useMemo, useCallback, useRef, memo } from 'react';
import { useAuth } from '@mot/auth';
import { cn } from '@mot/ui';
import {
  LayoutGrid,
  List,
  RefreshCw,
  Users,
  MapPin,
  Package,
  Briefcase,
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Receipt,
  Loader2,
  AlertCircle,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Map,
  RectangleHorizontal,
  Circle,
  Armchair,
  Coffee,
  Tv2,
  Building,
  Car,
  Square,
  Info,
  Layers,
} from 'lucide-react';
import {
  useFloors,
  useStationAreas,
  useStationStatuses,
  useStations,
  useServiceAreaLinks,
} from '../../hooks/useStations';
import { useOrderItems, useOrderCategories } from '../../hooks/useOrderItems';
import { useServices, useServiceCategories } from '../../hooks/useServices';
import type { Station, StationStatus, StationArea, Floor } from '@mot/types';

// ============================================================================
// TYPES
// ============================================================================

interface FloorTabProps {
  businessId: number;
  branchId?: number;
}

interface CartItem {
  id: string;
  item_id: number;
  item_type: 'order' | 'service';
  name: string;
  price: number;
  quantity: number;
}

type ItemMode = 'services' | 'products';
type StationViewMode = 'list' | 'floor';

// ============================================================================
// CONSTANTS - Station Visual Configuration
// ============================================================================

const STATION_KIND_COLORS: Record<string, string> = {
  table: '#3b82f6',
  seat: '#8b5cf6',
  chair: '#a855f7',
  counter: '#f59e0b',
  screen: '#ef4444',
  room: '#10b981',
  bay: '#6366f1',
  generic: '#6b7280',
};

const MIN_CANVAS_WIDTH = 1000;
const MIN_CANVAS_HEIGHT = 600;
const GRID_SIZE = 20;

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

function getStationIcon(kind: string, size: number): React.ReactNode {
  const s = Math.max(12, Math.min(24, size));
  switch (kind) {
    case 'table': return <RectangleHorizontal style={{ width: s, height: s }} />;
    case 'seat': return <Circle style={{ width: s, height: s }} />;
    case 'chair': return <Armchair style={{ width: s, height: s }} />;
    case 'counter': return <Coffee style={{ width: s, height: s }} />;
    case 'screen': return <Tv2 style={{ width: s, height: s }} />;
    case 'room': return <Building style={{ width: s, height: s }} />;
    case 'bay': return <Car style={{ width: s, height: s }} />;
    default: return <Square style={{ width: s, height: s }} />;
  }
}

/** Visual station card (data-driven, no canvas positioning) */
const FloorPlanStation = memo(function FloorPlanStation({
  station,
  zoom,
  isSelected,
  onClick,
  statusColor,
}: {
  station: Station;
  zoom: number;
  isSelected: boolean;
  onClick: () => void;
  statusColor: string;
}) {
  const kind = station.kind || 'generic';
  const color = STATION_KIND_COLORS[kind] || STATION_KIND_COLORS.generic;
  // Use a consistent size for grid-based layout
  const baseSize = 80;
  const scaledSize = baseSize * zoom;

  return (
    <div
      style={{
        width: scaledSize,
        height: scaledSize,
        backgroundColor: `${color}20`,
        borderColor: isSelected ? '#2563eb' : color,
        cursor: 'pointer',
      }}
      onClick={onClick}
      className={cn(
        'flex flex-col items-center justify-center border-2 shadow-sm select-none transition-all rounded-lg',
        isSelected ? 'ring-2 ring-offset-2 ring-blue-500 border-blue-500' : 'hover:shadow-md hover:scale-[1.02]'
      )}
    >
      {/* Status indicator dot */}
      <div
        className="absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-white"
        style={{ backgroundColor: statusColor }}
        title="Station status"
      />

      {/* Station icon */}
      <div className="flex items-center justify-center mb-0.5" style={{ color }}>
        {getStationIcon(kind, scaledSize * 0.3)}
      </div>

      {/* Station label */}
      {scaledSize > 50 && (
        <span
          className="text-center font-medium truncate px-1"
          style={{ fontSize: Math.max(10, Math.min(14, scaledSize * 0.12)), color }}
        >
          {station.label}
        </span>
      )}

      {/* Capacity badge */}
      {station.capacity && scaledSize > 50 && (
        <span className="text-xs text-gray-500 flex items-center gap-0.5">
          <Users className="w-2.5 h-2.5" />
          {station.capacity}
        </span>
      )}
    </div>
  );
});

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function FloorTab({ businessId, branchId }: FloorTabProps) {
  const { activeBranchId } = useAuth();
  const effectiveBranchId = branchId || activeBranchId || 0;

  // Branch required check - MUST be before conditional hooks usage
  const hasBranch = !!businessId && !!effectiveBranchId;

  // State - Floor/Area/Unit selection
  const [selectedFloorId, setSelectedFloorId] = useState<number | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<Station | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);

  // Items and cart state
  const [itemMode, setItemMode] = useState<ItemMode>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);

  // Station view mode: 'list' (classic sidebar) or 'floor' (visual floor plan)
  const [stationViewMode, setStationViewMode] = useState<StationViewMode>('list');

  // Floor plan state
  const [zoom, setZoom] = useState(0.7);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  // Floors data
  const { data: floorsData, isLoading: floorsLoading, refetch: refetchFloors } = useFloors(
    effectiveBranchId,
    { enabled: !!effectiveBranchId }
  );

  // Areas data
  const { data: areasData, isLoading: areasLoading, refetch: refetchAreas } = useStationAreas(
    businessId,
    effectiveBranchId,
    { enabled: !!businessId && !!effectiveBranchId }
  );

  // Units (stations) for selected area
  const { data: unitsData, isLoading: unitsLoading, refetch: refetchUnits } = useStations(
    businessId,
    effectiveBranchId,
    selectedAreaId || undefined,
    { enabled: !!businessId && !!effectiveBranchId && !!selectedAreaId }
  );

  // Service area links for selected service (to filter areas)
  const { data: serviceAreaLinks } = useServiceAreaLinks(
    selectedServiceId || 0,
    { enabled: !!selectedServiceId }
  );

  const { data: statusesData } = useStationStatuses(businessId, { enabled: !!businessId });

  // Items data
  const { data: orderItems = [], isLoading: orderItemsLoading } = useOrderItems(businessId, { branchId: effectiveBranchId });
  const { data: orderCategories = [] } = useOrderCategories(businessId, { branchId: effectiveBranchId });
  const { data: services = [], isLoading: servicesLoading } = useServices(businessId, { branchId: effectiveBranchId });
  const { data: serviceCategories = [] } = useServiceCategories(businessId, { branchId: effectiveBranchId });

  // Normalize data
  const floors = useMemo(() => (Array.isArray(floorsData) ? floorsData : []), [floorsData]);
  const allAreas = useMemo(() => (Array.isArray(areasData) ? areasData : []), [areasData]);
  const units = useMemo(() => (Array.isArray(unitsData) ? unitsData : []), [unitsData]);
  const statuses = useMemo(() => (Array.isArray(statusesData) ? statusesData : []), [statusesData]);

  // Filter areas by floor and service
  const serviceAreas = useMemo(() => {
    let filtered = allAreas.filter((a: StationArea) => a.is_service_area);

    // Filter by floor if selected
    if (selectedFloorId) {
      filtered = filtered.filter((a: StationArea) => a.floor_id === selectedFloorId);
    }

    // Filter by service if selected (only show areas linked to the service)
    if (selectedServiceId && serviceAreaLinks && serviceAreaLinks.length > 0) {
      const linkedAreaIds = serviceAreaLinks.map(link => link.area_id);
      filtered = filtered.filter((a: StationArea) => linkedAreaIds.includes(a.id));
    }

    return filtered;
  }, [allAreas, selectedFloorId, selectedServiceId, serviceAreaLinks]);

  // Group areas by object type
  const areasByType = useMemo(() => {
    const grouped: Record<string, StationArea[]> = {
      TABLE: [],
      SEAT: [],
      COUNTER: [],
    };
    serviceAreas.forEach((area: StationArea) => {
      const type = area.object_type || 'TABLE';
      if (!grouped[type]) grouped[type] = [];
      grouped[type].push(area);
    });
    return grouped;
  }, [serviceAreas]);

  // Check if we have stations to display (data-driven, no canvas positioning)
  const hasLayoutData = useMemo(() => {
    return units.length > 0;
  }, [units]);

  // Get current items and categories based on mode
  const currentItems = itemMode === 'products' ? orderItems : services;
  const currentCategories = itemMode === 'products' ? orderCategories : serviceCategories;
  const isItemsLoading = itemMode === 'products' ? orderItemsLoading : servicesLoading;

  // Filter items by search and category
  const filteredItems = useMemo(() => {
    let items = currentItems as any[];
    if (selectedCategoryId) {
      items = items.filter((item: any) => item.category_id === selectedCategoryId);
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      items = items.filter(
        (item: any) =>
          item.name?.toLowerCase().includes(query) || item.sku?.toLowerCase().includes(query)
      );
    }
    return items;
  }, [currentItems, selectedCategoryId, searchQuery]);

  // Helpers - Status colors for list view (CSS classes)
  const getStatusColorClass = (status?: StationStatus) => {
    if (!status) return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400';
    const colorMap: Record<string, string> = {
      available: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      occupied: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      reserved: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
      cleaning: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
      maintenance: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    };
    return colorMap[status.name.toLowerCase()] || 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400';
  };

  const getAreaName = (areaId?: number) => {
    if (!areaId) return 'Unassigned';
    const area = allAreas.find((a: StationArea) => a.id === areaId);
    return area?.name || 'Unknown';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Cart calculations
  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  const cartItemCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  // Cart actions
  const addToCart = useCallback((item: any, type: 'order' | 'service') => {
    setCart((prev) => {
      const existing = prev.find((c) => c.item_id === item.id && c.item_type === type);
      if (existing) {
        return prev.map((c) =>
          c.item_id === item.id && c.item_type === type ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          id: `${type}-${item.id}-${Date.now()}`,
          item_id: item.id,
          item_type: type,
          name: item.name,
          price: item.base_price || item.price || 0,
          quantity: 1,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : item;
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  // Floor plan handlers
  const handleZoomIn = useCallback(() => setZoom(z => Math.min(2, z + 0.1)), []);
  const handleZoomOut = useCallback(() => setZoom(z => Math.max(0.3, z - 0.1)), []);
  const handleFitToScreen = useCallback(() => {
    setZoom(0.7);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  }, [pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    }
  }, [isPanning, panStart]);

  const handleMouseUp = useCallback(() => setIsPanning(false), []);

  const handleRefresh = useCallback(() => {
    refetchFloors();
    refetchAreas();
    if (selectedAreaId) refetchUnits();
  }, [refetchFloors, refetchAreas, refetchUnits, selectedAreaId]);

  // Handle area selection
  const handleAreaClick = useCallback((area: StationArea) => {
    if (selectedAreaId === area.id) {
      // Clicking same area again - deselect
      setSelectedAreaId(null);
      setSelectedUnit(null);
    } else {
      // Select new area
      setSelectedAreaId(area.id);
      setSelectedUnit(null);
    }
  }, [selectedAreaId]);

  // Handle unit selection within an area
  const handleUnitClick = useCallback((unit: Station) => {
    if (selectedUnit?.id === unit.id) {
      setSelectedUnit(null);
    } else {
      setSelectedUnit(unit);
    }
  }, [selectedUnit]);

  // Handle back to areas (from unit view)
  const handleBackToAreas = useCallback(() => {
    setSelectedAreaId(null);
    setSelectedUnit(null);
  }, []);

  // Get object type label
  const getObjectTypeLabel = (type: string) => {
    switch (type) {
      case 'TABLE': return 'Tables';
      case 'SEAT': return 'Seats';
      case 'COUNTER': return 'Counters';
      default: return type;
    }
  };

  // Get object type icon
  const getObjectTypeIcon = (type: string) => {
    switch (type) {
      case 'TABLE': return <RectangleHorizontal className="w-4 h-4" />;
      case 'SEAT': return <Armchair className="w-4 h-4" />;
      case 'COUNTER': return <Coffee className="w-4 h-4" />;
      default: return <Square className="w-4 h-4" />;
    }
  };

  // Branch required check - rendered after all hooks
  if (!hasBranch) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="w-12 h-12 text-amber-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Branch Required</h3>
        <p className="text-sm text-gray-500">Please select a branch to access the floor view.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-4" data-testid="floor-tab">
      {/* ====== TOP: UNIT SELECTION (List or Floor Plan) ====== */}
      <div className="bg-surface rounded-xl border border-border overflow-hidden">
        {/* Header with Filters and View Toggle */}
        <div className="p-3 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-sm">
              {selectedAreaId
                ? `📍 ${getAreaName(selectedAreaId)} - Select Unit`
                : '📋 Select Area & Unit'}
            </h3>
            {selectedAreaId && (
              <button
                onClick={handleBackToAreas}
                className="px-2 py-1 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white border border-gray-300 dark:border-gray-600 rounded-lg transition-colors"
              >
                ← Back to Areas
              </button>
            )}
            {selectedUnit && (
              <span className="px-2 py-1 bg-primary/10 text-primary rounded-lg text-xs font-medium">
                Selected: {selectedUnit.label}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Floor Filter */}
            <select
              value={selectedFloorId || ''}
              onChange={(e) => {
                setSelectedFloorId(e.target.value ? Number(e.target.value) : null);
                setSelectedAreaId(null);
                setSelectedUnit(null);
              }}
              className="px-2 py-1.5 text-xs border border-border rounded-lg bg-background"
            >
              <option value="">All Floors</option>
              {floors.map((floor: Floor) => (
                <option key={floor.id} value={floor.id}>{floor.name}</option>
              ))}
            </select>

            {/* Service Filter */}
            <select
              value={selectedServiceId || ''}
              onChange={(e) => {
                setSelectedServiceId(e.target.value ? Number(e.target.value) : null);
                setSelectedAreaId(null);
                setSelectedUnit(null);
              }}
              className="px-2 py-1.5 text-xs border border-border rounded-lg bg-background"
            >
              <option value="">All Services</option>
              {(services as any[]).map((svc: any) => (
                <option key={svc.id} value={svc.id}>{svc.name}</option>
              ))}
            </select>

            {/* View Mode Toggle */}
            <div className="flex rounded-lg border border-border overflow-hidden">
              <button
                onClick={() => setStationViewMode('list')}
                className={cn(
                  'p-2 transition-colors',
                  stationViewMode === 'list' ? 'bg-primary text-white' : 'bg-background hover:bg-muted'
                )}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setStationViewMode('floor')}
                className={cn(
                  'p-2 transition-colors',
                  stationViewMode === 'floor' ? 'bg-primary text-white' : 'bg-background hover:bg-muted'
                )}
                title="Floor Plan View"
              >
                <Map className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={handleRefresh}
              className="p-2 rounded-lg hover:bg-muted transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4 text-text-muted" />
            </button>
          </div>
        </div>

        {/* Unit Selection Area */}
        {stationViewMode === 'list' ? (
          /* ====== LIST VIEW ====== */
          <div className="p-3">
            {/* Units within selected area */}
            {selectedAreaId ? (
              unitsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : units.length === 0 ? (
                <div className="text-center py-8 text-text-muted text-sm">
                  <LayoutGrid className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No units in this area</p>
                  <p className="text-xs mt-1">Add units in Catalog → Stations Config</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                  {units.map((unit: Station) => {
                    const status = statuses.find((s: StationStatus) => s.id === unit.status_id);
                    const isSelected = selectedUnit?.id === unit.id;
                    return (
                      <button
                        key={unit.id}
                        onClick={() => handleUnitClick(unit)}
                        className={cn(
                          'p-2 rounded-lg border-2 text-center transition-all',
                          isSelected
                            ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                            : 'border-border hover:border-primary/50 bg-background'
                        )}
                      >
                        <span className="font-semibold text-sm">{unit.label}</span>
                        <div className={cn('mt-1 px-1.5 py-0.5 rounded-full text-xs font-medium', getStatusColorClass(status))}>
                          {status?.name || 'Available'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )
            ) : (
              /* Areas grouped by type */
              areasLoading || floorsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : serviceAreas.length === 0 ? (
                <div className="text-center py-8 text-text-muted text-sm">
                  <Layers className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No service areas found</p>
                  <p className="text-xs mt-1">Create service areas in Catalog → Stations Config</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Areas by Type */}
                  {Object.entries(areasByType).map(([type, areas]) => {
                    if (areas.length === 0) return null;
                    return (
                      <div key={type}>
                        <div className="flex items-center gap-2 mb-2 text-sm font-medium text-text-muted">
                          {getObjectTypeIcon(type)}
                          <span>{getObjectTypeLabel(type)}</span>
                          <span className="text-xs">({areas.length})</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                          {areas.map((area: StationArea) => (
                            <button
                              key={area.id}
                              onClick={() => handleAreaClick(area)}
                              className={cn(
                                'p-3 rounded-lg border-2 text-left transition-all',
                                selectedAreaId === area.id
                                  ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                                  : 'border-border hover:border-primary/50 bg-background'
                              )}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                {getObjectTypeIcon(area.object_type || 'TABLE')}
                                <span className="font-semibold text-sm truncate">{area.name}</span>
                              </div>
                              <div className="text-xs text-text-muted">
                                {area.floor?.name || 'No floor'}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}
          </div>
        ) : (
          /* ====== FLOOR PLAN VIEW ====== */
          <div className="relative">
            {/* Floor Plan Controls */}
            <div className="absolute top-2 right-2 z-10 flex items-center gap-1 bg-white/90 dark:bg-gray-900/90 rounded-lg shadow-md p-1">
              <button onClick={handleZoomOut} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded" title="Zoom Out">
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-medium px-2 min-w-[3rem] text-center">{Math.round(zoom * 100)}%</span>
              <button onClick={handleZoomIn} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded" title="Zoom In">
                <ZoomIn className="w-4 h-4" />
              </button>
              <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-1" />
              <button onClick={handleFitToScreen} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded" title="Fit to Screen">
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>

            {/* Instructions */}
            <div className="absolute top-2 left-2 z-10 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-lg text-xs flex items-center gap-2">
              <Info className="w-3.5 h-3.5" />
              <span>{selectedAreaId ? 'Click a unit to select it' : 'Select an area first, then click a unit'}</span>
            </div>

            {/* Canvas */}
            {(areasLoading || (selectedAreaId && unitsLoading)) ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : !selectedAreaId ? (
              <div className="flex flex-col items-center justify-center h-64 text-text-muted">
                <Layers className="w-12 h-12 mb-3 opacity-50" />
                <p className="font-medium">Select an area to view floor plan</p>
                <p className="text-sm mt-1">Choose an area from the list view first</p>
                <button
                  onClick={() => setStationViewMode('list')}
                  className="mt-3 px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90"
                >
                  Switch to List View
                </button>
              </div>
            ) : !hasLayoutData ? (
              <div className="flex flex-col items-center justify-center h-64 text-text-muted">
                <Map className="w-12 h-12 mb-3 opacity-50" />
                <p className="font-medium">No layout configured for this area</p>
                <p className="text-sm mt-1">Go to Catalog → Stations Config → Layout Editor to design your floor plan</p>
                <button
                  onClick={() => setStationViewMode('list')}
                  className="mt-3 px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90"
                >
                  Use List View Instead
                </button>
              </div>
            ) : (
              <div
                ref={canvasRef}
                className="h-64 overflow-hidden cursor-grab active:cursor-grabbing bg-gray-50 dark:bg-gray-900/50"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              >
                <div
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px)`,
                    width: MIN_CANVAS_WIDTH,
                    height: MIN_CANVAS_HEIGHT,
                    position: 'relative',
                  }}
                >
                  {/* Grid Background */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30">
                    <defs>
                      <pattern id="floorGrid" width={GRID_SIZE * zoom} height={GRID_SIZE * zoom} patternUnits="userSpaceOnUse">
                        <path d={`M ${GRID_SIZE * zoom} 0 L 0 0 0 ${GRID_SIZE * zoom}`} fill="none" stroke="currentColor" strokeWidth="0.5" className="text-gray-400" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#floorGrid)" />
                  </svg>

                  {/* Units on Floor Plan */}
                  {units.map((unit: Station) => {
                    const isUnitSelected = selectedUnit?.id === unit.id;
                    const status = statuses.find((s: StationStatus) => s.id === unit.status_id);
                    const statusColor = status?.is_available ? '#22c55e' : status?.is_occupied ? '#ef4444' : '#f59e0b';
                    return (
                      <FloorPlanStation
                        key={unit.id}
                        station={unit}
                        zoom={zoom}
                        isSelected={isUnitSelected}
                        statusColor={statusColor}
                        onClick={() => handleUnitClick(unit)}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Units Panel (when area is selected in floor view) */}
            {selectedAreaId && stationViewMode === 'floor' && units.length > 0 && (
              <div className="border-t border-border p-3 bg-gray-50 dark:bg-gray-900/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{getAreaName(selectedAreaId)} - Select Unit</span>
                  <span className="text-xs text-text-muted">{units.length} units</span>
                </div>
                {unitsLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {units.map((unit: Station) => {
                      const status = statuses.find((s: StationStatus) => s.id === unit.status_id);
                      const isSelected = selectedUnit?.id === unit.id;
                      return (
                        <button
                          key={unit.id}
                          onClick={() => handleUnitClick(unit)}
                          className={cn(
                            'px-2 py-1 text-xs rounded border transition-all',
                            isSelected
                              ? 'border-primary bg-primary/10 text-primary font-medium'
                              : 'border-border hover:border-primary/50 bg-background'
                          )}
                        >
                          {unit.label}
                          {status && (
                            <span className={cn('ml-1 w-2 h-2 rounded-full inline-block', getStatusColorClass(status))} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ====== BOTTOM: ITEMS + CART (Side by Side) ====== */}
      <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0">
        {/* ====== ITEMS PANEL ====== */}
        <div className="flex-1 flex flex-col min-h-0 bg-surface rounded-xl border border-border overflow-hidden">
          {/* Header with Mode Toggle */}
          <div className="p-3 border-b border-border flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm">
                {itemMode === 'products' ? '🛒 Add Products' : '📋 Add Services'}
              </h3>
              {!selectedUnit && (
                <span className="text-xs text-amber-600 bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 rounded">
                  Select a unit first ↑
                </span>
              )}
            </div>
            <div className="flex rounded-lg border border-border overflow-hidden">
              <button
                onClick={() => { setItemMode('products'); setSelectedCategoryId(null); }}
                className={cn(
                  'px-3 py-1.5 text-sm font-medium flex items-center gap-1.5 transition-colors',
                  itemMode === 'products' ? 'bg-primary text-white' : 'bg-background hover:bg-muted'
                )}
              >
                <Package className="h-3.5 w-3.5" />
                Products
              </button>
              <button
                onClick={() => { setItemMode('services'); setSelectedCategoryId(null); }}
                className={cn(
                  'px-3 py-1.5 text-sm font-medium flex items-center gap-1.5 transition-colors',
                  itemMode === 'services' ? 'bg-primary text-white' : 'bg-background hover:bg-muted'
                )}
              >
                <Briefcase className="h-3.5 w-3.5" />
                Services
              </button>
            </div>
          </div>

          {/* Search + Categories */}
          <div className="p-3 border-b border-border shrink-0 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                type="text"
                placeholder="Search items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto">
              <button
                onClick={() => setSelectedCategoryId(null)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
                  !selectedCategoryId ? 'bg-primary text-white' : 'bg-muted text-text-muted hover:bg-muted/80'
                )}
              >
                All
              </button>
              {currentCategories.map((cat: any) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
                    selectedCategoryId === cat.id ? 'bg-primary text-white' : 'bg-muted text-text-muted hover:bg-muted/80'
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Items Grid */}
          <div className="flex-1 overflow-y-auto p-3">
            {isItemsLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-text-muted">
                <Package className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-sm">No items found</p>
                <p className="text-xs mt-1">Add items in Catalog → {itemMode === 'products' ? 'Products' : 'Services'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
                {filteredItems.map((item: any) => (
                  <button
                    key={item.id}
                    onClick={() => addToCart(item, itemMode === 'products' ? 'order' : 'service')}
                    disabled={!selectedUnit}
                    className={cn(
                      'flex flex-col p-3 rounded-xl border border-border bg-background transition-all text-left group',
                      selectedUnit
                        ? 'hover:border-primary hover:shadow-md cursor-pointer'
                        : 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    {item.image_url ? (
                      <div className="w-full aspect-square rounded-lg bg-muted mb-2 overflow-hidden">
                        <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="w-full aspect-square rounded-lg bg-muted mb-2 flex items-center justify-center">
                        {itemMode === 'products' ? (
                          <Package className="h-8 w-8 text-text-muted/50" />
                        ) : (
                          <Briefcase className="h-8 w-8 text-text-muted/50" />
                        )}
                      </div>
                    )}
                    <p className="text-sm font-medium line-clamp-2 mb-1 group-hover:text-primary transition-colors">
                      {item.name}
                    </p>
                    <p className="text-sm font-semibold text-primary">
                      {formatCurrency(item.base_price || item.price || 0)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ====== CART PANEL ====== */}
        <div className="w-full lg:w-80 xl:w-96 flex flex-col bg-surface rounded-xl border border-border overflow-hidden shrink-0">
          {/* Header */}
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary" />
              <span className="font-semibold">
                {selectedUnit ? `🎯 ${selectedUnit.label}` : 'Cart'}
              </span>
              {cart.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-primary text-white text-xs">
                  {cartItemCount}
                </span>
              )}
            </div>
            {cart.length > 0 && (
              <button onClick={clearCart} className="text-sm text-red-500 hover:text-red-600">
                Clear
              </button>
            )}
          </div>

          {/* Selected Unit Info */}
          {selectedUnit && (
            <div className="p-3 border-b border-border bg-primary/5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{selectedUnit.label}</p>
                  <p className="text-xs text-text-muted">
                    {getAreaName(selectedUnit.area_id)}
                    {selectedUnit.capacity && ` • Capacity: ${selectedUnit.capacity}`}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedUnit(null)}
                  className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                  title="Deselect unit"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {!selectedUnit ? (
              <div className="flex flex-col items-center justify-center h-32 text-text-muted">
                <MapPin className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-sm font-medium">No unit selected</p>
                <p className="text-xs text-center mt-1">
                  Select a unit from the {stationViewMode === 'floor' ? 'floor plan' : 'list'} above
                </p>
              </div>
            ) : cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-text-muted">
                <ShoppingCart className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-sm">Cart is empty</p>
                <p className="text-xs">Tap products or services to add</p>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <p className="text-xs text-text-muted">
                      {formatCurrency(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateQuantity(item.id, -1)}
                      className="p-1 rounded bg-background border border-border hover:bg-muted"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      className="p-1 rounded bg-background border border-border hover:bg-muted"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="p-1 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Summary & Actions */}
          {cart.length > 0 && selectedUnit && (
            <div className="border-t border-border p-4 space-y-3">
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(cartTotal)}</span>
              </div>
              <button
                className="w-full flex items-center justify-center gap-2 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors"
                onClick={() => {
                  // TODO: Integrate with billing/order creation
                  alert(`Place order for ${selectedUnit.label}\n\nItems:\n${cart.map(c => `- ${c.name} x${c.quantity}`).join('\n')}\n\nTotal: ${formatCurrency(cartTotal)}`);
                }}
              >
                <Receipt className="h-4 w-4" />
                Place Order
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
