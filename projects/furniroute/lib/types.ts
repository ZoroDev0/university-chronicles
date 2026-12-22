export type OrderSize = 'Small' | 'Medium' | 'Large';

export type DeliveryWindow = 'Morning (9 AM - 1 PM)' | 'Afternoon (2 PM - 6 PM)' | 'Evening (6 PM - 9 PM)';

export type OrderStatus =
  | 'Booked'
  | 'Ready'
  | 'Consolidated'
  | 'Assigned'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type Corridor = 'Navi Mumbai South' | 'Navi Mumbai North' | 'Central Suburban' | 'Extended Panvel';

export interface DeliveryOrder {
  id: string; // e.g. FR-260001
  shopName: string;
  shopContact: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  area: string;
  corridor: Corridor;
  orderSize: OrderSize;
  sizeUnits: number; // Small = 0.5, Medium = 1, Large = 2
  itemDescription: string;
  orderValue: number;
  preferredWindow: DeliveryWindow;
  orderReadyDate: string;
  readyTime: string;
  specialInstructions?: string;
  status: OrderStatus;
  routeId?: string;
  stopSequence?: number;
  deliveryFee: number; // e.g. ₹650
  allocatedCost?: number; // based on route utilization
  deliveredAt?: string;
  proofOfDelivery?: {
    signatureUrl?: string;
    photoUrl?: string;
    recipientName: string;
    notes?: string;
    timestamp: string;
    receiverRating?: number;
  };
}

export interface DeliveryRoute {
  id: string; // e.g. FR-R101
  vehicleId: string; // e.g. FR-V001 (14-ft Shared)
  vehicleType: string;
  driverName: string;
  driverPhone: string;
  corridor: Corridor;
  areas: string[];
  window: DeliveryWindow;
  status: 'Draft' | 'Consolidated' | 'Dispatched' | 'Completed';
  orderIds: string[];
  totalCapacityUnits: number; // 8
  usedCapacityUnits: number;
  utilizationRate: number; // e.g. 75%
  dailyVehicleCost: number; // ₹3,200
  costPerOrder: number; // dailyVehicleCost / orderCount
  savingsVsSolo: number;
  createdAt: string;
  dispatchedAt?: string;
  completedAt?: string;
  explanation: string;
}

export interface Vehicle {
  id: string;
  name: string;
  plateNumber: string;
  type: string; // '14-ft Closed Container'
  capacityUnits: number; // 8 medium equivalents
  dailyFixedCost: number; // 3200
  driverName: string;
  status: 'Available' | 'Assigned' | 'En Route' | 'Maintenance';
}

export interface ConsolidationSuggestion {
  corridor: Corridor;
  window: DeliveryWindow;
  recommendedOrders: DeliveryOrder[];
  excessOrders: DeliveryOrder[];
  totalUnits: number;
  utilizationRate: number;
  costPerOrder: number;
  areas: string[];
  rationale: string;
}

export type ActiveRole = 'shop' | 'ops' | 'driver' | 'gtm';

