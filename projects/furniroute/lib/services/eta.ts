import { RouteStop } from '../db/schema';
import { formatTimeIST } from './time';

export interface ComputedRouteStop extends RouteStop {
  isDone: boolean;
  isCurrent: boolean;
  isPending: boolean;
  estimatedArrivalLabel: string;
  badgeStatus: 'DELIVERED' | 'ARRIVED' | 'EN_ROUTE' | 'PENDING' | 'FAILED' | 'SKIPPED';
}

export interface RouteProgressSummary {
  totalStops: number;
  completedStopsCount: number;
  currentStopIndex: number;
  completionPercentage: number;
  currentActiveStop: ComputedRouteStop | null;
  stops: ComputedRouteStop[];
  statusLabel: string;
}

export function calculateRouteETAs(
  route: any,
  baseTime?: Date
): RouteProgressSummary {
  const stops = Array.isArray(route?.stops) ? route.stops : [];
  const totalStops = stops.length;

  if (totalStops === 0) {
    return {
      totalStops: 0,
      completedStopsCount: 0,
      currentStopIndex: -1,
      completionPercentage: 0,
      currentActiveStop: null,
      stops: [],
      statusLabel: 'No stops assigned',
    };
  }

  let currentTimeCursor = baseTime ? new Date(baseTime) : new Date(route.createdAt || Date.now());
  if (isNaN(currentTimeCursor.getTime()) || currentTimeCursor.getHours() < 7) {
    currentTimeCursor = new Date();
    currentTimeCursor.setHours(9, 30, 0, 0);
  }

  let lastDeliveredIndex = -1;
  for (let i = 0; i < stops.length; i++) {
    if (stops[i].status === 'DELIVERED') {
      lastDeliveredIndex = i;
    }
  }

  const currentStopIndex = lastDeliveredIndex < totalStops - 1 ? lastDeliveredIndex + 1 : -1;
  const completedStopsCount = lastDeliveredIndex + 1;
  const completionPercentage = Math.round((completedStopsCount / totalStops) * 100);

  const computedStops: ComputedRouteStop[] = stops.map((stop: any, idx: number) => {
    const transitMins = 30 + idx * 35;
    const etaDate = new Date(currentTimeCursor.getTime() + transitMins * 60000);
    const etaFormatted = formatTimeIST(etaDate);

    const isDone = stop.status === 'DELIVERED';
    const isCurrent = idx === currentStopIndex;
    const isPending = idx > currentStopIndex;

    let badgeStatus: ComputedRouteStop['badgeStatus'] = 'PENDING';
    if (isDone) badgeStatus = 'DELIVERED';
    else if (isCurrent) badgeStatus = stop.status === 'ARRIVED' ? 'ARRIVED' : 'EN_ROUTE';

    return {
      ...stop,
      sequence: idx + 1,
      estimatedArrival: etaFormatted,
      estimatedArrivalLabel: isDone
        ? `Delivered (${stop.actualArrival ? formatTimeIST(new Date(stop.actualArrival)) : etaFormatted})`
        : `${etaFormatted} (Estimated ETA)`,
      isDone,
      isCurrent,
      isPending,
      badgeStatus,
    };
  });

  return {
    totalStops,
    completedStopsCount,
    currentStopIndex,
    completionPercentage,
    currentActiveStop: currentStopIndex >= 0 ? computedStops[currentStopIndex] : null,
    stops: computedStops,
    statusLabel:
      completionPercentage === 100
        ? 'Route Completed'
        : `Stop ${currentStopIndex + 1} of ${totalStops} in progress`,
  };
}
