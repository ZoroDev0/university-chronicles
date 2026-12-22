export const FIXED_DAILY_VEHICLE_COST = 3200;
export const MAX_VEHICLE_CAPACITY_ORDERS = 8;
export const PILOT_MERCHANT_FEE_PER_ORDER = 650;

export interface UnitEconomicsBreakdown {
  capacityCount: number;
  maxCapacity: number;
  fixedVehicleCost: number;
  costPerOrder: number;
  utilizationPercentage: number;
  pilotMerchantFee: number;
  totalMerchantRevenue: number;
  netContributionPerRun: number;
  contributionMarginPerOrder: number;
  isFullyUtilized: boolean;
  pricingLabel: string;
}

export function calculateVehicleCostPerOrder(loadedOrdersCount: number): number {
  if (loadedOrdersCount <= 0) return FIXED_DAILY_VEHICLE_COST;
  const count = Math.min(loadedOrdersCount, MAX_VEHICLE_CAPACITY_ORDERS);
  return FIXED_DAILY_VEHICLE_COST / count;
}

export function calculateCapacityUtilization(loadedOrdersCount: number): number {
  return Math.round((Math.min(loadedOrdersCount, MAX_VEHICLE_CAPACITY_ORDERS) / MAX_VEHICLE_CAPACITY_ORDERS) * 100);
}

export function getPricingBreakdown(loadedOrdersCount: number): UnitEconomicsBreakdown {
  const count = Math.max(0, Math.min(loadedOrdersCount, MAX_VEHICLE_CAPACITY_ORDERS));
  const costPerOrder = count > 0 ? FIXED_DAILY_VEHICLE_COST / count : 0;
  const utilizationPercentage = Math.round((count / MAX_VEHICLE_CAPACITY_ORDERS) * 100);
  const totalMerchantRevenue = count * PILOT_MERCHANT_FEE_PER_ORDER;
  const netContributionPerRun = totalMerchantRevenue - (count > 0 ? FIXED_DAILY_VEHICLE_COST : 0);
  const contributionMarginPerOrder = count > 0 ? PILOT_MERCHANT_FEE_PER_ORDER - costPerOrder : 0;

  return {
    capacityCount: count,
    maxCapacity: MAX_VEHICLE_CAPACITY_ORDERS,
    fixedVehicleCost: FIXED_DAILY_VEHICLE_COST,
    costPerOrder: Math.round(costPerOrder * 100) / 100,
    utilizationPercentage,
    pilotMerchantFee: PILOT_MERCHANT_FEE_PER_ORDER,
    totalMerchantRevenue,
    netContributionPerRun,
    contributionMarginPerOrder: Math.round(contributionMarginPerOrder * 100) / 100,
    isFullyUtilized: count === MAX_VEHICLE_CAPACITY_ORDERS,
    pricingLabel: count === 8 ? 'Optimal ₹400/order' : `₹${Math.round(costPerOrder)}/order`,
  };
}
