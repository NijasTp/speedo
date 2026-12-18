import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { tripService } from '../services/tripService';
import { MapView } from '../components/MapView';
import { StatsPanel } from '../components/StatsPanel';
import { UploadModal } from '../components/UploadModal';
import { TripFiltersBar } from '../components/TripFiltersBar';
import type { Trip } from '../types';
import {
  DEFAULT_TRIP_FILTERS,
  applyTripFilters,
  formatDurationCompact,
  getTripMetrics,
  type QuickFilter,
  type TripFilterState,
  type TripMetrics,
  type TripSortOption,
} from '../utils/tripFilters';

const QUICK_FILTER_BADGE: Partial<Record<QuickFilter, string>> = {
  shortest: 'Shortest',
  longest: 'Longest',
  fastest: 'Fastest',
  slowest: 'Slowest',
};

const QUICK_FILTER_SORT: Partial<Record<QuickFilter, TripSortOption>> = {
  overspeed: 'overspeed_desc',
  high_idling: 'idling_desc',
  has_stops: 'stoppage_desc',
  shortest: 'distance_asc',
  longest: 'distance_desc',
  fastest: 'max_speed_desc',
  slowest: 'avg_speed_desc',
};

export const DashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripIds, setSelectedTripIds] = useState<string[]>([]);
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TripFilterState>(DEFAULT_TRIP_FILTERS);

  const fetchTrips = async () => {
    try {
      const data = await tripService.getTrips();
      setTrips(data);
      
      if (data.length > 0 && selectedTripIds.length === 0) {
        const firstTrip = data[0];
        setSelectedTripIds([firstTrip.id]);
        setActiveTripId(firstTrip.id);
      }
    } catch {
      // Suppress logs and show elegant states
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const metricsMap = useMemo(() => {
    const map = new Map<string, TripMetrics>();
    for (const trip of trips) {
      map.set(trip.id, getTripMetrics(trip));
    }
    return map;
  }, [trips]);

  const filteredTrips = useMemo(
    () => applyTripFilters(trips, metricsMap, filters),
    [trips, metricsMap, filters]
  );

  const handleQuickFilterClick = (quickFilter: QuickFilter) => {
    const nextQuickFilter = filters.quickFilter === quickFilter && quickFilter !== 'all' ? 'all' : quickFilter;
    const nextSortBy: TripSortOption =
      nextQuickFilter === 'all' ? 'newest' : (QUICK_FILTER_SORT[nextQuickFilter] ?? filters.sortBy);
    const nextFilters: TripFilterState = {
      ...filters,
      quickFilter: nextQuickFilter,
      sortBy: nextSortBy,
    };
    setFilters(nextFilters);

    // Automatically spotlight the winner when picking a single-result smart filter
    if (
      nextQuickFilter === 'shortest' ||
      nextQuickFilter === 'longest' ||
      nextQuickFilter === 'fastest' ||
      nextQuickFilter === 'slowest'
    ) {
      const matches = applyTripFilters(trips, metricsMap, nextFilters);
      if (matches.length > 0) {
        setSelectedTripIds([matches[0].id]);
        setActiveTripId(matches[0].id);
      }
    }
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_TRIP_FILTERS);
  };

  const handleSelectVisible = () => {
    if (filteredTrips.length === 0) return;
    const visibleIds = filteredTrips.map((t) => t.id);
    setSelectedTripIds(visibleIds);
    setActiveTripId(visibleIds[0]);
  };

  const handleUploadSuccess = (newTrip: Trip) => {
    setTrips(prev => [newTrip, ...prev]);
    setSelectedTripIds(prev => [...prev, newTrip.id]);
    setActiveTripId(newTrip.id);
  };

  const handleDeleteSuccess = (deletedId: string) => {
    setTrips(prev => prev.filter(t => t.id !== deletedId));
    setSelectedTripIds(prev => prev.filter(id => id !== deletedId));
    if (activeTripId === deletedId) {
      const remainingSelected = selectedTripIds.filter(id => id !== deletedId);
      setActiveTripId(remainingSelected.length > 0 ? remainingSelected[0] : null);
    }
  };

  const handleTripCheckboxToggle = (tripId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setSelectedTripIds(prev => {
      const isSelected = prev.includes(tripId);
      let updated: string[];
      if (isSelected) {
        updated = prev.filter(id => id !== tripId);
      } else {
        updated = [...prev, tripId];
      }

      if (updated.length === 0) {
        setActiveTripId(null);
      } else if (activeTripId === tripId && isSelected) {
        setActiveTripId(updated[0]);
      } else if (!isSelected) {
        setActiveTripId(tripId);
      }

      return updated;
    });
  };

  const handleTripRowClick = (tripId: string) => {
    if (!selectedTripIds.includes(tripId)) {
      setSelectedTripIds(prev => [...prev, tripId]);
    }
    setActiveTripId(tripId);
  };

  const activeTrip = trips.find(t => t.id === activeTripId);
  const selectedTrips = trips.filter(t => selectedTripIds.includes(t.id));
  const highlightBadge = QUICK_FILTER_BADGE[filters.quickFilter];

  return (
    <div className="dashboard-container">
      {/* Sidebar Panel */}
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="logo-container">
            <span style={{ fontSize: '1.8rem' }}>⚡</span>
            <span className="logo-text">SPEEDO</span>
          </div>
          {user && <span className="user-badge">{user.name.split(' ')[0]}</span>}
        </div>

        <button 
          className="btn-upload-trigger" 
          onClick={() => setIsUploadOpen(true)}
        >
          + Upload GPS Data
        </button>

        {trips.length > 0 && (
          <TripFiltersBar
            filters={filters}
            onChange={setFilters}
            onQuickFilterClick={handleQuickFilterClick}
            onReset={handleResetFilters}
          />
        )}

        <div className="trip-list-container">
          <div className="trip-list-header">
            <span className="trip-list-title">
              {filteredTrips.length !== trips.length
                ? `My Trips (${filteredTrips.length} of ${trips.length})`
                : `My Trips (${trips.length})`}
            </span>
            {filteredTrips.length > 1 && (
              <button
                type="button"
                className="trip-list-action"
                onClick={handleSelectVisible}
                title="Select all visible trips on the map"
              >
                Select all
              </button>
            )}
          </div>
          {loading ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', marginTop: '20px' }}>Loading trips...</div>
          ) : trips.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', marginTop: '20px', padding: '0 10px' }}>
              No trips uploaded yet. Upload a CSV to get started!
            </div>
          ) : filteredTrips.length === 0 ? (
            <div className="trip-empty-filter">
              <div>No trips match your current filters.</div>
              <button type="button" className="filter-reset-link" onClick={handleResetFilters}>
                Clear filters
              </button>
            </div>
          ) : (
            filteredTrips.map((trip) => {
              const isSelected = selectedTripIds.includes(trip.id);
              const isActive = activeTripId === trip.id;
              const metrics = metricsMap.get(trip.id);
              
              return (
                <div 
                  key={trip.id} 
                  className={`trip-item ${isActive ? 'selected' : ''}`}
                  onClick={() => handleTripRowClick(trip.id)}
                >
                  <input 
                    type="checkbox" 
                    className="trip-checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    onClick={(e) => handleTripCheckboxToggle(trip.id, e)}
                  />
                  <div className="trip-item-info">
                    <div className="trip-item-top">
                      <div className="trip-item-name" title={trip.name}>{trip.name}</div>
                      {highlightBadge && (
                        <span className="trip-badge highlight">{highlightBadge}</span>
                      )}
                    </div>
                    <div className="trip-item-date">
                      {metrics ? metrics.effectiveDate.toLocaleDateString() : new Date(trip.uploadDate).toLocaleDateString()}
                      {' '}&bull; {trip.summary.totalDistance.toFixed(1)} km
                      {' '}&bull; {formatDurationCompact(trip.summary.totalDuration)}
                    </div>
                    {metrics && (
                      <div className="trip-item-badges">
                        {metrics.maxSpeed > 0 && (
                          <span className="trip-badge speed" title="Top speed">
                            Max {metrics.maxSpeed.toFixed(0)} km/h
                          </span>
                        )}
                        {metrics.hasOverspeed && (
                          <span className="trip-badge overspeed" title={`${metrics.overspeedCount} overspeed points (> 60 km/h)`}>
                            Overspeed ({metrics.overspeedCount})
                          </span>
                        )}
                        {trip.summary.stoppageDuration > 0 && (
                          <span className="trip-badge stoppage" title="Stoppage time">
                            Stop {formatDurationCompact(trip.summary.stoppageDuration)}
                          </span>
                        )}
                        {trip.summary.idlingDuration > 0 && (
                          <span className="trip-badge idling" title="Idling time">
                            Idle {formatDurationCompact(trip.summary.idlingDuration)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="sidebar-footer">
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '180px' }}>
            {user?.email}
          </span>
          <a href="#" className="logout-link" onClick={(e) => { e.preventDefault(); logout(); }}>
            Sign Out
          </a>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="main-workspace">
        {selectedTrips.length === 0 ? (
          <div className="dashboard-empty">
            <div className="empty-icon">🗺️</div>
            <h2 className="empty-title">No Trips Selected</h2>
            <p>Select one or more trips from the sidebar list, or upload a new GPS CSV file to compute speeds and map out details.</p>
          </div>
        ) : (
          <>
            <MapView 
              selectedTrips={selectedTrips} 
              activeTripId={activeTripId} 
            />

            {selectedTrips.length > 1 && (
              <div className="tabs-container">
                <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 'bold', marginRight: '8px' }}>
                  Viewing Details:
                </span>
                {selectedTrips.map((trip) => (
                  <button
                    key={trip.id}
                    className={`tab-button ${trip.id === activeTripId ? 'active' : ''}`}
                    onClick={() => setActiveTripId(trip.id)}
                  >
                    {trip.name}
                  </button>
                ))}
              </div>
            )}

            {activeTrip && (
              <StatsPanel 
                trip={activeTrip} 
                onDeleteSuccess={handleDeleteSuccess} 
              />
            )}
          </>
        )}
      </div>

      {isUploadOpen && (
        <UploadModal 
          onClose={() => setIsUploadOpen(false)} 
          onUploadSuccess={handleUploadSuccess}
        />
      )}
    </div>
  );
};
