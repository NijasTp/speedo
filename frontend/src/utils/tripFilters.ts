import type { Trip } from '../types';

export type QuickFilter =
  | 'all'
  | 'shortest'
  | 'longest'
  | 'fastest'
  | 'slowest'
  | 'overspeed'
  | 'high_idling'
  | 'has_stops';

export type TripSortOption =
  | 'newest'
  | 'oldest'
  | 'distance_asc'
  | 'distance_desc'
  | 'duration_asc'
  | 'duration_desc'
  | 'max_speed_desc'
  | 'avg_speed_desc'
  | 'overspeed_desc'
  | 'idling_desc'
  | 'stoppage_desc';

export interface TripFilterState {
  search: string;
  dateFrom: string;
  dateTo: string;
  minDistance: string;
  maxDistance: string;
  minDurationMin: string;
  maxDurationMin: string;
  minMaxSpeed: string;
  overspeedOnly: boolean;
  hasStoppages: boolean;
  hasIdling: boolean;
  quickFilter: QuickFilter;
  sortBy: TripSortOption;
}

export const DEFAULT_TRIP_FILTERS: TripFilterState = {
  search: '',
  dateFrom: '',
  dateTo: '',
  minDistance: '',
  maxDistance: '',
  minDurationMin: '',
  maxDurationMin: '',
  minMaxSpeed: '',
  overspeedOnly: false,
  hasStoppages: false,
  hasIdling: false,
  quickFilter: 'all',
  sortBy: 'newest',
};

export interface TripMetrics {
  effectiveDate: Date;
  dateKey: string;
  avgSpeed: number;
  maxSpeed: number;
  overspeedCount: number;
  hasOverspeed: boolean;
  stoppageCount: number;
  idlingCount: number;
  movingDuration: number;
}

