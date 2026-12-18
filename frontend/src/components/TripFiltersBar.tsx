import React, { useState } from 'react';
import {
  countActiveFilters,
  hasAnyFilterOrSort,
  type QuickFilter,
  type TripFilterState,
  type TripSortOption,
} from '../utils/tripFilters';

interface TripFiltersBarProps {
  filters: TripFilterState;
  onChange: (next: TripFilterState) => void;
  onQuickFilterClick: (quickFilter: QuickFilter) => void;
  onReset: () => void;
}

const QUICK_FILTER_CHIPS: { key: QuickFilter; label: string; title: string }[] = [
  { key: 'all', label: 'All', title: 'Show all matching trips' },
  { key: 'shortest', label: 'Shortest', title: 'Shortest trip by distance (within current filters)' },
  { key: 'longest', label: 'Longest', title: 'Longest trip by distance (within current filters)' },
  { key: 'fastest', label: 'Fastest', title: 'Fastest trip by top speed (within current filters)' },
  { key: 'slowest', label: 'Slowest', title: 'Slowest trip by average speed (within current filters)' },
  { key: 'overspeed', label: 'Overspeed', title: 'Trips with overspeeding (> 60 km/h)' },
  { key: 'high_idling', label: 'Idling', title: 'Trips with idling time (ignition on, speed 0)' },
  { key: 'has_stops', label: 'Stops', title: 'Trips with stoppage points (ignition off)' },
];

export const TripFiltersBar: React.FC<TripFiltersBarProps> = ({
  filters,
  onChange,
  onQuickFilterClick,
  onReset,
}) => {
  const [expanded, setExpanded] = useState(false);

  const activeCount = countActiveFilters(filters);
  const canReset = hasAnyFilterOrSort(filters);

  const update = <K extends keyof TripFilterState>(key: K, value: TripFilterState[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="trip-filters-section">
      {/* Search Input */}
      <div className="filter-search-wrapper">
        <input
          type="text"
          className="filter-input filter-search-input"
          placeholder="Search trips..."
          value={filters.search}
          onChange={(e) => update('search', e.target.value)}
        />
        {filters.search && (
          <button
            type="button"
            className="filter-clear-icon"
            onClick={() => update('search', '')}
            title="Clear search"
          >
            &times;
          </button>
        )}
      </div>

      {/* Sort dropdown + More filters toggle */}
      <div className="filter-row">
        <select
          className="filter-select"
          value={filters.sortBy}
          onChange={(e) => update('sortBy', e.target.value as TripSortOption)}
          aria-label="Sort trips"
        >
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
          <option value="distance_asc">Distance: Shortest first</option>
          <option value="distance_desc">Distance: Longest first</option>
          <option value="duration_asc">Duration: Shortest first</option>
          <option value="duration_desc">Duration: Longest first</option>
          <option value="max_speed_desc">Top Speed: Fastest first</option>
          <option value="avg_speed_desc">Avg Speed: Fastest first</option>
          <option value="overspeed_desc">Most Overspeed Events</option>
          <option value="idling_desc">Most Idling Time</option>
          <option value="stoppage_desc">Most Stoppage Time</option>
        </select>

        <button
          type="button"
          className={`filter-toggle-btn ${expanded || activeCount > 0 ? 'active' : ''}`}
          onClick={() => setExpanded((prev) => !prev)}
        >
          Filters
          {activeCount > 0 && (
            <span className="filter-count-badge">{activeCount}</span>
          )}
        </button>
      </div>

      {/* Quick Smart Filter Chips */}
      <div className="quick-filter-chips">
        {QUICK_FILTER_CHIPS.map((chip) => (
          <button
            key={chip.key}
            type="button"
            title={chip.title}
            className={`quick-chip ${filters.quickFilter === chip.key ? 'active' : ''}`}
            onClick={() => onQuickFilterClick(chip.key)}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Collapsible Advanced Filters Panel */}
      {expanded && (
        <div className="filter-advanced-panel">
          <div className="filter-field">
            <label className="filter-label">Trip Date Range</label>
            <div className="filter-pair">
              <input
                type="date"
                className="filter-input"
                value={filters.dateFrom}
                onChange={(e) => update('dateFrom', e.target.value)}
                title="From date"
              />
              <input
                type="date"
                className="filter-input"
                value={filters.dateTo}
                onChange={(e) => update('dateTo', e.target.value)}
                title="To date"
              />
            </div>
          </div>

          <div className="filter-field">
            <label className="filter-label">Distance (km)</label>
            <div className="filter-pair">
              <input
                type="number"
                min="0"
                step="0.1"
                className="filter-input"
                placeholder="Min"
                value={filters.minDistance}
                onChange={(e) => update('minDistance', e.target.value)}
              />
              <input
                type="number"
                min="0"
                step="0.1"
                className="filter-input"
                placeholder="Max"
                value={filters.maxDistance}
                onChange={(e) => update('maxDistance', e.target.value)}
              />
            </div>
          </div>

          <div className="filter-field">
            <label className="filter-label">Duration (min)</label>
            <div className="filter-pair">
              <input
                type="number"
                min="0"
                step="1"
                className="filter-input"
                placeholder="Min"
                value={filters.minDurationMin}
                onChange={(e) => update('minDurationMin', e.target.value)}
              />
              <input
                type="number"
                min="0"
                step="1"
                className="filter-input"
                placeholder="Max"
                value={filters.maxDurationMin}
                onChange={(e) => update('maxDurationMin', e.target.value)}
              />
            </div>
          </div>

          <div className="filter-field">
            <label className="filter-label">Min Top Speed (km/h)</label>
            <input
              type="number"
              min="0"
              step="1"
              className="filter-input"
              placeholder="e.g. 60"
              value={filters.minMaxSpeed}
              onChange={(e) => update('minMaxSpeed', e.target.value)}
            />
          </div>

          <div className="filter-checkbox-group">
            <label className="filter-checkbox-label">
              <input
                type="checkbox"
                checked={filters.overspeedOnly}
                onChange={(e) => update('overspeedOnly', e.target.checked)}
              />
              Overspeed only (&gt; 60 km/h)
            </label>
            <label className="filter-checkbox-label">
              <input
                type="checkbox"
                checked={filters.hasStoppages}
                onChange={(e) => update('hasStoppages', e.target.checked)}
              />
              Has stoppages (ignition off)
            </label>
            <label className="filter-checkbox-label">
              <input
                type="checkbox"
                checked={filters.hasIdling}
                onChange={(e) => update('hasIdling', e.target.checked)}
              />
              Has idling (ignition on, speed 0)
            </label>
          </div>
        </div>
      )}

      {canReset && (
        <div className="filter-status-row">
          <span className="filter-status-text">
            {activeCount > 0 ? `${activeCount} filter${activeCount > 1 ? 's' : ''} active` : 'Sorted / quick filter active'}
          </span>
          <button type="button" className="filter-reset-link" onClick={onReset}>
            Reset all
          </button>
        </div>
      )}
    </div>
  );
};
