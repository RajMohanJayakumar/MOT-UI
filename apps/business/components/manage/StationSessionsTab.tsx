'use client';

import { useState, useMemo, memo } from 'react';
import { useAuth } from '@mot/auth';
import {
  useStationSessions,
  useStartSession,
  useEndSession,
  useStationGroupsBoard,
  useSeatsForGroup,
} from '../../hooks/useStations';
import type { Station, CreateStationSessionRequest, StationGroup } from '@mot/types';
import {
  Play,
  Square,
  Clock,
  Users,
  AlertCircle,
  Loader2,
  ChevronRight,
  MessageSquare,
  History,
  Plus,
  X,
} from 'lucide-react';
import { cn } from '@mot/ui';

interface StationSessionsTabProps {
  branchId?: number;
}

export function StationSessionsTab({ branchId }: StationSessionsTabProps) {
  const { businessId, activeBranchId } = useAuth();
  const effectiveBranchId = branchId || activeBranchId || 0;

  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<StationGroup | null>(null);
  const [showStartModal, setShowStartModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // Queries - use hierarchy-aware hooks
  const { data: groupsBoardData, isLoading } = useStationGroupsBoard(
    businessId || 0,
    effectiveBranchId,
    { enabled: !!businessId && !!effectiveBranchId }
  );

  // Seats for selected group (drill-down)
  const { data: seatsData, isLoading: seatsLoading } = useSeatsForGroup(
    selectedGroup?.id || 0,
    { enabled: !!selectedGroup }
  );

  // Normalize data
  const groups = groupsBoardData?.groups || [];
  const seats = seatsData || [];

  const startSessionMutation = useStartSession();
  const endSessionMutation = useEndSession();

  // Group summary stats
  const groupSummary = useMemo(() => {
    let activeGroups = 0;
    let totalActiveSessions = 0;
    let totalGuests = 0;
    groups.forEach((group) => {
      if (group.occupied_seats > 0) {
        activeGroups++;
        totalActiveSessions += group.occupied_seats;
      }
      // Note: guest count would need to be aggregated from sessions
    });
    return { activeGroups, totalActiveSessions, totalGuests, totalGroups: groups.length };
  }, [groups]);

  // Seats grouped by session status
  const { activeSeats, inactiveSeats } = useMemo(() => {
    const active: Station[] = [];
    const inactive: Station[] = [];
    seats.forEach((seat) => {
      if (seat.active_session) {
        active.push(seat);
      } else {
        inactive.push(seat);
      }
    });
    return { activeSeats: active, inactiveSeats: inactive };
  }, [seats]);

  // Handle group click (drill-down)
  const handleGroupClick = (group: StationGroup) => {
    if (selectedGroup?.id === group.id) {
      setSelectedGroup(null);
      setSelectedStation(null);
    } else {
      setSelectedGroup(group);
      setSelectedStation(null);
    }
  };

  // Handle back to groups
  const handleBackToGroups = () => {
    setSelectedGroup(null);
    setSelectedStation(null);
  };

  const handleStartSession = async (data: CreateStationSessionRequest) => {
    if (!businessId || !effectiveBranchId || !selectedStation) return;
    await startSessionMutation.mutateAsync({
      businessId,
      branchId: effectiveBranchId,
      stationId: selectedStation.id,
      data,
    });
    setShowStartModal(false);
    setSelectedStation(null);
  };

  const handleEndSession = async (station: Station) => {
    if (!businessId || !effectiveBranchId || !station.active_session) return;
    await endSessionMutation.mutateAsync({
      businessId,
      branchId: effectiveBranchId,
      stationId: station.id,
      sessionId: station.active_session.id,
    });
  };

  if (!businessId || !effectiveBranchId) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <AlertCircle className="w-12 h-12 text-amber-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Branch Required</h3>
        <p className="text-sm text-gray-500">Please select a branch to manage sessions.</p>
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
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Session Management</h2>
        <p className="text-sm text-gray-500">Start and end sessions for stations</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4">
          <div className="flex items-center gap-2 text-green-600 mb-1">
            <Play className="w-4 h-4 fill-current" />
            <span className="text-sm font-medium">Active Groups</span>
          </div>
          <p className="text-2xl font-bold text-green-700 dark:text-green-400">{groupSummary.activeGroups}</p>
        </div>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 mb-1">
            <Square className="w-4 h-4" />
            <span className="text-sm font-medium">Active Sessions</span>
          </div>
          <p className="text-2xl font-bold text-gray-700 dark:text-gray-300">{groupSummary.totalActiveSessions}</p>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4">
          <div className="flex items-center gap-2 text-blue-600 mb-1">
            <Users className="w-4 h-4" />
            <span className="text-sm font-medium">Total Guests</span>
          </div>
          <p className="text-2xl font-bold text-blue-700 dark:text-blue-400">
            {activeSeats.reduce((sum, s) => sum + (s.active_session?.guest_count || 0), 0)}
          </p>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-4">
          <div className="flex items-center gap-2 text-purple-600 mb-1">
            <Clock className="w-4 h-4" />
            <span className="text-sm font-medium">Total Groups</span>
          </div>
          <p className="text-2xl font-bold text-purple-700 dark:text-purple-400">{groupSummary.totalGroups}</p>
        </div>
      </div>

      {/* Selected Group Header */}
      {selectedGroup && (
        <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <button
            onClick={handleBackToGroups}
            className="px-2 py-1 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 border border-blue-300 dark:border-blue-600 rounded-lg transition-colors"
          >
            ← Back
          </button>
          <div>
            <span className="font-medium text-blue-900 dark:text-blue-100">{selectedGroup.label}</span>
            <span className="ml-2 text-sm text-blue-600 dark:text-blue-400">
              {activeSeats.length} active / {seats.length} total seats
            </span>
          </div>
        </div>
      )}

      {/* Content: Groups or Seats */}
      {selectedGroup ? (
        /* Seats within selected group */
        seatsLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          </div>
        ) : (
          <>
            {/* Active Sessions in Group */}
            {activeSeats.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                  <Play className="w-4 h-4 text-green-500 fill-current" />
                  Active Sessions ({activeSeats.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {activeSeats.map((seat) => (
                    <ActiveSessionCard
                      key={seat.id}
                      station={seat}
                      onEnd={() => handleEndSession(seat)}
                      onViewHistory={() => { setSelectedStation(seat); setShowHistoryModal(true); }}
                      isEnding={endSessionMutation.isPending}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Available Seats in Group */}
            {inactiveSeats.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                  <Square className="w-4 h-4 text-gray-400" />
                  Available Seats ({inactiveSeats.length})
                </h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                  {inactiveSeats.map((seat) => (
                    <button
                      key={seat.id}
                      onClick={() => { setSelectedStation(seat); setShowStartModal(true); }}
                      className="p-3 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all text-center group"
                    >
                      <div className="w-8 h-8 mx-auto mb-1 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center group-hover:bg-primary-100 dark:group-hover:bg-primary-900/30 transition-colors">
                        <Plus className="w-4 h-4 text-gray-400 group-hover:text-primary-500" />
                      </div>
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">{seat.label}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )
      ) : (
        /* Station Groups */
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4 text-primary-500" />
            Station Groups ({groups.length})
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {groups.map((group) => (
              <SessionGroupCard
                key={group.id}
                group={group}
                onClick={() => handleGroupClick(group)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Start Session Modal */}
      {showStartModal && selectedStation && (
        <StartSessionModal
          station={selectedStation}
          onClose={() => { setShowStartModal(false); setSelectedStation(null); }}
          onSubmit={handleStartSession}
          isLoading={startSessionMutation.isPending}
        />
      )}

      {/* Session History Modal */}
      {showHistoryModal && selectedStation && (
        <SessionHistoryModal
          station={selectedStation}
          businessId={businessId}
          branchId={effectiveBranchId}
          onClose={() => { setShowHistoryModal(false); setSelectedStation(null); }}
        />
      )}
    </div>
  );
}


// ============================================
// Active Session Card
// ============================================

interface ActiveSessionCardProps {
  station: Station;
  onEnd: () => void;
  onViewHistory: () => void;
  isEnding: boolean;
}

const ActiveSessionCard = memo(function ActiveSessionCard({ station, onEnd, onViewHistory, isEnding }: ActiveSessionCardProps) {
  const session = station.active_session;
  if (!session) return null;

  const startTime = new Date(session.started_at);
  const duration = Math.floor((Date.now() - startTime.getTime()) / 1000 / 60);
  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
            <Play className="w-5 h-5 text-green-600 fill-current" />
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 dark:text-white">{station.label}</h4>
            <p className="text-xs text-gray-500">Started {startTime.toLocaleTimeString()}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {hours > 0 ? `${hours}h ` : ''}{minutes}m
          </p>
          <p className="text-xs text-gray-500">Duration</p>
        </div>
      </div>

      {/* Session Info */}
      <div className="flex items-center gap-4 mb-4 text-sm text-gray-600 dark:text-gray-400">
        {session.guest_count && (
          <div className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            <span>{session.guest_count} guests</span>
          </div>
        )}
        {session.notes && (
          <div className="flex items-center gap-1">
            <MessageSquare className="w-4 h-4" />
            <span className="truncate max-w-[100px]">{session.notes}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={onEnd}
          disabled={isEnding}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 text-sm font-medium"
        >
          <Square className="w-4 h-4" />
          End Session
        </button>
        <button
          onClick={onViewHistory}
          className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
        >
          <History className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
});

// ============================================
// Start Session Modal
// ============================================

interface StartSessionModalProps {
  station: Station;
  onClose: () => void;
  onSubmit: (_data: CreateStationSessionRequest) => void;
  isLoading: boolean;
}

const StartSessionModal = memo(function StartSessionModal({ station, onClose, onSubmit, isLoading }: StartSessionModalProps) {
  const [guestCount, setGuestCount] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ guest_count: guestCount, notes: notes || undefined });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-md mx-4">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Start Session - {station.label}
            </h3>
            <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Number of Guests
              </label>
              <input
                type="number"
                value={guestCount || ''}
                onChange={(e) => setGuestCount(e.target.value ? parseInt(e.target.value) : undefined)}
                placeholder="e.g., 4"
                min="1"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Notes (optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special notes..."
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary-500 resize-none"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-current" />
                {isLoading ? 'Starting...' : 'Start Session'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
});


// ============================================
// Session History Modal
// ============================================

interface SessionHistoryModalProps {
  station: Station;
  businessId: number;
  branchId: number;
  onClose: () => void;
}

const SessionHistoryModal = memo(function SessionHistoryModal({ station, businessId, branchId, onClose }: SessionHistoryModalProps) {
  const { data: sessions = [], isLoading } = useStationSessions(
    businessId,
    branchId,
    station.id,
    { enabled: true }
  );

  const formatDuration = (start: string, end?: string) => {
    const startTime = new Date(start);
    const endTime = end ? new Date(end) : new Date();
    const duration = Math.floor((endTime.getTime() - startTime.getTime()) / 1000 / 60);
    const hours = Math.floor(duration / 60);
    const minutes = duration % 60;
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[80vh] flex flex-col">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Session History - {station.label}
            </h3>
            <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <History className="w-10 h-10 mx-auto mb-2 text-gray-400" />
              <p>No session history</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className={cn(
                    'p-4 rounded-lg border',
                    session.status === 'active'
                      ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20'
                      : 'border-gray-200 dark:border-gray-700'
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {session.status === 'active' ? (
                        <Play className="w-4 h-4 text-green-500 fill-current" />
                      ) : (
                        <Square className="w-4 h-4 text-gray-400" />
                      )}
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {new Date(session.started_at).toLocaleDateString()}
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">
                      {formatDuration(session.started_at, session.ended_at)}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 space-y-1">
                    <p>Started: {new Date(session.started_at).toLocaleTimeString()}</p>
                    {session.ended_at && (
                      <p>Ended: {new Date(session.ended_at).toLocaleTimeString()}</p>
                    )}
                    {session.guest_count && <p>Guests: {session.guest_count}</p>}
                    {session.notes && <p className="italic">&ldquo;{session.notes}&rdquo;</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
});


// ============================================
// Session Group Card
// ============================================

interface SessionGroupCardProps {
  group: StationGroup;
  onClick: () => void;
}

const SessionGroupCard = memo(function SessionGroupCard({ group, onClick }: SessionGroupCardProps) {
  const occupancyPercent = group.total_seats > 0 ? Math.round((group.occupied_seats / group.total_seats) * 100) : 0;
  const hasActiveSessions = group.occupied_seats > 0;

  return (
    <button
      onClick={onClick}
      className={cn(
        'relative p-4 rounded-xl border-2 transition-all text-left',
        hasActiveSessions
          ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20'
          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
      )}
    >
      {/* Active indicator */}
      {hasActiveSessions && (
        <div className="absolute top-2 right-2">
          <Play className="w-4 h-4 text-green-500 fill-current" />
        </div>
      )}

      {/* Group Label */}
      <div className="text-lg font-bold text-gray-900 dark:text-white mb-1">
        {group.label}
      </div>

      {/* Kind */}
      <div className="text-xs text-gray-500 dark:text-gray-400 mb-3 capitalize">
        {group.kind}
      </div>

      {/* Occupancy Bar */}
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-2">
        <div
          className={cn(
            'h-2 rounded-full transition-all',
            hasActiveSessions ? 'bg-green-500' : 'bg-gray-300'
          )}
          style={{ width: `${occupancyPercent}%` }}
        />
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
        <span className="flex items-center gap-1">
          <Users className="w-3 h-3" />
          {group.occupied_seats}/{group.total_seats} active
        </span>
        <ChevronRight className="w-4 h-4" />
      </div>
    </button>
  );
});