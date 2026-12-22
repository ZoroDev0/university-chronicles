import { DeliveryOrder, DeliveryRoute, ConsolidationSuggestion, Corridor } from './types';
import { VEHICLE_CONFIG, calculateCostPerOrder, calculateUtilization } from './calculations';

export const AREA_METADATA: Record<string, { corridor: Corridor; distanceIndex: number }> = {
  'Kharghar': { corridor: 'Navi Mumbai South', distanceIndex: 1 },
  'Belapur': { corridor: 'Navi Mumbai South', distanceIndex: 2 },
  'Seawoods': { corridor: 'Navi Mumbai South', distanceIndex: 3 },
  'Nerul': { corridor: 'Navi Mumbai South', distanceIndex: 4 },
  'Sanpada': { corridor: 'Navi Mumbai South', distanceIndex: 5 },

  'Panvel': { corridor: 'Extended Panvel', distanceIndex: 1 },
  'Kamothe': { corridor: 'Extended Panvel', distanceIndex: 2 },
  'Kalamboli': { corridor: 'Extended Panvel', distanceIndex: 3 },
  'Khandeshwar': { corridor: 'Extended Panvel', distanceIndex: 4 },

  'Vashi': { corridor: 'Navi Mumbai North', distanceIndex: 1 },
  'Kopar Khairane': { corridor: 'Navi Mumbai North', distanceIndex: 2 },
  'Ghansoli': { corridor: 'Navi Mumbai North', distanceIndex: 3 },
  'Airoli': { corridor: 'Navi Mumbai North', distanceIndex: 4 },

  'Mulund': { corridor: 'Central Suburban', distanceIndex: 1 },
  'Thane West': { corridor: 'Central Suburban', distanceIndex: 2 },
  'Ghatkopar': { corridor: 'Central Suburban', distanceIndex: 3 },
};

export function analyzeConsolidationCandidates(orders: DeliveryOrder[]): ConsolidationSuggestion[] {
  const pool = orders.filter((o) => ['Ready', 'Booked'].includes(o.status));

  const grouped: Record<string, DeliveryOrder[]> = {};

  for (const order of pool) {
    const key = `${order.corridor}__${order.preferredWindow}`;
    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(order);
  }

  const suggestions: ConsolidationSuggestion[] = [];

  for (const [key, groupOrders] of Object.entries(grouped)) {
    const [corridor, window] = key.split('__') as [Corridor, any];

    const sorted = [...groupOrders].sort((a, b) => {
      if (a.status === 'Ready' && b.status !== 'Ready') return -1;
      if (b.status === 'Ready' && a.status !== 'Ready') return 1;
      const distA = AREA_METADATA[a.area]?.distanceIndex || 99;
      const distB = AREA_METADATA[b.area]?.distanceIndex || 99;
      return distA - distB;
    });

    const recommended: DeliveryOrder[] = [];
    const excess: DeliveryOrder[] = [];
    let currentUnits = 0;

    for (const order of sorted) {
      const units = order.sizeUnits || 1;
      if (currentUnits + units <= VEHICLE_CONFIG.CAPACITY_UNITS) {
        recommended.push(order);
        currentUnits += units;
      } else {
        excess.push(order);
      }
    }

    if (recommended.length > 0) {
      const areas = Array.from(new Set(recommended.map((o) => o.area)));
      const utilizationRate = calculateUtilization(currentUnits, VEHICLE_CONFIG.CAPACITY_UNITS);
      const costPerOrder = calculateCostPerOrder(recommended.length, VEHICLE_CONFIG.DAILY_COST);

      let rationale = `${recommended.length} nearby orders consolidated to improve route efficiency along the ${corridor} spine (${areas.join(' → ')}).`;
      if (excess.length > 0) {
        rationale += ` Note: ${excess.length} additional orders exceed vehicle capacity (max 8) and are queued for Next Route / Second Vehicle.`;
      }

      suggestions.push({
        corridor,
        window,
        recommendedOrders: recommended,
        excessOrders: excess,
        totalUnits: currentUnits,
        utilizationRate,
        costPerOrder,
        areas,
        rationale,
      });
    }
  }

  return suggestions.sort((a, b) => b.utilizationRate - a.utilizationRate);
}

export function createRouteFromSuggestion(
  suggestion: ConsolidationSuggestion,
  vehicleId = 'FR-V001',
  driverName = 'Rajesh Kumar',
  driverPhone = '+91 98201 44512'
): DeliveryRoute {
  const routeNumber = Math.floor(100 + Math.random() * 900);
  const routeId = `FR-R${routeNumber}`;
  const count = suggestion.recommendedOrders.length;
  const costPerOrder = calculateCostPerOrder(count, VEHICLE_CONFIG.DAILY_COST);
  const savingsVsSolo = count * (VEHICLE_CONFIG.TRADITIONAL_SOLO_COST - VEHICLE_CONFIG.DEFAULT_SHOP_FEE);

  return {
    id: routeId,
    vehicleId,
    vehicleType: VEHICLE_CONFIG.VEHICLE_TYPE,
    driverName,
    driverPhone,
    corridor: suggestion.corridor,
    areas: suggestion.areas,
    window: suggestion.window,
    status: 'Consolidated',
    orderIds: suggestion.recommendedOrders.map((o) => o.id),
    totalCapacityUnits: VEHICLE_CONFIG.CAPACITY_UNITS,
    usedCapacityUnits: suggestion.totalUnits,
    utilizationRate: suggestion.utilizationRate,
    dailyVehicleCost: VEHICLE_CONFIG.DAILY_COST,
    costPerOrder,
    savingsVsSolo,
    createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    explanation: suggestion.rationale,
  };
}