function toLocalDateKey(date: Date): string {
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTripMetrics(trip: Trip): TripMetrics {
  let maxSpeed = 0;
  let overspeedCount = 0;
  let earliestTimestamp: number | null = null;

  for (const point of trip.points) {
    const speed = typeof point.speed === 'number' && Number.isFinite(point.speed) ? point.speed : 0;
    if (speed > maxSpeed) {
      maxSpeed = speed;
    }
    if (point.isOverspeed) {
      overspeedCount += 1;
    }
    const ts = new Date(point.timestamp).getTime();
    if (!Number.isNaN(ts) && (earliestTimestamp === null || ts < earliestTimestamp)) {
      earliestTimestamp = ts;
    }
  }

  const uploadTime = new Date(trip.uploadDate);
  const effectiveDate = earliestTimestamp !== null ? new Date(earliestTimestamp) : uploadTime;
  const { totalDistance, totalDuration, stoppageDuration, idlingDuration } = trip.summary;
  const avgSpeed = totalDuration > 0 ? totalDistance / (totalDuration / 3600) : 0;
  const movingDuration = Math.max(0, totalDuration - stoppageDuration - idlingDuration);

  return {
    effectiveDate,
    dateKey: toLocalDateKey(effectiveDate),
    avgSpeed,
    maxSpeed,
    overspeedCount,
    hasOverspeed: overspeedCount > 0,
    stoppageCount: trip.stoppagePoints.length,
    idlingCount: trip.idlingPoints.length,
    movingDuration,
  };
}

export function countActiveFilters(filters: TripFilterState): number {
  let count = 0;
  if (filters.dateFrom || filters.dateTo) count += 1;
  if (filters.minDistance || filters.maxDistance) count += 1;
  if (filters.minDurationMin || filters.maxDurationMin) count += 1;
  if (filters.minMaxSpeed) count += 1;
  if (filters.overspeedOnly) count += 1;
  if (filters.hasStoppages) count += 1;
  if (filters.hasIdling) count += 1;
  return count;
}

export function hasAnyFilterOrSort(filters: TripFilterState): boolean {
  return (
    Boolean(filters.search.trim()) ||
    countActiveFilters(filters) > 0 ||
    filters.quickFilter !== 'all' ||
    filters.sortBy !== 'newest'
  );
}

export function applyTripFilters(
  trips: Trip[],
  metricsMap: Map<string, TripMetrics>,
  filters: TripFilterState
): Trip[] {
  const query = filters.search.trim().toLowerCase();
  const minDist = filters.minDistance !== '' ? parseFloat(filters.minDistance) : null;
  const maxDist = filters.maxDistance !== '' ? parseFloat(filters.maxDistance) : null;
  const minDurSec = filters.minDurationMin !== '' ? parseFloat(filters.minDurationMin) * 60 : null;
  const maxDurSec = filters.maxDurationMin !== '' ? parseFloat(filters.maxDurationMin) * 60 : null;
  const minSpeed = filters.minMaxSpeed !== '' ? parseFloat(filters.minMaxSpeed) : null;

  let result = trips.filter((trip) => {
    const metrics = metricsMap.get(trip.id);
    if (!metrics) return false;

    if (query && !trip.name.toLowerCase().includes(query)) {
      return false;
    }

    if (filters.dateFrom && (!metrics.dateKey || metrics.dateKey < filters.dateFrom)) {
      return false;
    }
    if (filters.dateTo && (!metrics.dateKey || metrics.dateKey > filters.dateTo)) {
      return false;
    }

    if (minDist !== null && !Number.isNaN(minDist) && trip.summary.totalDistance < minDist) {
      return false;
    }
    if (maxDist !== null && !Number.isNaN(maxDist) && trip.summary.totalDistance > maxDist) {
      return false;
    }

    if (minDurSec !== null && !Number.isNaN(minDurSec) && trip.summary.totalDuration < minDurSec) {
      return false;
    }
    if (maxDurSec !== null && !Number.isNaN(maxDurSec) && trip.summary.totalDuration > maxDurSec) {
      return false;
    }

    if (minSpeed !== null && !Number.isNaN(minSpeed) && metrics.maxSpeed < minSpeed) {
      return false;
    }

    if (filters.overspeedOnly && !metrics.hasOverspeed) {
      return false;
    }
    if (filters.hasStoppages && metrics.stoppageCount === 0 && trip.summary.stoppageDuration <= 0) {
      return false;
    }
    if (filters.hasIdling && metrics.idlingCount === 0 && trip.summary.idlingDuration <= 0) {
      return false;
    }

    return true;
  });

  if (result.length > 0) {
    switch (filters.quickFilter) {
      case 'shortest': {
        const best = result.reduce((minTrip, cur) =>
          cur.summary.totalDistance < minTrip.summary.totalDistance ? cur : minTrip
        );
        result = [best];
        break;
      }
      case 'longest': {
        const best = result.reduce((maxTrip, cur) =>
          cur.summary.totalDistance > maxTrip.summary.totalDistance ? cur : maxTrip
        );
        result = [best];
        break;
      }
      case 'fastest': {
        const best = result.reduce((fastTrip, cur) => {
          const curM = metricsMap.get(cur.id)!;
          const fastM = metricsMap.get(fastTrip.id)!;
          if (curM.maxSpeed !== fastM.maxSpeed) {
            return curM.maxSpeed > fastM.maxSpeed ? cur : fastTrip;
          }
          return curM.avgSpeed > fastM.avgSpeed ? cur : fastTrip;
        });
        result = [best];
        break;
      }
      case 'slowest': {
        const withDuration = result.filter((t) => t.summary.totalDuration > 0);
        const pool = withDuration.length > 0 ? withDuration : result;
        const best = pool.reduce((slowTrip, cur) => {
          const curM = metricsMap.get(cur.id)!;
          const slowM = metricsMap.get(slowTrip.id)!;
          return curM.avgSpeed < slowM.avgSpeed ? cur : slowTrip;
        });
        result = [best];
        break;
      }
      case 'overspeed':
        result = result.filter((t) => metricsMap.get(t.id)!.hasOverspeed);
        break;
      case 'high_idling':
        result = result.filter(
          (t) => t.summary.idlingDuration > 0 || metricsMap.get(t.id)!.idlingCount > 0
        );
        break;
      case 'has_stops':
        result = result.filter(
          (t) => t.summary.stoppageDuration > 0 || metricsMap.get(t.id)!.stoppageCount > 0
        );
        break;
      case 'all':
      default:
        break;
    }
  }

  return [...result].sort((a, b) => {
    const mA = metricsMap.get(a.id)!;
    const mB = metricsMap.get(b.id)!;

    switch (filters.sortBy) {
      case 'oldest':
        return mA.effectiveDate.getTime() - mB.effectiveDate.getTime();
      case 'distance_asc':
        return a.summary.totalDistance - b.summary.totalDistance;
      case 'distance_desc':
        return b.summary.totalDistance - a.summary.totalDistance;
      case 'duration_asc':
        return a.summary.totalDuration - b.summary.totalDuration;
      case 'duration_desc':
        return b.summary.totalDuration - a.summary.totalDuration;
      case 'max_speed_desc':
        return mB.maxSpeed - mA.maxSpeed;
      case 'avg_speed_desc':
        return mB.avgSpeed - mA.avgSpeed;
      case 'overspeed_desc':
        return mB.overspeedCount - mA.overspeedCount;
      case 'idling_desc':
        return b.summary.idlingDuration - a.summary.idlingDuration;
      case 'stoppage_desc':
        return b.summary.stoppageDuration - a.summary.stoppageDuration;
      case 'newest':
      default:
        return mB.effectiveDate.getTime() - mA.effectiveDate.getTime();
    }
  });
}

export function formatDurationCompact(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}
