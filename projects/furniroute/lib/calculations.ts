// Centralized calculation logic for FurniRoute GTM Case Study

export const VEHICLE_CONFIG = {
  DAILY_COST: 3200, // ₹3,200 fixed daily cost for 14-ft container vehicle + driver + fuel
  CAPACITY_UNITS: 8, // 8 medium order equivalents
  VEHICLE_TYPE: '14-Foot Shared Commercial Vehicle',
  TRADITIONAL_SOLO_COST: 1500, // Typical on-demand tempo cost per solo delivery
  DEFAULT_SHOP_FEE: 650, // Pilot fee charged to furniture shops per delivery
};

export interface UtilizationScenario {
  orders: number;
  utilizationRate: number; // percentage (0 - 100)
  costPerOrder: number;
  traditionalCost: number;
  savingPerOrder: number;
  totalSavedByShops: number;
  platformMarginPerOrder: number;
  platformDailyNetProfit: number;
}

export function calculateCostPerOrder(orderCount: number, dailyCost = VEHICLE_CONFIG.DAILY_COST): number {
  if (orderCount <= 0) return dailyCost;
  return Number((dailyCost / orderCount).toFixed(2));
}

export function calculateUtilization(usedUnits: number, maxCapacity = VEHICLE_CONFIG.CAPACITY_UNITS): number {
  if (maxCapacity <= 0) return 0;
  return Math.min(100, Math.round((usedUnits / maxCapacity) * 100));
}

export function getStandardScenarios(shopPrice = VEHICLE_CONFIG.DEFAULT_SHOP_FEE): UtilizationScenario[] {
  const tiers = [2, 4, 6, 8];
  return tiers.map((orders) => {
    const costPerOrder = calculateCostPerOrder(orders);
    const utilizationRate = calculateUtilization(orders);
    const traditionalCost = VEHICLE_CONFIG.TRADITIONAL_SOLO_COST;
    const savingPerOrder = traditionalCost - shopPrice;
    const totalSavedByShops = savingPerOrder * orders;
    const platformMarginPerOrder = Number((shopPrice - costPerOrder).toFixed(2));
    const platformDailyNetProfit = Number((shopPrice * orders - VEHICLE_CONFIG.DAILY_COST).toFixed(2));

    return {
      orders,
      utilizationRate,
      costPerOrder,
      traditionalCost,
      savingPerOrder,
      totalSavedByShops,
      platformMarginPerOrder,
      platformDailyNetProfit,
    };
  });
}

export function calculateDashboardMetrics(orders: any[], routes: any[], shopPrice = VEHICLE_CONFIG.DEFAULT_SHOP_FEE) {
  const ordersToday = orders.length;
  const consolidatedOrders = orders.filter((o) =>
    ['Consolidated', 'Assigned', 'Out for Delivery', 'Delivered'].includes(o.status)
  ).length;
  const activeRoutes = routes.filter((r) => r.status === 'Consolidated' || r.status === 'Dispatched').length;
  const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;

  const averageUtilization = routes.length > 0
    ? Math.round(routes.reduce((acc, r) => acc + (r.utilizationRate || 0), 0) / routes.length)
    : 0;

  const validRoutes = routes.filter((r) => (r.orderIds?.length || 0) > 0);
  const averageCostPerOrder = validRoutes.length > 0
    ? Number((validRoutes.reduce((acc, r) => acc + r.costPerOrder, 0) / validRoutes.length).toFixed(2))
    : 400;

  const estimatedSavings = consolidatedOrders * (VEHICLE_CONFIG.TRADITIONAL_SOLO_COST - shopPrice);

  return {
    ordersToday,
    consolidatedOrders,
    activeRoutes,
    vehicles: routes.length || 1,
    vehicleCapacity: VEHICLE_CONFIG.CAPACITY_UNITS,
    deliveredCount,
    averageCostPerOrder,
    averageUtilization,
    estimatedSavings,
    dailyVehicleCost: VEHICLE_CONFIG.DAILY_COST,
    consolidationRate: ordersToday > 0 ? Math.round((consolidatedOrders / ordersToday) * 100) : 0,
  };
}

