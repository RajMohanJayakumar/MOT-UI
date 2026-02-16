'use client';

/**
 * StationManagement Component for Admin
 * Allows admins to manage stations for any business/branch
 */

import { useState, useMemo } from 'react';
import { Building2, MapPin, Layers, ChevronDown, RefreshCw } from 'lucide-react';
import { cn } from '@mot/ui';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { enhancedBranchService, stationService } from '@mot/api-client';
import { StationLayoutEditor } from '@mot/station-layout';
import type { Station, StationArea, CreateStationRequest, UpdateStationRequest } from '@mot/types';

interface StationManagementProps {
  businessId: number;
  businessName?: string;
}

export function StationManagement({ businessId, businessName }: StationManagementProps) {
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  // Fetch branches for the business
  const { data: branchesResponse, isLoading: branchesLoading } = useQuery({
    queryKey: ['admin-branches', businessId],
    queryFn: () => enhancedBranchService.getBranches(businessId),
    enabled: !!businessId,
  });
  const branches = branchesResponse?.data || [];

  // Fetch stations for selected branch
  const { data: stations, isLoading: stationsLoading, refetch: refetchStations } = useQuery({
    queryKey: ['admin-stations', businessId, selectedBranchId],
    queryFn: () => stationService.getStations(businessId, selectedBranchId!),
    enabled: !!selectedBranchId,
  });

  // Fetch areas for selected branch
  const { data: areas, isLoading: areasLoading } = useQuery({
    queryKey: ['admin-areas', selectedBranchId],
    queryFn: () => stationService.getAreas(selectedBranchId!),
    enabled: !!selectedBranchId,
  });

  // Mutations
  const createStation = useMutation({
    mutationFn: (data: CreateStationRequest) => stationService.createStation(businessId, selectedBranchId!, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-stations', businessId, selectedBranchId] }),
  });
  const updateStation = useMutation({
    mutationFn: ({ stationId, data }: { stationId: number; data: UpdateStationRequest }) =>
      stationService.updateStation(businessId, selectedBranchId!, stationId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-stations', businessId, selectedBranchId] }),
  });
  const deleteStation = useMutation({
    mutationFn: (stationId: number) => stationService.deleteStation(businessId, selectedBranchId!, stationId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-stations', businessId, selectedBranchId] }),
  });

  // Filter stations by area if selected
  const filteredStations = useMemo(() => {
    if (!stations) return [];
    if (!selectedAreaId) return stations;
    return stations.filter((s: Station) => s.area_id === selectedAreaId);
  }, [stations, selectedAreaId]);

  // Handlers
  const handleStationCreate = async (stationData: Partial<Station>): Promise<Station> => {
    if (!selectedBranchId) throw new Error('No branch selected');
    const result = await createStation.mutateAsync(stationData as CreateStationRequest);
    await refetchStations();
    return result;
  };

  const handleStationUpdate = async (id: number, updates: Partial<Station>): Promise<Station> => {
    if (!selectedBranchId) throw new Error('No branch selected');
    const result = await updateStation.mutateAsync({
      stationId: id,
      data: updates as UpdateStationRequest,
    });
    await refetchStations();
    return result;
  };

  const handleStationDelete = async (id: number): Promise<void> => {
    if (!selectedBranchId) throw new Error('No branch selected');
    await deleteStation.mutateAsync(id);
    await refetchStations();
  };

  const isLoading = branchesLoading || stationsLoading || areasLoading;

  return (
    <div className="flex flex-col h-full">
      {/* Header with selectors */}
      <div className="flex flex-wrap items-center gap-4 p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-gray-500" />
          <span className="font-medium text-gray-900 dark:text-white">
            {businessName || `Business #${businessId}`}
          </span>
        </div>

        {/* Branch Selector */}
        <div className="relative">
          <select
            value={selectedBranchId || ''}
            onChange={(e) => {
              setSelectedBranchId(e.target.value ? Number(e.target.value) : null);
              setSelectedAreaId(null);
            }}
            className={cn(
              'appearance-none pl-10 pr-8 py-2 rounded-lg border border-gray-300 dark:border-gray-600',
              'bg-white dark:bg-gray-700 text-gray-900 dark:text-white',
              'focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
              'min-w-[200px]'
            )}
            disabled={branchesLoading}
          >
            <option value="">Select Branch</option>
            {branches?.map((branch: any) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        </div>

        {/* Area Selector */}
        {selectedBranchId && (
          <div className="relative">
            <select
              value={selectedAreaId || ''}
              onChange={(e) => setSelectedAreaId(e.target.value ? Number(e.target.value) : null)}
              className={cn(
                'appearance-none pl-10 pr-8 py-2 rounded-lg border border-gray-300 dark:border-gray-600',
                'bg-white dark:bg-gray-700 text-gray-900 dark:text-white',
                'focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                'min-w-[180px]'
              )}
              disabled={areasLoading}
            >
              <option value="">All Areas</option>
              {areas?.map((area: StationArea) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </select>
            <Layers className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          </div>
        )}

        {/* Refresh button */}
        {selectedBranchId && (
          <button
            onClick={() => refetchStations()}
            disabled={isLoading}
            className={cn(
              'p-2 rounded-lg border border-gray-300 dark:border-gray-600',
              'hover:bg-gray-100 dark:hover:bg-gray-700',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
            title="Refresh stations"
          >
            <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
          </button>
        )}

        {/* Station count */}
        {selectedBranchId && !stationsLoading && (
          <span className="text-sm text-gray-500">
            {filteredStations.length} station{filteredStations.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0">
        {!selectedBranchId ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <MapPin className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-lg font-medium">Select a branch</p>
            <p className="text-sm">Choose a branch to manage its stations</p>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center h-full">
            <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        ) : (
          <StationLayoutEditor
            branchId={selectedBranchId}
            areaId={selectedAreaId || undefined}
            stations={filteredStations}
            areas={areas || []}
            mode="edit"
            onStationCreate={handleStationCreate}
            onStationUpdate={handleStationUpdate}
            onStationDelete={handleStationDelete}
            className="h-full"
          />
        )}
      </div>
    </div>
  );
}

export default StationManagement;

